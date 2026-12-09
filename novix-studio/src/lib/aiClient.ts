import { Capacitor } from '@capacitor/core';
import type {
  GenerationOutcome,
  NovixSettings,
  ProjectFile,
  ProviderId,
  ProviderModelOption,
} from '../types/novix';

export interface GenerateWebsiteParams {
  settings: NovixSettings;
  mode: 'create' | 'modify';
  prompt: string;
  projectName?: string;
  websiteType?: string;
  designPreferences?: string;
  targetAudience?: string;
  language?: string;
  colorPreferences?: string;
  existingFiles?: ProjectFile[];
  conversationHistory?: Array<{ role: 'user' | 'assistant'; content: string }>;
  attachmentDataUrl?: string;
  signal?: AbortSignal;
  onStatus?: (phase: string) => void;
  onChunk?: (text: string, totalLength: number) => void;
}

export interface GeneratedWebsiteResult {
  status: GenerationOutcome;
  explanation: string;
  summary: string;
  changedFiles: string[];
  files: ProjectFile[];
}

export function inferLanguageFromPath(filePath: string): ProjectFile['language'] {
  if (filePath.endsWith('.html')) return 'html';
  if (filePath.endsWith('.css')) return 'css';
  if (filePath.endsWith('.js')) return 'javascript';
  if (filePath.endsWith('.md')) return 'markdown';
  if (filePath.endsWith('.json')) return 'json';
  return 'text';
}

function buildNativeSystemPrompt(mode: 'create' | 'modify', language = 'English'): string {
  return `You are NOVIX Studio's Landing Page Architecture Engine.
${mode === 'modify' ? 'Modify only the relevant sections of the existing project files while preserving unaffected parts.' : 'Create a complete standalone landing page.'}
Output clean semantic "index.html", "css/style.css" (linked as ./css/style.css), "js/script.js" (linked as ./js/script.js), and "README.md".
Target language: ${language}. Never include API keys in generated code.
Write a brief 1-2 sentence explanation, then wrap the JSON between <<<NOVIX_PROJECT_JSON>>> and <<<END_NOVIX_PROJECT_JSON>>>:
<<<NOVIX_PROJECT_JSON>>>
{"status":"${mode === 'modify' ? 'modification_completed' : 'generation_completed'}","summary":"Short summary","changedFiles":["index.html","css/style.css","js/script.js","README.md"],"files":[{"path":"index.html","content":"..."}]}
<<<END_NOVIX_PROJECT_JSON>>>`;
}

function parseNativePayload(rawText: string): GeneratedWebsiteResult {
  const startMarker = '<<<NOVIX_PROJECT_JSON>>>';
  const endMarker = '<<<END_NOVIX_PROJECT_JSON>>>';
  const sIdx = rawText.indexOf(startMarker);
  const eIdx = rawText.indexOf(endMarker);
  if (sIdx === -1 || eIdx === -1 || eIdx <= sIdx) {
    throw new Error('Validation error: model output did not match NOVIX project structure.');
  }
  const explanation = rawText.slice(0, sIdx).trim();
  const parsed = JSON.parse(rawText.slice(sIdx + startMarker.length, eIdx).trim()) as {
    status?: GenerationOutcome;
    summary?: string;
    changedFiles?: string[];
    files?: Array<{ path: string; content: string }>;
  };
  if (!Array.isArray(parsed.files) || parsed.files.length === 0) {
    throw new Error('Validation error: no files generated.');
  }
  const now = Date.now();
  return {
    status: parsed.status ?? 'generation_completed',
    explanation: explanation || parsed.summary || 'Website generated.',
    summary: parsed.summary ?? 'Website generated.',
    changedFiles: parsed.changedFiles ?? parsed.files.map((f) => f.path),
    files: parsed.files.map((f) => ({
      path: f.path.replace(/^\/+/, ''),
      content: f.content,
      language: inferLanguageFromPath(f.path),
      updatedAt: now,
    })),
  };
}

async function generateDirectlyFromNativeApk(
  params: GenerateWebsiteParams
): Promise<GeneratedWebsiteResult> {
  const { settings, signal, onStatus, onChunk } = params;
  const provider = settings.activeProvider;
  if (provider === 'gemini') {
    throw new Error(
      'NOVIX Built-in AI requires the web/server backend. In the standalone APK, switch to OpenRouter, Venice, or a Local OpenAI-compatible endpoint in Settings.'
    );
  }

  let endpoint = '';
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (provider === 'openrouter') {
    if (!settings.openrouterApiKey) throw new Error('OpenRouter API key is required in Settings.');
    endpoint = 'https://openrouter.ai/api/v1/chat/completions';
    headers['Authorization'] = `Bearer ${settings.openrouterApiKey}`;
    headers['X-Title'] = 'NOVIX Studio';
  } else if (provider === 'venice') {
    if (!settings.veniceApiKey) throw new Error('Venice API key is required in Settings.');
    endpoint = 'https://api.venice.ai/api/v1/chat/completions';
    headers['Authorization'] = `Bearer ${settings.veniceApiKey}`;
  } else {
    endpoint = `${(settings.localBaseUrl || 'http://127.0.0.1:11434/v1').replace(/\/+$/, '')}/chat/completions`;
    if (settings.localApiKey) headers['Authorization'] = `Bearer ${settings.localApiKey}`;
  }

  onStatus?.(`Connecting directly to ${provider}...`);
  const existingCtx =
    params.mode === 'modify' && params.existingFiles?.length
      ? `\n\nEXISTING FILES:\n${params.existingFiles.map((f) => `--- ${f.path} ---\n${f.content}`).join('\n')}`
      : '';

  const resp = await fetch(endpoint, {
    method: 'POST',
    headers,
    signal,
    body: JSON.stringify({
      model: settings.selectedModels[provider],
      stream: true,
      messages: [
        { role: 'system', content: buildNativeSystemPrompt(params.mode, params.language) },
        ...(params.conversationHistory ?? []).slice(-6),
        { role: 'user', content: `${params.prompt}${existingCtx}` },
      ],
    }),
  });

  if (!resp.ok || !resp.body) {
    throw new Error(`Provider returned HTTP ${resp.status}`);
  }

  const reader = resp.body.getReader();
  const decoder = new TextDecoder();
  let buf = '';
  let accumulated = '';

  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    buf += decoder.decode(value, { stream: true });
    const lines = buf.split('\n');
    buf = lines.pop() ?? '';
    for (const line of lines) {
      const t = line.trim();
      if (!t.startsWith('data:')) continue;
      const d = t.slice(5).trim();
      if (d === '[DONE]') continue;
      try {
        const json = JSON.parse(d) as { choices?: Array<{ delta?: { content?: string } }> };
        const delta = json.choices?.[0]?.delta?.content ?? '';
        if (delta) {
          accumulated += delta;
          onChunk?.(delta, accumulated.length);
        }
      } catch {
        // ignore partial JSON chunk
      }
    }
  }

  onStatus?.('Validating generated source files');
  return parseNativePayload(accumulated);
}

export async function generateOrModifyWebsite(
  params: GenerateWebsiteParams
): Promise<GeneratedWebsiteResult> {
  if (Capacitor.isNativePlatform()) {
    return generateDirectlyFromNativeApk(params);
  }

  const { settings, signal, onStatus, onChunk } = params;
  const provider = settings.activeProvider;
  const model = settings.selectedModels[provider];

  const providerConfig =
    provider === 'openrouter'
      ? { apiKey: settings.openrouterApiKey }
      : provider === 'venice'
        ? { apiKey: settings.veniceApiKey }
        : provider === 'local'
          ? { baseUrl: settings.localBaseUrl, apiKey: settings.localApiKey }
          : undefined;

  const response = await fetch('/api/ai/generate', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    signal,
    body: JSON.stringify({
      provider,
      model,
      mode: params.mode,
      prompt: params.prompt,
      projectName: params.projectName,
      websiteType: params.websiteType,
      designPreferences: params.designPreferences,
      targetAudience: params.targetAudience,
      language: params.language,
      colorPreferences: params.colorPreferences,
      existingFiles: params.existingFiles?.map((f) => ({ path: f.path, content: f.content })),
      conversationHistory: params.conversationHistory,
      attachmentDataUrl: params.attachmentDataUrl,
      providerConfig,
    }),
  });

  if (!response.ok || !response.body) {
    const errPayload = (await response.json().catch(() => null)) as { error?: string } | null;
    throw new Error(errPayload?.error || `Request failed with HTTP ${response.status}`);
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';
  let finalResult: GeneratedWebsiteResult | null = null;
  let streamError: string | null = null;

  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });

    const blocks = buffer.split('\n\n');
    buffer = blocks.pop() ?? '';

    for (const block of blocks) {
      const lines = block.split('\n');
      let eventName = 'message';
      let dataStr = '';

      for (const line of lines) {
        if (line.startsWith('event:')) {
          eventName = line.slice(6).trim();
        } else if (line.startsWith('data:')) {
          dataStr += line.slice(5).trim();
        }
      }

      if (!dataStr) continue;

      try {
        const data = JSON.parse(dataStr) as Record<string, unknown>;
        if (eventName === 'status' && typeof data.phase === 'string') {
          onStatus?.(data.phase);
        } else if (eventName === 'chunk' && typeof data.text === 'string') {
          onChunk?.(data.text, Number(data.totalLength ?? 0));
        } else if (eventName === 'error') {
          streamError = String(data.message ?? 'AI generation failed.');
        } else if (eventName === 'aborted') {
          throw new DOMException('Generation stopped by user', 'AbortError');
        } else if (eventName === 'complete') {
          const rawFiles = Array.isArray(data.files)
            ? (data.files as Array<{ path: string; content: string }>)
            : [];
          const now = Date.now();
          finalResult = {
            status: (data.status as GenerationOutcome) || 'generation_completed',
            explanation: String(data.explanation ?? ''),
            summary: String(data.summary ?? ''),
            changedFiles: Array.isArray(data.changedFiles)
              ? (data.changedFiles as string[])
              : rawFiles.map((f) => f.path),
            files: rawFiles.map((f) => ({
              path: f.path.replace(/^\/+/, ''),
              content: f.content,
              language: inferLanguageFromPath(f.path),
              updatedAt: now,
            })),
          };
        }
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') {
          throw err;
        }
      }
    }
  }

  if (streamError) {
    throw new Error(streamError);
  }

  if (!finalResult) {
    throw new Error('The stream ended before a complete website payload was received.');
  }

  return finalResult;
}

export async function fetchProviderModels(
  provider: ProviderId,
  apiKey?: string,
  baseUrl?: string
): Promise<ProviderModelOption[]> {
  if (Capacitor.isNativePlatform()) {
    if (provider === 'openrouter') {
      const r = await fetch('https://openrouter.ai/api/v1/models', {
        headers: apiKey ? { Authorization: `Bearer ${apiKey}` } : {},
      });
      const j = (await r.json()) as { data?: Array<{ id: string; name?: string }> };
      return (j.data ?? []).slice(0, 60).map((m) => ({ id: m.id, label: m.name ?? m.id }));
    }
    if (provider === 'venice') {
      const r = await fetch('https://api.venice.ai/api/v1/models', {
        headers: apiKey ? { Authorization: `Bearer ${apiKey}` } : {},
      });
      const j = (await r.json()) as { data?: Array<{ id: string }> };
      return (j.data ?? []).slice(0, 50).map((m) => ({ id: m.id, label: m.id }));
    }
    if (provider === 'local') {
      const cleanBase = (baseUrl || 'http://127.0.0.1:11434/v1').replace(/\/+$/, '');
      const r = await fetch(`${cleanBase}/models`, {
        headers: apiKey ? { Authorization: `Bearer ${apiKey}` } : {},
      });
      const j = (await r.json()) as { data?: Array<{ id: string }> };
      return (j.data ?? []).map((m) => ({ id: m.id, label: m.id }));
    }
  }

  const resp = await fetch('/api/ai/models', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ provider, apiKey, baseUrl }),
  });

  if (!resp.ok) {
    const err = (await resp.json().catch(() => null)) as { error?: string } | null;
    throw new Error(err?.error || `Failed to load models (${resp.status})`);
  }

  const data = (await resp.json()) as { models?: ProviderModelOption[] };
  return data.models ?? [];
}

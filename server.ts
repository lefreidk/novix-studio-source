import express from 'express';
import type { Request, Response } from 'express';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import { GoogleGenAI, ThinkingLevel } from '@google/genai';
import JSZip from 'jszip';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

type ProviderId = 'gemini' | 'openrouter' | 'venice' | 'local';

interface ProjectFileInput {
  path: string;
  content: string;
}

interface GenerateRequestBody {
  provider?: ProviderId;
  model?: string;
  mode?: 'create' | 'modify';
  prompt?: string;
  projectName?: string;
  websiteType?: string;
  designPreferences?: string;
  targetAudience?: string;
  language?: string;
  colorPreferences?: string;
  existingFiles?: ProjectFileInput[];
  conversationHistory?: Array<{ role: 'user' | 'assistant'; content: string }>;
  attachmentDataUrl?: string;
  providerConfig?: {
    apiKey?: string;
    baseUrl?: string;
  };
}

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured in the server environment.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function buildNovixSystemInstruction(mode: 'create' | 'modify', language = 'English'): string {
  const modeGuidance =
    mode === 'modify'
      ? `You are performing an INCREMENTAL MODIFICATION to an existing website project.
Preserve all working sections, layout structure, and files that the user did NOT ask to change.
Only modify the relevant files or sections requested, while ensuring all relative asset/CSS/JS references remain valid.`
      : `You are generating a COMPLETE, production-grade standalone landing page project from scratch.`;

  return `You are NOVIX Studio's specialized Landing Page Architecture Engine.
${modeGuidance}

CORE QUALITY STANDARDS:
1. Generate clean, semantic HTML5 in "index.html", well-structured CSS in "css/style.css", clean vanilla JavaScript in "js/script.js", and documentation in "README.md".
2. Ensure "index.html" links properly to "./css/style.css" and "./js/script.js" using relative paths so the exported ZIP works completely standalone offline or on any static host.
3. Make every layout genuinely responsive (375px mobile, 768px tablet, 1280px+ desktop), accessible (WCAG AA contrast, semantic landmarks, focus states, aria-labels), SEO-ready (<title>, meta description, OpenGraph tags), with working navigation, interactive sections (accordions/tabs/forms/CTAs with clean feedback), and crisp inline SVG graphics or CSS visual compositions rather than broken external image links.
4. Target content language: ${language}.
5. NEVER include any API keys, credentials, NOVIX telemetry, or server references in the generated website files.

OUTPUT FORMAT (STRICT):
First, write 1–3 concise sentences explaining what you built or modified in plain language.
Then output the complete structured project payload wrapped EXACTLY between these markers:

<<<NOVIX_PROJECT_JSON>>>
{
  "status": "${mode === 'modify' ? 'modification_completed' : 'generation_completed'}",
  "summary": "Short summary of what was created or updated",
  "changedFiles": ["index.html", "css/style.css", "js/script.js", "README.md"],
  "files": [
    { "path": "index.html", "content": "..." },
    { "path": "css/style.css", "content": "..." },
    { "path": "js/script.js", "content": "..." },
    { "path": "README.md", "content": "..." }
  ]
}
<<<END_NOVIX_PROJECT_JSON>>>

Ensure valid JSON inside the markers with properly escaped strings. Return complete file contents for every included file so it renders immediately.`;
}

function buildUserPrompt(body: GenerateRequestBody): string {
  const parts: string[] = [];

  if (body.mode === 'create') {
    parts.push(`PROJECT BRIEF:`);
    if (body.projectName) parts.push(`- Project Name: ${body.projectName}`);
    if (body.websiteType) parts.push(`- Website Category: ${body.websiteType}`);
    if (body.targetAudience) parts.push(`- Target Audience: ${body.targetAudience}`);
    if (body.designPreferences) parts.push(`- Design Direction: ${body.designPreferences}`);
    if (body.colorPreferences) parts.push(`- Color Palette: ${body.colorPreferences}`);
    if (body.language) parts.push(`- Language: ${body.language}`);
    parts.push(`\nUSER VISION:\n${body.prompt ?? ''}`);
  } else {
    parts.push(`MODIFICATION REQUEST:\n${body.prompt ?? ''}`);
    if (body.existingFiles && body.existingFiles.length > 0) {
      parts.push(`\nCURRENT PROJECT FILES (preserve everything unaffected):`);
      for (const file of body.existingFiles) {
        parts.push(`\n--- FILE: ${file.path} ---\n${file.content}`);
      }
    }
  }

  return parts.join('\n');
}

function sendSseEvent(res: Response, event: string, data: unknown): void {
  if (res.writableEnded) return;
  res.write(`event: ${event}\n`);
  res.write(`data: ${JSON.stringify(data)}\n\n`);
}

function parseProjectPayload(rawText: string): {
  explanation: string;
  payload: {
    status: string;
    summary: string;
    changedFiles?: string[];
    files: ProjectFileInput[];
  } | null;
  error?: string;
} {
  const startMarker = '<<<NOVIX_PROJECT_JSON>>>';
  const endMarker = '<<<END_NOVIX_PROJECT_JSON>>>';
  const startIdx = rawText.indexOf(startMarker);
  const endIdx = rawText.indexOf(endMarker);

  if (startIdx !== -1 && endIdx !== -1 && endIdx > startIdx) {
    const explanation = rawText.slice(0, startIdx).trim();
    const jsonRaw = rawText.slice(startIdx + startMarker.length, endIdx).trim();
    try {
      const parsed = JSON.parse(jsonRaw) as {
        status?: string;
        summary?: string;
        changedFiles?: string[];
        files?: ProjectFileInput[];
      };
      if (!Array.isArray(parsed.files) || parsed.files.length === 0) {
        return { explanation, payload: null, error: 'AI response contained no generated website files.' };
      }
      const hasHtml = parsed.files.some((f) => f.path === 'index.html' && f.content.trim().length > 20);
      if (!hasHtml) {
        return { explanation, payload: null, error: 'Validation error: generated output is missing a valid index.html.' };
      }
      return {
        explanation,
        payload: {
          status: parsed.status ?? 'generation_completed',
          summary: parsed.summary ?? explanation,
          changedFiles: parsed.changedFiles ?? parsed.files.map((f) => f.path),
          files: parsed.files,
        },
      };
    } catch {
      return {
        explanation,
        payload: null,
        error: 'Validation error: generated project JSON could not be parsed cleanly.',
      };
    }
  }

  // Fallback: attempt to extract JSON code fence if markers were omitted by third-party models
  const fenceMatch = rawText.match(/```json\s*([\s\S]*?)```/i);
  if (fenceMatch && fenceMatch[1]) {
    try {
      const parsed = JSON.parse(fenceMatch[1].trim()) as {
        status?: string;
        summary?: string;
        changedFiles?: string[];
        files?: ProjectFileInput[];
      };
      if (Array.isArray(parsed.files) && parsed.files.length > 0) {
        return {
          explanation: rawText.slice(0, fenceMatch.index ?? 0).trim(),
          payload: {
            status: parsed.status ?? 'generation_completed',
            summary: parsed.summary ?? 'Website updated.',
            changedFiles: parsed.changedFiles ?? parsed.files.map((f) => f.path),
            files: parsed.files,
          },
        };
      }
    } catch {
      // fall through to validation error
    }
  }

  return {
    explanation: rawText.trim(),
    payload: null,
    error: 'The selected model did not return the structured website file format.',
  };
}

async function startServer(): Promise<void> {
  const app = express();
  const port = Number(process.env.PORT ?? 3000);

  app.use(express.json({ limit: '12mb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({
      ok: true,
      app: 'NOVIX Studio',
      geminiConfigured: Boolean(process.env.GEMINI_API_KEY),
    });
  });

  app.post('/api/ai/models', async (req: Request, res: Response) => {
    const { provider, apiKey, baseUrl } = req.body as {
      provider?: ProviderId;
      apiKey?: string;
      baseUrl?: string;
    };

    try {
      if (provider === 'gemini') {
        res.json({
          models: [
            { id: 'gemini-4-hydrogen', label: 'NOVIX Fast Studio (Hydrogen)', tier: 'fast' },
            { id: 'gemini-4-neon', label: 'NOVIX Pro Architect (Neon)', tier: 'pro' },
            { id: 'gemini-3.1-flash-lite', label: 'NOVIX Lite', tier: 'lite' },
          ],
        });
        return;
      }

      if (provider === 'openrouter') {
        const resp = await fetch('https://openrouter.ai/api/v1/models', {
          headers: apiKey ? { Authorization: `Bearer ${apiKey}` } : {},
        });
        if (!resp.ok) {
          res.status(resp.status).json({ error: `OpenRouter returned ${resp.status}` });
          return;
        }
        const json = (await resp.json()) as { data?: Array<{ id: string; name?: string }> };
        const models = (json.data ?? []).slice(0, 60).map((m) => ({
          id: m.id,
          label: m.name ?? m.id,
        }));
        res.json({ models });
        return;
      }

      if (provider === 'venice') {
        const resp = await fetch('https://api.venice.ai/api/v1/models', {
          headers: apiKey ? { Authorization: `Bearer ${apiKey}` } : {},
        });
        if (!resp.ok) {
          res.status(resp.status).json({ error: `Venice returned ${resp.status}` });
          return;
        }
        const json = (await resp.json()) as { data?: Array<{ id: string }> };
        const models = (json.data ?? []).slice(0, 50).map((m) => ({
          id: m.id,
          label: m.id,
        }));
        res.json({ models });
        return;
      }

      if (provider === 'local') {
        const cleanBase = (baseUrl || 'http://127.0.0.1:11434/v1').replace(/\/+$/, '');
        const resp = await fetch(`${cleanBase}/models`, {
          headers: apiKey ? { Authorization: `Bearer ${apiKey}` } : {},
        });
        if (!resp.ok) {
          res.status(resp.status).json({ error: `Local endpoint returned ${resp.status}` });
          return;
        }
        const json = (await resp.json()) as { data?: Array<{ id: string }> };
        const models = (json.data ?? []).map((m) => ({
          id: m.id,
          label: m.id,
        }));
        res.json({ models });
        return;
      }

      res.status(400).json({ error: 'Unsupported provider.' });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unable to reach provider endpoint.';
      res.status(502).json({ error: message });
    }
  });

  app.post('/api/ai/generate', async (req: Request, res: Response) => {
    const body = req.body as GenerateRequestBody;
    const provider: ProviderId = body.provider ?? 'gemini';
    const mode: 'create' | 'modify' = body.mode ?? 'create';
    const prompt = (body.prompt ?? '').trim();

    if (!prompt) {
      res.status(400).json({ error: 'A prompt description is required.' });
      return;
    }

    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');

    const abortController = new AbortController();
    res.on('close', () => {
      if (!res.writableEnded) {
        abortController.abort();
      }
    });

    const systemInstruction = buildNovixSystemInstruction(mode, body.language || 'English');
    const userPrompt = buildUserPrompt(body);
    let accumulated = '';

    try {
      sendSseEvent(res, 'status', {
        phase: mode === 'modify' ? 'Analyzing existing files and applying edits' : 'Designing landing page architecture',
      });

      if (provider === 'gemini') {
        const ai = getGeminiClient();
        const selectedModel = body.model || 'gemini-4-hydrogen';

        const contentsParts: Array<{ text: string } | { inlineData: { mimeType: string; data: string } }> = [];

        if (body.attachmentDataUrl && body.attachmentDataUrl.startsWith('data:')) {
          const match = body.attachmentDataUrl.match(/^data:([^;]+);base64,(.+)$/);
          if (match) {
            contentsParts.push({
              inlineData: {
                mimeType: match[1],
                data: match[2],
              },
            });
          }
        }

        const historyContext = (body.conversationHistory ?? [])
          .slice(-6)
          .map((m) => `${m.role === 'user' ? 'User' : 'NOVIX'}: ${m.content}`)
          .join('\n');

        const fullPrompt = historyContext
          ? `RECENT CONVERSATION CONTEXT:\n${historyContext}\n\n${userPrompt}`
          : userPrompt;

        contentsParts.push({ text: fullPrompt });

        const thinkingConfig =
          selectedModel === 'gemini-4-hydrogen'
            ? { thinkingLevel: ThinkingLevel.LOW }
            : selectedModel === 'gemini-4-neon'
              ? { thinkingLevel: ThinkingLevel.MEDIUM }
              : undefined;

        let lastStreamErr: unknown = null;
        for (let attempt = 0; attempt < 3; attempt++) {
          if (abortController.signal.aborted) break;
          try {
            const stream = await ai.models.generateContentStream({
              model: selectedModel,
              contents: { parts: contentsParts },
              config: {
                systemInstruction,
                ...(thinkingConfig ? { thinkingConfig } : {}),
              },
            });

            for await (const chunk of stream) {
              if (abortController.signal.aborted) break;
              const delta = chunk.text ?? '';
              if (delta) {
                accumulated += delta;
                sendSseEvent(res, 'chunk', { text: delta, totalLength: accumulated.length });
              }
            }
            lastStreamErr = null;
            break;
          } catch (streamErr) {
            lastStreamErr = streamErr;
            const errMsg = streamErr instanceof Error ? streamErr.message : String(streamErr);
            const isTransient =
              errMsg.includes('503') ||
              errMsg.includes('UNAVAILABLE') ||
              errMsg.includes('429') ||
              errMsg.includes('RESOURCE_EXHAUSTED');
            if (!isTransient || accumulated.length > 0 || attempt === 2) {
              throw streamErr;
            }
            sendSseEvent(res, 'status', {
              phase: `Model busy, retrying (${attempt + 2}/3)...`,
            });
            await new Promise((r) => setTimeout(r, 900 * (attempt + 1)));
          }
        }
        if (lastStreamErr) {
          throw lastStreamErr;
        }
      } else {
        // OpenRouter, Venice, or Local OpenAI-compatible streaming
        let endpoint = '';
        const headers: Record<string, string> = {
          'Content-Type': 'application/json',
        };

        if (provider === 'openrouter') {
          if (!body.providerConfig?.apiKey) {
            throw new Error('OpenRouter API key is required. Configure it in Settings > API Keys.');
          }
          endpoint = 'https://openrouter.ai/api/v1/chat/completions';
          headers['Authorization'] = `Bearer ${body.providerConfig.apiKey}`;
          headers['HTTP-Referer'] = process.env.APP_URL || 'https://novix.studio';
          headers['X-Title'] = 'NOVIX Studio';
        } else if (provider === 'venice') {
          if (!body.providerConfig?.apiKey) {
            throw new Error('Venice API key is required. Configure it in Settings > API Keys.');
          }
          endpoint = 'https://api.venice.ai/api/v1/chat/completions';
          headers['Authorization'] = `Bearer ${body.providerConfig.apiKey}`;
        } else {
          const base = (body.providerConfig?.baseUrl || 'http://127.0.0.1:11434/v1').replace(/\/+$/, '');
          endpoint = `${base}/chat/completions`;
          if (body.providerConfig?.apiKey) {
            headers['Authorization'] = `Bearer ${body.providerConfig.apiKey}`;
          }
        }

        const messages: Array<{ role: string; content: string }> = [
          { role: 'system', content: systemInstruction },
          ...(body.conversationHistory ?? []).slice(-6).map((m) => ({
            role: m.role,
            content: m.content,
          })),
          { role: 'user', content: userPrompt },
        ];

        const upstream = await fetch(endpoint, {
          method: 'POST',
          headers,
          signal: abortController.signal,
          body: JSON.stringify({
            model: body.model || (provider === 'openrouter' ? 'anthropic/claude-3.5-sonnet' : 'llama-3.3-70b'),
            messages,
            stream: true,
          }),
        });

        if (!upstream.ok || !upstream.body) {
          const errorText = await upstream.text().catch(() => '');
          throw new Error(`Provider error (${upstream.status}): ${errorText.slice(0, 220) || upstream.statusText}`);
        }

        const reader = upstream.body.getReader();
        const decoder = new TextDecoder();
        let buffer = '';

        while (true) {
          const { value, done } = await reader.read();
          if (done || abortController.signal.aborted) break;
          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split('\n');
          buffer = lines.pop() ?? '';

          for (const line of lines) {
            const trimmed = line.trim();
            if (!trimmed.startsWith('data:')) continue;
            const dataStr = trimmed.slice(5).trim();
            if (dataStr === '[DONE]') continue;
            try {
              const parsed = JSON.parse(dataStr) as {
                choices?: Array<{ delta?: { content?: string } }>;
              };
              const delta = parsed.choices?.[0]?.delta?.content ?? '';
              if (delta) {
                accumulated += delta;
                sendSseEvent(res, 'chunk', { text: delta, totalLength: accumulated.length });
              }
            } catch {
              // ignore partial SSE JSON frames
            }
          }
        }
      }

      if (abortController.signal.aborted) {
        sendSseEvent(res, 'aborted', { message: 'Generation stopped by user.' });
        res.end();
        return;
      }

      sendSseEvent(res, 'status', { phase: 'Validating generated source files' });
      const parsed = parseProjectPayload(accumulated);

      if (!parsed.payload) {
        sendSseEvent(res, 'error', {
          status: 'validation_error',
          message: parsed.error ?? 'Failed to validate generated project output.',
          rawExplanation: parsed.explanation,
        });
        res.end();
        return;
      }

      sendSseEvent(res, 'complete', {
        status: parsed.payload.status,
        explanation: parsed.explanation || parsed.payload.summary,
        summary: parsed.payload.summary,
        changedFiles: parsed.payload.changedFiles,
        files: parsed.payload.files,
      });
      res.end();
    } catch (err) {
      if (abortController.signal.aborted) {
        res.end();
        return;
      }
      let message = err instanceof Error ? err.message : 'Generation failed due to an unexpected error.';
      try {
        const outer = JSON.parse(message) as { error?: { message?: string } };
        if (outer?.error?.message) {
          try {
            const inner = JSON.parse(outer.error.message) as { error?: { message?: string } };
            message = inner?.error?.message || outer.error.message;
          } catch {
            message = outer.error.message;
          }
        }
      } catch {
        // plain string message
      }
      sendSseEvent(res, 'error', {
        status: 'generation_failed',
        message,
      });
      res.end();
    }
  });

  app.get('/api/studio-source.zip', async (_req: Request, res: Response) => {
    try {
      const zip = new JSZip();
      const root = zip.folder('novix-studio');
      if (!root) {
        res.status(500).json({ error: 'Failed to create archive.' });
        return;
      }

      const singleFiles = [
        'index.html',
        'package.json',
        'metadata.json',
        'tsconfig.json',
        'vite.config.ts',
        'capacitor.config.ts',
        'server.ts',
        'NOTICE.md',
        '.env.example',
        'public/assets/aistudio/file_00000000471481f48edc0fb58d13f46d_976c1121.png',
      ];

      for (const relPath of singleFiles) {
        const absPath = path.resolve(__dirname, relPath);
        if (fs.existsSync(absPath)) {
          root.file(relPath, fs.readFileSync(absPath));
        }
      }

      const addDirRecursive = (relDir: string) => {
        const absDir = path.resolve(__dirname, relDir);
        if (!fs.existsSync(absDir)) return;
        for (const entry of fs.readdirSync(absDir, { withFileTypes: true })) {
          const nextRel = path.posix.join(relDir, entry.name);
          if (entry.isDirectory()) {
            addDirRecursive(nextRel);
          } else {
            root.file(nextRel, fs.readFileSync(path.resolve(__dirname, nextRel)));
          }
        }
      };

      addDirRecursive('src');
      addDirRecursive('docs');
      addDirRecursive('.github');

      const buffer = await zip.generateAsync({ type: 'nodebuffer', compression: 'DEFLATE' });
      res.setHeader('Content-Type', 'application/zip');
      res.setHeader('Content-Disposition', 'attachment; filename="novix-studio-source.zip"');
      res.send(buffer);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unable to package project files.';
      res.status(500).json({ error: message });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  }

  app.listen(port, '0.0.0.0', () => {
    console.log(`NOVIX Studio listening on http://0.0.0.0:${port}`);
  });
}

void startServer();

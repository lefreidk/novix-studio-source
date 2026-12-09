import React, { useRef, useState } from 'react';
import {
  Download,
  Eye,
  EyeOff,
  RefreshCw,
  Shield,
  Smartphone,
  Trash2,
  Upload,
} from 'lucide-react';
import { useNovixStore } from '../store/useNovixStore';
import type { ProviderId, ProviderModelOption } from '../types/novix';
import { fetchProviderModels } from '../lib/aiClient';
import { GlassCard } from '../components/ds/GlassCard';
import { GlassButton } from '../components/ds/GlassButton';
import { GlassInput } from '../components/ds/GlassInput';
import { GlassModal } from '../components/ds/GlassModal';
import { NovixLogo } from '../components/ds/NovixLogo';

const PROVIDER_META: Array<{
  id: ProviderId;
  name: string;
  description: string;
}> = [
  {
    id: 'gemini',
    name: 'NOVIX Built-in AI',
    description: 'Managed server-side engine ready out of the box',
  },
  {
    id: 'openrouter',
    name: 'OpenRouter',
    description: 'Access 60+ frontier models via OpenRouter API',
  },
  {
    id: 'venice',
    name: 'Venice AI',
    description: 'Privacy-first inference via Venice API',
  },
  {
    id: 'local',
    name: 'Local OpenAI-Compatible',
    description: 'Ollama, LM Studio, or vLLM on local network',
  },
];

const BUILTIN_GEMINI_MODELS: ProviderModelOption[] = [
  { id: 'gemini-4-hydrogen', label: 'NOVIX Fast Studio (Hydrogen)' },
  { id: 'gemini-4-neon', label: 'NOVIX Pro Architect (Neon)' },
  { id: 'gemini-3.1-flash-lite', label: 'NOVIX Lite' },
];

export const SettingsScreen: React.FC = () => {
  const settings = useNovixStore((s) => s.settings);
  const projects = useNovixStore((s) => s.projects);
  const updateSettings = useNovixStore((s) => s.updateSettings);
  const setProviderModel = useNovixStore((s) => s.setProviderModel);
  const importWorkspaceBackup = useNovixStore((s) => s.importWorkspaceBackup);
  const clearAllLocalProjects = useNovixStore((s) => s.clearAllLocalProjects);
  const addToast = useNovixStore((s) => s.addToast);

  const [showOpenRouterKey, setShowOpenRouterKey] = useState(false);
  const [showVeniceKey, setShowVeniceKey] = useState(false);
  const [fetchedModels, setFetchedModels] = useState<Record<ProviderId, ProviderModelOption[]>>({
    gemini: BUILTIN_GEMINI_MODELS,
    openrouter: [
      { id: 'anthropic/claude-3.5-sonnet', label: 'anthropic/claude-3.5-sonnet' },
      { id: 'openai/gpt-4o', label: 'openai/gpt-4o' },
      { id: 'deepseek/deepseek-chat', label: 'deepseek/deepseek-chat' },
    ],
    venice: [
      { id: 'llama-3.3-70b', label: 'llama-3.3-70b' },
      { id: 'qwen-2.5-coder-32b', label: 'qwen-2.5-coder-32b' },
    ],
    local: [
      { id: 'llama3.2', label: 'llama3.2' },
      { id: 'qwen2.5-coder', label: 'qwen2.5-coder' },
    ],
  });
  const [loadingModels, setLoadingModels] = useState(false);
  const [confirmClearOpen, setConfirmClearOpen] = useState(false);
  const backupInputRef = useRef<HTMLInputElement | null>(null);

  const activeProvider = settings.activeProvider;
  const activeModels = fetchedModels[activeProvider] ?? [];

  const handleRefreshModels = async () => {
    setLoadingModels(true);
    try {
      const apiKey =
        activeProvider === 'openrouter'
          ? settings.openrouterApiKey
          : activeProvider === 'venice'
            ? settings.veniceApiKey
            : activeProvider === 'local'
              ? settings.localApiKey
              : undefined;

      const models = await fetchProviderModels(
        activeProvider,
        apiKey,
        activeProvider === 'local' ? settings.localBaseUrl : undefined
      );

      if (models.length > 0) {
        setFetchedModels((prev) => ({ ...prev, [activeProvider]: models }));
        if (!models.some((m) => m.id === settings.selectedModels[activeProvider])) {
          setProviderModel(activeProvider, models[0].id);
        }
        addToast({
          type: 'success',
          title: 'Models refreshed',
          message: `Loaded ${models.length} models from ${activeProvider}`,
        });
      } else {
        addToast({ type: 'info', title: 'No models returned by endpoint' });
      }
    } catch (err) {
      addToast({
        type: 'error',
        title: 'Unable to fetch models',
        message: err instanceof Error ? err.message : 'Check provider credentials or endpoint.',
      });
    } finally {
      setLoadingModels(false);
    }
  };

  const handleExportBackup = () => {
    const payload = JSON.stringify(
      {
        exportedAt: new Date().toISOString(),
        app: 'NOVIX Studio',
        projects,
      },
      null,
      2
    );
    const blob = new Blob([payload], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `novix-backup-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1200);
    addToast({ type: 'success', title: 'Workspace backup exported' });
  };

  const handleImportBackup = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        if (typeof reader.result !== 'string') return;
        const { importedCount } = importWorkspaceBackup(reader.result);
        addToast({
          type: 'success',
          title: 'Backup restored',
          message: `Imported ${importedCount} project(s).`,
        });
      } catch (err) {
        addToast({
          type: 'error',
          title: 'Import failed',
          message: err instanceof Error ? err.message : 'Invalid backup JSON file.',
        });
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 pt-5 pb-28 space-y-6">
      <header className="pt-safe">
        <h1 className="text-xl sm:text-2xl font-bold text-[#F7F5EF]">Settings</h1>
        <p className="text-xs text-[#9EAD9F]">
          AI provider routing, model selection, glass appearance, privacy, and local workspace data.
        </p>
      </header>

      {/* 1. AI Providers */}
      <section className="space-y-2.5">
        <h2 className="text-xs font-semibold uppercase tracking-wider text-[#A8B9A5]">
          1. AI Providers
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {PROVIDER_META.map((p) => {
            const active = settings.activeProvider === p.id;
            return (
              <GlassCard
                key={p.id}
                interactive
                padding="sm"
                tier={active ? 'rich' : 'subtle'}
                onClick={() => updateSettings({ activeProvider: p.id })}
                className={active ? 'border-[#00D99A]/45' : ''}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-semibold text-[#F7F5EF]">{p.name}</h3>
                    <p className="text-xs text-[#9EAD9F] mt-0.5">{p.description}</p>
                  </div>
                  <span
                    className={`text-[11px] font-semibold shrink-0 ${
                      active ? 'text-[#00D99A]' : 'text-[#9EAD9F]/60'
                    }`}
                  >
                    {active ? 'Active' : 'Select'}
                  </span>
                </div>
              </GlassCard>
            );
          })}
        </div>
      </section>

      {/* 2. External Provider Credentials */}
      <section className="space-y-2.5">
        <h2 className="text-xs font-semibold uppercase tracking-wider text-[#A8B9A5]">
          2. API Keys & Endpoints
        </h2>
        <GlassCard tier="subtle" className="space-y-4">
          <div className="rounded-xl bg-[#0B100E]/70 border border-[#A8B9A5]/15 p-3 text-xs text-[#9EAD9F]">
            <span className="font-semibold text-[#F7F5EF]">NOVIX Built-in AI: </span>
            Configured securely on the server. External keys below are stored locally on your device only and never written into exported website files.
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-[#A8B9A5]">
              OpenRouter API Key
            </label>
            <div className="flex items-center gap-2">
              <input
                type={showOpenRouterKey ? 'text' : 'password'}
                value={settings.openrouterApiKey}
                onChange={(e) => updateSettings({ openrouterApiKey: e.target.value })}
                placeholder="sk-or-v1-..."
                autoComplete="off"
                className="flex-1 min-h-[44px] px-3.5 rounded-xl bg-[#111914] border border-[#A8B9A5]/20 text-sm text-[#F7F5EF] placeholder:text-[#9EAD9F]/45 focus:outline-none focus:border-[#00D99A]/60"
              />
              <button
                type="button"
                onClick={() => setShowOpenRouterKey((v) => !v)}
                aria-label="Toggle OpenRouter key visibility"
                className="min-w-[44px] min-h-[44px] rounded-xl bg-[#18221C] border border-[#A8B9A5]/15 flex items-center justify-center text-[#9EAD9F] hover:text-[#F7F5EF] cursor-pointer"
              >
                {showOpenRouterKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-[#A8B9A5]">
              Venice API Key
            </label>
            <div className="flex items-center gap-2">
              <input
                type={showVeniceKey ? 'text' : 'password'}
                value={settings.veniceApiKey}
                onChange={(e) => updateSettings({ veniceApiKey: e.target.value })}
                placeholder="Venice bearer token"
                autoComplete="off"
                className="flex-1 min-h-[44px] px-3.5 rounded-xl bg-[#111914] border border-[#A8B9A5]/20 text-sm text-[#F7F5EF] placeholder:text-[#9EAD9F]/45 focus:outline-none focus:border-[#00D99A]/60"
              />
              <button
                type="button"
                onClick={() => setShowVeniceKey((v) => !v)}
                aria-label="Toggle Venice key visibility"
                className="min-w-[44px] min-h-[44px] rounded-xl bg-[#18221C] border border-[#A8B9A5]/15 flex items-center justify-center text-[#9EAD9F] hover:text-[#F7F5EF] cursor-pointer"
              >
                {showVeniceKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <GlassInput
              label="Local OpenAI-Compatible Base URL"
              value={settings.localBaseUrl}
              onChange={(e) => updateSettings({ localBaseUrl: e.target.value })}
              placeholder="http://127.0.0.1:11434/v1"
            />
            <GlassInput
              label="Local Endpoint Token (optional)"
              type="password"
              value={settings.localApiKey}
              onChange={(e) => updateSettings({ localApiKey: e.target.value })}
              placeholder="Optional local token"
            />
          </div>
        </GlassCard>
      </section>

      {/* 3. Model Selection */}
      <section className="space-y-2.5">
        <h2 className="text-xs font-semibold uppercase tracking-wider text-[#A8B9A5]">
          3. Model Selection ({activeProvider})
        </h2>
        <GlassCard tier="subtle" className="space-y-3">
          <div className="flex flex-col sm:flex-row gap-2.5">
            <select
              aria-label="Select AI model"
              value={settings.selectedModels[activeProvider]}
              onChange={(e) => setProviderModel(activeProvider, e.target.value)}
              className="flex-1 min-h-[44px] px-3.5 rounded-xl bg-[#111914] border border-[#A8B9A5]/20 text-sm text-[#F7F5EF] focus:outline-none focus:border-[#00D99A]/60"
            >
              {activeModels.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.label}
                </option>
              ))}
            </select>
            <GlassButton
              variant="secondary"
              onClick={handleRefreshModels}
              loading={loadingModels}
            >
              <RefreshCw className={`w-4 h-4 ${loadingModels ? 'animate-spin' : ''}`} />
              <span>Refresh Models</span>
            </GlassButton>
          </div>

          {activeProvider !== 'gemini' && (
            <GlassInput
              label="Or enter custom model identifier"
              value={settings.selectedModels[activeProvider]}
              onChange={(e) => setProviderModel(activeProvider, e.target.value)}
              placeholder="provider/model-name"
            />
          )}
        </GlassCard>
      </section>

      {/* 4. Appearance & 5. Language */}
      <section className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="space-y-2.5">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-[#A8B9A5]">
            4. Appearance
          </h2>
          <GlassCard tier="subtle" className="space-y-3">
            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-[#A8B9A5]">
                Glassmorphism Intensity
              </label>
              <div className="grid grid-cols-3 gap-1.5">
                {(['subtle', 'balanced', 'rich'] as const).map((tier) => (
                  <button
                    key={tier}
                    type="button"
                    onClick={() => updateSettings({ glassIntensity: tier })}
                    className={`min-h-[40px] rounded-xl text-xs font-semibold capitalize transition-colors cursor-pointer border ${
                      settings.glassIntensity === tier
                        ? 'bg-[#183D32] text-[#70F0C2] border-[#00D99A]/40'
                        : 'bg-[#111914] text-[#9EAD9F] border-[#A8B9A5]/15'
                    }`}
                  >
                    {tier}
                  </button>
                ))}
              </div>
            </div>

            <label className="flex items-center justify-between gap-3 pt-1 cursor-pointer">
              <span className="text-xs text-[#F7F5EF]">Compact workspace toolbar</span>
              <input
                type="checkbox"
                checked={settings.compactWorkspaceHeader}
                onChange={(e) => updateSettings({ compactWorkspaceHeader: e.target.checked })}
                className="w-4 h-4 accent-[#00D99A]"
              />
            </label>
          </GlassCard>
        </div>

        <div className="space-y-2.5">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-[#A8B9A5]">
            5. Language
          </h2>
          <GlassCard tier="subtle" className="space-y-2">
            <label
              htmlFor="settings-language"
              className="block text-xs font-semibold text-[#A8B9A5]"
            >
              Default generation language
            </label>
            <select
              id="settings-language"
              value={settings.appLanguage}
              onChange={(e) =>
                updateSettings({
                  appLanguage: e.target.value as 'English' | 'French' | 'Arabic' | 'Spanish',
                })
              }
              className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#111914] border border-[#A8B9A5]/20 text-sm text-[#F7F5EF] focus:outline-none focus:border-[#00D99A]/60"
            >
              <option value="English">English</option>
              <option value="French">French</option>
              <option value="Arabic">Arabic</option>
              <option value="Spanish">Spanish</option>
            </select>
          </GlassCard>
        </div>
      </section>

      {/* 6. Privacy & 7. Local Data */}
      <section className="space-y-2.5">
        <h2 className="text-xs font-semibold uppercase tracking-wider text-[#A8B9A5]">
          6. Privacy & 7. Local Data
        </h2>
        <GlassCard tier="subtle" className="space-y-4">
          <div className="flex items-start gap-3">
            <Shield className="w-4 h-4 text-[#00D99A] mt-0.5 shrink-0" />
            <p className="text-xs text-[#9EAD9F] leading-relaxed">
              NOVIX Studio operates local-first. Projects, generated code, and conversation history stay on your device. No analytics telemetry is collected.
            </p>
          </div>

          <div className="space-y-2.5 pt-1 border-t border-[#A8B9A5]/12">
            <label className="flex items-center justify-between gap-3 cursor-pointer">
              <span className="text-xs text-[#F7F5EF]">Persist projects & history locally</span>
              <input
                type="checkbox"
                checked={settings.saveLocalHistory}
                onChange={(e) => updateSettings({ saveLocalHistory: e.target.checked })}
                className="w-4 h-4 accent-[#00D99A]"
              />
            </label>
            <label className="flex items-center justify-between gap-3 cursor-pointer">
              <span className="text-xs text-[#F7F5EF]">
                Sanitize credentials before ZIP export
              </span>
              <input
                type="checkbox"
                checked={settings.strictSecretSanitizer}
                onChange={(e) => updateSettings({ strictSecretSanitizer: e.target.checked })}
                className="w-4 h-4 accent-[#00D99A]"
              />
            </label>
          </div>

          <div className="pt-2 border-t border-[#A8B9A5]/12 flex flex-wrap gap-2">
            <GlassButton size="sm" onClick={handleExportBackup} disabled={projects.length === 0}>
              <Download className="w-3.5 h-3.5" />
              <span>Backup JSON</span>
            </GlassButton>

            <input
              ref={backupInputRef}
              type="file"
              accept="application/json"
              onChange={handleImportBackup}
              className="hidden"
            />
            <GlassButton size="sm" onClick={() => backupInputRef.current?.click()}>
              <Upload className="w-3.5 h-3.5" />
              <span>Restore Backup</span>
            </GlassButton>

            <GlassButton
              variant="danger"
              size="sm"
              disabled={projects.length === 0}
              onClick={() => setConfirmClearOpen(true)}
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Clear Local Data</span>
            </GlassButton>
          </div>
        </GlassCard>
      </section>

      {/* 8. About NOVIX */}
      <section className="space-y-2.5">
        <h2 className="text-xs font-semibold uppercase tracking-wider text-[#A8B9A5]">
          8. About NOVIX
        </h2>
        <GlassCard tier="balanced" className="space-y-3">
          <NovixLogo size="md" showWordmark showTagline />
          <div className="text-xs text-[#9EAD9F] space-y-1.5 leading-relaxed">
            <p>
              <span className="text-[#F7F5EF] font-semibold">NOVIX Studio</span> — AI Landing Page Creation Studio owned by{' '}
              <span className="text-[#F7F5EF]">Lefreid Khalil</span>.
            </p>
            <p className="flex items-center gap-1.5">
              <Smartphone className="w-3.5 h-3.5 text-[#00D99A] shrink-0" />
              <span>Mobile-first responsive studio configured for Capacitor Android packaging.</span>
            </p>
            <p className="text-[11px] text-[#9EAD9F]/80">
              Multi-provider architecture adapted from G0DM0D3 under AGPL-3.0 open-source license terms.
            </p>
          </div>
          <div className="pt-2 border-t border-[#A8B9A5]/12">
            <a
              href="/api/studio-source.zip"
              download="novix-studio-source.zip"
              className="min-h-[40px] px-4 rounded-xl bg-[#183D32]/85 hover:bg-[#183D32] border border-[#00D99A]/35 text-xs font-semibold text-[#70F0C2] inline-flex items-center gap-2 transition-colors"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Download NOVIX Studio Source (.zip)</span>
            </a>
          </div>
        </GlassCard>
      </section>

      {/* Clear Data Confirmation */}
      <GlassModal
        open={confirmClearOpen}
        onClose={() => setConfirmClearOpen(false)}
        title="Clear All Local Projects"
      >
        <div className="space-y-4">
          <p className="text-sm text-[#F7F5EF]">
            Remove all {projects.length} local projects from this device? Export a JSON backup first if you want to keep a copy.
          </p>
          <div className="flex justify-end gap-2">
            <GlassButton variant="ghost" onClick={() => setConfirmClearOpen(false)}>
              Cancel
            </GlassButton>
            <GlassButton
              variant="danger"
              onClick={() => {
                clearAllLocalProjects();
                setConfirmClearOpen(false);
                addToast({ type: 'info', title: 'Local project storage cleared' });
              }}
            >
              Clear All
            </GlassButton>
          </div>
        </div>
      </GlassModal>
    </div>
  );
};

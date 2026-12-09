import React from 'react';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { CATEGORY_PRESETS, useNovixStore } from '../store/useNovixStore';
import type { WebsiteCategory } from '../types/novix';
import { useWebsiteGeneration } from '../hooks/useWebsiteGeneration';
import { GlassCard } from '../components/ds/GlassCard';
import { GlassInput, GlassTextArea } from '../components/ds/GlassInput';
import { GlassButton } from '../components/ds/GlassButton';

const CATEGORIES = Object.keys(CATEGORY_PRESETS) as WebsiteCategory[];
const LANGUAGES = ['English', 'French', 'Arabic', 'Spanish', 'German'];

export const NewProjectScreen: React.FC = () => {
  const draft = useNovixStore((s) => s.newProjectDraft);
  const updateDraft = useNovixStore((s) => s.updateNewProjectDraft);
  const settings = useNovixStore((s) => s.settings);
  const updateSettings = useNovixStore((s) => s.updateSettings);
  const setProviderModel = useNovixStore((s) => s.setProviderModel);
  const setScreen = useNovixStore((s) => s.setScreen);
  const isGenerating = useNovixStore((s) => s.isGenerating);

  const { createAndGenerate } = useWebsiteGeneration();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft.description.trim() || isGenerating) return;
    await createAndGenerate(draft);
  };

  const handleCategoryChange = (cat: WebsiteCategory) => {
    const preset = CATEGORY_PRESETS[cat];
    updateDraft({
      websiteType: cat,
      designPreferences: draft.designPreferences || preset.defaultStyle,
      colorPreferences: draft.colorPreferences || preset.defaultPalette,
    });
  };

  const modelChoices =
    settings.activeProvider === 'gemini'
      ? [
          { id: 'gemini-4-hydrogen', label: 'NOVIX Fast Studio (Hydrogen)' },
          { id: 'gemini-4-neon', label: 'NOVIX Pro Architect (Neon)' },
          { id: 'gemini-3.1-flash-lite', label: 'NOVIX Lite' },
        ]
      : [
          {
            id: settings.selectedModels[settings.activeProvider],
            label: settings.selectedModels[settings.activeProvider],
          },
        ];

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 pt-4 pb-16 space-y-6">
      <header className="flex items-center justify-between gap-3 pt-safe">
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            type="button"
            onClick={() => setScreen('home')}
            aria-label="Back to Home"
            className="min-w-[42px] min-h-[42px] rounded-xl novix-glass-subtle flex items-center justify-center text-[#9EAD9F] hover:text-[#F7F5EF] cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div className="min-w-0">
            <h1 className="text-lg sm:text-xl font-bold text-[#F7F5EF] truncate">
              New Website Project
            </h1>
            <p className="text-xs text-[#9EAD9F]">
              Only your description is required — AI infers smart defaults for everything else.
            </p>
          </div>
        </div>
      </header>

      <form onSubmit={handleSubmit} className="space-y-5">
        <GlassCard tier="balanced" className="space-y-4">
          <GlassInput
            label="Project name (optional)"
            value={draft.name}
            onChange={(e) => updateDraft({ name: e.target.value })}
            placeholder="e.g., Aurelia Botanical Footwear"
          />

          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-[#A8B9A5]">Website type</label>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {CATEGORIES.map((cat) => {
                const active = draft.websiteType === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => handleCategoryChange(cat)}
                    className={`min-h-[40px] px-3 py-2 rounded-xl text-xs font-medium text-left transition-colors cursor-pointer border ${
                      active
                        ? 'bg-[#183D32]/85 text-[#70F0C2] border-[#00D99A]/45'
                        : 'bg-[#111914]/80 text-[#9EAD9F] hover:text-[#F7F5EF] border-[#A8B9A5]/15'
                    }`}
                  >
                    {cat}
                  </button>
                );
              })}
            </div>
          </div>

          <GlassTextArea
            label="Project description"
            rows={4}
            required
            value={draft.description}
            onChange={(e) => updateDraft({ description: e.target.value })}
            placeholder="Describe your product, sections you want (hero, testimonials, pricing, FAQ), and conversion goals..."
          />
        </GlassCard>

        <GlassCard tier="subtle" className="space-y-4">
          <p className="text-xs font-semibold text-[#F7F5EF]">
            Optional Style & Audience Preferences
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <GlassInput
              label="Color preferences"
              value={draft.colorPreferences}
              onChange={(e) => updateDraft({ colorPreferences: e.target.value })}
              placeholder="e.g., Forest green, charcoal, and ivory"
            />
            <GlassInput
              label="Target audience"
              value={draft.targetAudience}
              onChange={(e) => updateDraft({ targetAudience: e.target.value })}
              placeholder="e.g., Healthcare professionals & runners"
            />
          </div>

          <GlassInput
            label="Design preferences"
            value={draft.designPreferences}
            onChange={(e) => updateDraft({ designPreferences: e.target.value })}
            placeholder="e.g., Minimal editorial luxury with crisp typography"
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label
                htmlFor="new-project-lang"
                className="block text-xs font-semibold text-[#A8B9A5]"
              >
                Website language
              </label>
              <select
                id="new-project-lang"
                value={draft.language}
                onChange={(e) => updateDraft({ language: e.target.value })}
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#111914] border border-[#A8B9A5]/20 text-sm text-[#F7F5EF] focus:outline-none focus:border-[#00D99A]/60"
              >
                {LANGUAGES.map((lang) => (
                  <option key={lang} value={lang}>
                    {lang}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="new-project-model"
                className="block text-xs font-semibold text-[#A8B9A5]"
              >
                AI model ({settings.activeProvider})
              </label>
              <select
                id="new-project-model"
                value={settings.selectedModels[settings.activeProvider]}
                onChange={(e) => {
                  setProviderModel(settings.activeProvider, e.target.value);
                  updateDraft({ model: e.target.value });
                }}
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#111914] border border-[#A8B9A5]/20 text-sm text-[#F7F5EF] focus:outline-none focus:border-[#00D99A]/60"
              >
                {modelChoices.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.label}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={() => {
                  updateSettings({});
                  setScreen('settings');
                }}
                className="text-[11px] text-[#00D99A] hover:underline cursor-pointer"
              >
                Switch AI provider in Settings
              </button>
            </div>
          </div>
        </GlassCard>

        <GlassButton
          type="submit"
          variant="primary"
          size="lg"
          fullWidth
          disabled={!draft.description.trim() || isGenerating}
        >
          <span>{isGenerating ? 'Generating Website...' : 'Generate Website'}</span>
          <ArrowRight className="w-4 h-4" />
        </GlassButton>
      </form>
    </div>
  );
};

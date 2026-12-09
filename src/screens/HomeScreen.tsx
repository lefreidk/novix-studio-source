import React, { useState } from 'react';
import { ArrowRight, Settings, ShoppingBag, Briefcase, Megaphone, Layers, User, Cpu } from 'lucide-react';
import { CATEGORY_PRESETS, useNovixStore } from '../store/useNovixStore';
import type { WebsiteCategory } from '../types/novix';
import { useWebsiteGeneration } from '../hooks/useWebsiteGeneration';
import { NovixLogo } from '../components/ds/NovixLogo';
import { GlassCard } from '../components/ds/GlassCard';
import { PromptComposer } from '../components/studio/PromptComposer';
import { ProjectCard } from '../components/studio/ProjectCard';

const CATEGORY_CARDS: Array<{
  id: WebsiteCategory;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'E-commerce', icon: ShoppingBag },
  { id: 'Product Landing Page', icon: Layers },
  { id: 'Marketing Website', icon: Megaphone },
  { id: 'Business Website', icon: Briefcase },
  { id: 'Portfolio', icon: User },
  { id: 'SaaS Landing Page', icon: Cpu },
];

export const HomeScreen: React.FC = () => {
  const homePrompt = useNovixStore((s) => s.homePrompt);
  const setHomePrompt = useNovixStore((s) => s.setHomePrompt);
  const projects = useNovixStore((s) => s.projects);
  const settings = useNovixStore((s) => s.settings);
  const isGenerating = useNovixStore((s) => s.isGenerating);
  const setTab = useNovixStore((s) => s.setTab);
  const setScreen = useNovixStore((s) => s.setScreen);
  const resetNewProjectDraft = useNovixStore((s) => s.resetNewProjectDraft);
  const openProject = useNovixStore((s) => s.openProject);
  const setExportModalProjectId = useNovixStore((s) => s.setExportModalProjectId);

  const { createAndGenerate, stopGeneration } = useWebsiteGeneration();
  const [selectedCategory, setSelectedCategory] = useState<WebsiteCategory>('Product Landing Page');
  const [attachment, setAttachment] = useState<{ name: string; dataUrl: string } | null>(null);

  const recentProjects = projects.slice(0, 4);

  const handleSelectCategory = (cat: WebsiteCategory) => {
    setSelectedCategory(cat);
    const preset = CATEGORY_PRESETS[cat];
    setHomePrompt(preset.promptTemplate);
  };

  const handleQuickGenerate = async () => {
    const cleanPrompt = homePrompt.trim();
    if (!cleanPrompt) return;

    const inferredTitle =
      cleanPrompt
        .replace(/^(create|build|design|make)\s+(a|an|the)?\s*/i, '')
        .split(/[.,\n]/)[0]
        .trim()
        .slice(0, 38) || `${selectedCategory}`;

    const preset = CATEGORY_PRESETS[selectedCategory];
    await createAndGenerate(
      {
        name: inferredTitle.charAt(0).toUpperCase() + inferredTitle.slice(1),
        websiteType: selectedCategory,
        description: cleanPrompt,
        designPreferences: preset.defaultStyle,
        targetAudience: 'Modern web visitors and customers',
        language: settings.appLanguage,
        colorPreferences: preset.defaultPalette,
        model: settings.selectedModels[settings.activeProvider],
      },
      attachment ?? undefined
    );
    setHomePrompt('');
    setAttachment(null);
  };

  const handleOpenOptions = () => {
    const preset = CATEGORY_PRESETS[selectedCategory];
    resetNewProjectDraft({
      websiteType: selectedCategory,
      description: homePrompt.trim(),
      designPreferences: preset.defaultStyle,
      colorPreferences: preset.defaultPalette,
      language: settings.appLanguage,
    });
    setScreen('new-project');
  };

  const providerLabel =
    settings.activeProvider === 'gemini'
      ? 'NOVIX AI'
      : settings.activeProvider === 'openrouter'
        ? 'OpenRouter'
        : settings.activeProvider === 'venice'
          ? 'Venice'
          : 'Local LLM';

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 pt-5 pb-28 space-y-8">
      {/* Compact Brand Header */}
      <header className="flex items-center justify-between gap-4 pt-safe">
        <NovixLogo size="md" showWordmark showTagline />
        <button
          type="button"
          onClick={() => setTab('settings')}
          aria-label="Open Settings"
          className="min-w-[44px] min-h-[44px] px-3 rounded-xl novix-glass-subtle text-[#9EAD9F] hover:text-[#F7F5EF] inline-flex items-center gap-2 text-xs font-medium transition-colors cursor-pointer"
        >
          <Settings className="w-4 h-4" />
          <span className="hidden sm:inline">Settings</span>
        </button>
      </header>

      {/* Hero Headline & Glass Prompt Composer */}
      <section className="space-y-5">
        <div className="space-y-2 max-w-2xl">
          <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight text-[#F7F5EF] text-balance leading-[1.12]">
            Turn ideas into websites.
          </h1>
          <p className="text-sm sm:text-base text-[#9EAD9F] leading-relaxed">
            Describe your vision. Let AI build the experience.
          </p>
        </div>

        <PromptComposer
          value={homePrompt}
          onChange={setHomePrompt}
          onSubmit={handleQuickGenerate}
          onStop={stopGeneration}
          onConfigureDetails={handleOpenOptions}
          isGenerating={isGenerating}
          providerLabel={`${providerLabel} · ${settings.selectedModels[settings.activeProvider]}`}
          attachmentDataUrl={attachment?.dataUrl}
          attachmentName={attachment?.name}
          onAttachImage={(name, dataUrl) => setAttachment({ name, dataUrl })}
          onRemoveAttachment={() => setAttachment(null)}
          placeholder="Example: Create a premium landing page for a medical footwear store using forest green and ivory."
          submitLabel="Generate"
        />
      </section>

      {/* Project Categories */}
      <section className="space-y-3">
        <div className="flex items-baseline justify-between gap-2">
          <h2 className="text-sm font-bold text-[#F7F5EF] tracking-tight">
            Suggested project categories
          </h2>
          <button
            type="button"
            onClick={handleOpenOptions}
            className="text-xs font-medium text-[#00D99A] hover:text-[#70F0C2] inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
          >
            <span>Detailed setup</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {CATEGORY_CARDS.map(({ id, icon: Icon }) => {
            const preset = CATEGORY_PRESETS[id];
            const active = selectedCategory === id;
            return (
              <GlassCard
                key={id}
                interactive
                padding="sm"
                tier={active ? 'rich' : 'subtle'}
                onClick={() => handleSelectCategory(id)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    handleSelectCategory(id);
                  }
                }}
                className={active ? 'border-[#00D99A]/45' : ''}
              >
                <div className="flex items-start gap-3">
                  <div
                    className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                      active
                        ? 'bg-[#00D99A]/18 text-[#00D99A] border border-[#00D99A]/35'
                        : 'bg-[#18221C] text-[#A8B9A5] border border-[#A8B9A5]/15'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-sm font-semibold text-[#F7F5EF] truncate">{id}</h3>
                    <p className="text-xs text-[#9EAD9F] mt-0.5 line-clamp-2 leading-relaxed">
                      {preset.subtitle}
                    </p>
                  </div>
                </div>
              </GlassCard>
            );
          })}
        </div>
      </section>

      {/* Recent Projects */}
      <section className="space-y-3">
        <div className="flex items-baseline justify-between gap-2">
          <h2 className="text-sm font-bold text-[#F7F5EF] tracking-tight">Recent projects</h2>
          {projects.length > 0 && (
            <button
              type="button"
              onClick={() => setTab('projects')}
              className="text-xs font-medium text-[#00D99A] hover:text-[#70F0C2] inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
            >
              <span>View all ({projects.length})</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {recentProjects.length === 0 ? (
          <GlassCard tier="subtle" className="text-center py-7 px-4">
            <p className="text-sm font-semibold text-[#F7F5EF]">No projects yet</p>
            <p className="text-xs text-[#9EAD9F] mt-1 max-w-md mx-auto leading-relaxed">
              Choose a category above or describe your landing page in the composer to create your first NOVIX project.
            </p>
          </GlassCard>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            {recentProjects.map((proj) => (
              <ProjectCard
                key={proj.id}
                project={proj}
                compact
                onOpen={(id) => openProject(id)}
                onRename={() => setTab('projects')}
                onDuplicate={() => setTab('projects')}
                onDelete={() => setTab('projects')}
                onExport={(id) => setExportModalProjectId(id)}
              />
            ))}
          </div>
        )}
      </section>
    </div>
  );
};

import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type {
  AppScreen,
  ChatMessage,
  GenerationOutcome,
  MainTab,
  NewProjectDraft,
  NovixSettings,
  PreviewViewport,
  Project,
  ProjectFile,
  ProviderId,
  ToastItem,
  WebsiteCategory,
  WorkspaceMode,
} from '../types/novix';

export const CATEGORY_PRESETS: Record<
  WebsiteCategory,
  {
    subtitle: string;
    promptTemplate: string;
    defaultPalette: string;
    defaultStyle: string;
  }
> = {
  'E-commerce': {
    subtitle: 'Product catalog, trust proof & conversion checkout CTA',
    promptTemplate:
      'Create a premium landing page for an online flagship store featuring a hero product showcase, curated collection cards, customer reviews, and a clear purchase call-to-action.',
    defaultPalette: 'Forest green, charcoal, and warm ivory accents',
    defaultStyle: 'Editorial luxury commerce with crisp product framing',
  },
  'Product Landing Page': {
    subtitle: 'Single flagship hardware or consumer product reveal',
    promptTemplate:
      'Build a focused product launch landing page with a bold above-the-fold product reveal, technical specification highlights, comparison strip, and pre-order CTA.',
    defaultPalette: 'Deep obsidian, emerald highlights, and crisp ivory type',
    defaultStyle: 'Precision hardware studio aesthetic',
  },
  'Marketing Website': {
    subtitle: 'Agency, campaign, or service conversion experience',
    promptTemplate:
      'Design a modern marketing agency landing page with strong value proposition, measurable client outcomes, service breakdown, case study highlights, and a consultation booking form.',
    defaultPalette: 'Charcoal slate, sage green, and mint interactive accents',
    defaultStyle: 'Clean editorial agency with sharp typographic contrast',
  },
  'Business Website': {
    subtitle: 'Local or B2B company credibility & lead capture',
    promptTemplate:
      'Create a trustworthy business website with an authoritative hero introduction, core services overview, client testimonials, FAQ accordion, and direct contact section.',
    defaultPalette: 'Dark forest green, ivory cards, and emerald CTAs',
    defaultStyle: 'Structured corporate modern with approachable warmth',
  },
  Portfolio: {
    subtitle: 'Designer, developer, or studio showcase',
    promptTemplate:
      'Build a minimalist creative portfolio landing page highlighting selected projects with interactive category filtering, bio philosophy, capabilities list, and direct inquiry link.',
    defaultPalette: 'Monochrome charcoal with restrained emerald accents',
    defaultStyle: 'Editorial gallery with generous negative space',
  },
  'SaaS Landing Page': {
    subtitle: 'Software platform, workflow showcase & pricing tiers',
    promptTemplate:
      'Create a high-converting SaaS landing page with product workflow preview, 3 core feature pillars, transparent monthly/annual pricing toggle, customer social proof, and trial CTA.',
    defaultPalette: 'Dark charcoal surfaces with emerald and mint accents',
    defaultStyle: 'Modern technical SaaS precision',
  },
};

const DEFAULT_SETTINGS: NovixSettings = {
  activeProvider: 'gemini',
  selectedModels: {
    gemini: 'gemini-4-hydrogen',
    openrouter: 'anthropic/claude-3.5-sonnet',
    venice: 'llama-3.3-70b',
    local: 'llama3.2',
  },
  openrouterApiKey: '',
  veniceApiKey: '',
  localBaseUrl: 'http://127.0.0.1:11434/v1',
  localApiKey: '',
  glassIntensity: 'balanced',
  compactWorkspaceHeader: false,
  appLanguage: 'English',
  saveLocalHistory: true,
  strictSecretSanitizer: true,
};

const DEFAULT_DRAFT: NewProjectDraft = {
  name: '',
  websiteType: 'Product Landing Page',
  description: '',
  designPreferences: 'Modern technical studio, crisp hierarchy, generous spacing',
  targetAudience: 'Modern digital buyers and founders',
  language: 'English',
  colorPreferences: 'Charcoal, forest green, and ivory',
  model: 'gemini-4-hydrogen',
};

function createId(prefix: string): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

interface NovixState {
  activeTab: MainTab;
  activeScreen: AppScreen;
  workspaceMode: WorkspaceMode;
  previewViewport: PreviewViewport;
  selectedProjectId: string | null;
  homePrompt: string;
  newProjectDraft: NewProjectDraft;

  projects: Project[];
  settings: NovixSettings;

  // Ephemeral runtime generation state (never persisted as active)
  isGenerating: boolean;
  generationPhase: string;
  streamingChars: number;
  generationOutcome: GenerationOutcome;
  exportModalProjectId: string | null;
  toasts: ToastItem[];

  // Navigation actions
  setTab: (tab: MainTab) => void;
  setScreen: (screen: AppScreen) => void;
  setWorkspaceMode: (mode: WorkspaceMode) => void;
  setPreviewViewport: (vp: PreviewViewport) => void;
  setHomePrompt: (prompt: string) => void;
  updateNewProjectDraft: (patch: Partial<NewProjectDraft>) => void;
  resetNewProjectDraft: (seed?: Partial<NewProjectDraft>) => void;

  // Project CRUD
  createProject: (draft: NewProjectDraft, initialUserPrompt?: string) => Project;
  openProject: (projectId: string, initialMode?: WorkspaceMode) => void;
  renameProject: (projectId: string, newName: string) => void;
  duplicateProject: (projectId: string) => Project | null;
  deleteProject: (projectId: string) => void;
  markProjectExported: (projectId: string) => void;

  // Workspace file & chat mutations
  addChatMessage: (projectId: string, msg: Omit<ChatMessage, 'id' | 'timestamp'>) => string;
  applyGenerationResult: (
    projectId: string,
    result: {
      status: GenerationOutcome;
      explanation: string;
      summary: string;
      changedFiles: string[];
      files: ProjectFile[];
    }
  ) => void;
  recordGenerationFailure: (
    projectId: string,
    status: GenerationOutcome,
    errorMessage: string
  ) => void;
  restoreVersion: (projectId: string, versionId: string) => void;
  updateSingleFile: (projectId: string, filePath: string, content: string) => void;

  // Runtime streaming controls
  setGenerationState: (patch: {
    isGenerating?: boolean;
    generationPhase?: string;
    streamingChars?: number;
    generationOutcome?: GenerationOutcome;
  }) => void;

  // Settings & Data Management
  updateSettings: (patch: Partial<NovixSettings>) => void;
  setProviderModel: (provider: ProviderId, modelId: string) => void;
  importWorkspaceBackup: (jsonText: string) => { importedCount: number };
  clearAllLocalProjects: () => void;

  // Modals & Toasts
  setExportModalProjectId: (projectId: string | null) => void;
  addToast: (toast: Omit<ToastItem, 'id'>) => void;
  dismissToast: (id: string) => void;
}

export const useNovixStore = create<NovixState>()(
  persist(
    (set, get) => ({
      activeTab: 'home',
      activeScreen: 'home',
      workspaceMode: 'preview',
      previewViewport: 'mobile',
      selectedProjectId: null,
      homePrompt: '',
      newProjectDraft: { ...DEFAULT_DRAFT },

      projects: [],
      settings: { ...DEFAULT_SETTINGS },

      isGenerating: false,
      generationPhase: '',
      streamingChars: 0,
      generationOutcome: 'idle',
      exportModalProjectId: null,
      toasts: [],

      setTab: (tab) =>
        set({
          activeTab: tab,
          activeScreen: tab,
        }),

      setScreen: (screen) => {
        if (screen === 'home' || screen === 'projects' || screen === 'settings') {
          set({ activeScreen: screen, activeTab: screen });
        } else {
          set({ activeScreen: screen });
        }
      },

      setWorkspaceMode: (mode) => set({ workspaceMode: mode }),
      setPreviewViewport: (vp) => set({ previewViewport: vp }),
      setHomePrompt: (prompt) => set({ homePrompt: prompt }),

      updateNewProjectDraft: (patch) =>
        set((state) => ({
          newProjectDraft: { ...state.newProjectDraft, ...patch },
        })),

      resetNewProjectDraft: (seed) =>
        set((state) => ({
          newProjectDraft: {
            ...DEFAULT_DRAFT,
            model: state.settings.selectedModels[state.settings.activeProvider],
            ...seed,
          },
        })),

      createProject: (draft, initialUserPrompt) => {
        const now = Date.now();
        const projectId = createId('proj');
        const cleanName = draft.name.trim() || 'Untitled Landing Page';
        const promptText = (initialUserPrompt ?? draft.description).trim();

        const initialMessages: ChatMessage[] = promptText
          ? [
              {
                id: createId('msg'),
                role: 'user',
                content: promptText,
                timestamp: now,
              },
            ]
          : [];

        const newProject: Project = {
          id: projectId,
          name: cleanName,
          description: promptText || 'AI-crafted landing page experience',
          websiteType: draft.websiteType,
          designPreferences: draft.designPreferences,
          targetAudience: draft.targetAudience,
          language: draft.language,
          colorPreferences: draft.colorPreferences,
          files: [],
          conversationHistory: initialMessages,
          currentVersion: 0,
          versions: [],
          createdAt: now,
          updatedAt: now,
          exportCount: 0,
        };

        set((state) => ({
          projects: [newProject, ...state.projects],
          selectedProjectId: projectId,
          activeScreen: 'workspace',
          workspaceMode: 'chat',
        }));

        return newProject;
      },

      openProject: (projectId, initialMode) => {
        const project = get().projects.find((p) => p.id === projectId);
        if (!project) return;
        const defaultMode: WorkspaceMode =
          initialMode ?? (project.files.length > 0 ? 'preview' : 'chat');
        set({
          selectedProjectId: projectId,
          activeScreen: 'workspace',
          workspaceMode: defaultMode,
        });
      },

      renameProject: (projectId, newName) => {
        const clean = newName.trim();
        if (!clean) return;
        set((state) => ({
          projects: state.projects.map((p) =>
            p.id === projectId ? { ...p, name: clean, updatedAt: Date.now() } : p
          ),
        }));
      },

      duplicateProject: (projectId) => {
        const source = get().projects.find((p) => p.id === projectId);
        if (!source) return null;
        const now = Date.now();
        const clone: Project = {
          ...source,
          id: createId('proj'),
          name: `${source.name} (Copy)`,
          createdAt: now,
          updatedAt: now,
          lastExportedAt: undefined,
          exportCount: 0,
          files: source.files.map((f) => ({ ...f })),
          conversationHistory: source.conversationHistory.map((m) => ({ ...m })),
          versions: source.versions.map((v) => ({
            ...v,
            files: v.files.map((f) => ({ ...f })),
          })),
        };
        set((state) => ({
          projects: [clone, ...state.projects],
        }));
        return clone;
      },

      deleteProject: (projectId) =>
        set((state) => {
          const remaining = state.projects.filter((p) => p.id !== projectId);
          const wasSelected = state.selectedProjectId === projectId;
          return {
            projects: remaining,
            selectedProjectId: wasSelected ? null : state.selectedProjectId,
            activeScreen: wasSelected ? 'projects' : state.activeScreen,
            activeTab: wasSelected ? 'projects' : state.activeTab,
          };
        }),

      markProjectExported: (projectId) =>
        set((state) => ({
          projects: state.projects.map((p) =>
            p.id === projectId
              ? {
                  ...p,
                  lastExportedAt: Date.now(),
                  exportCount: p.exportCount + 1,
                }
              : p
          ),
        })),

      addChatMessage: (projectId, msg) => {
        const msgId = createId('msg');
        const now = Date.now();
        set((state) => ({
          projects: state.projects.map((p) =>
            p.id === projectId
              ? {
                  ...p,
                  updatedAt: now,
                  conversationHistory: [
                    ...p.conversationHistory,
                    {
                      ...msg,
                      id: msgId,
                      timestamp: now,
                    },
                  ],
                }
              : p
          ),
        }));
        return msgId;
      },

      applyGenerationResult: (projectId, result) =>
        set((state) => ({
          projects: state.projects.map((p) => {
            if (p.id !== projectId) return p;
            const now = Date.now();
            const nextVersionNumber = p.currentVersion + 1;

            // Merge changed files over existing files so untouched assets remain preserved
            const fileMap = new Map<string, ProjectFile>();
            for (const existing of p.files) {
              fileMap.set(existing.path, existing);
            }
            for (const incoming of result.files) {
              fileMap.set(incoming.path, incoming);
            }
            const mergedFiles = Array.from(fileMap.values());

            const newVersionSnapshot = {
              id: createId('ver'),
              versionNumber: nextVersionNumber,
              summary: result.summary || 'Website update',
              createdAt: now,
              files: mergedFiles.map((f) => ({ ...f })),
            };

            const assistantMsg: ChatMessage = {
              id: createId('msg'),
              role: 'assistant',
              content: result.explanation || result.summary,
              timestamp: now,
              status: result.status,
              changedFiles: result.changedFiles,
            };

            return {
              ...p,
              files: mergedFiles,
              currentVersion: nextVersionNumber,
              versions: [newVersionSnapshot, ...p.versions].slice(0, 20),
              conversationHistory: [...p.conversationHistory, assistantMsg],
              updatedAt: now,
            };
          }),
        })),

      recordGenerationFailure: (projectId, status, errorMessage) =>
        set((state) => ({
          projects: state.projects.map((p) => {
            if (p.id !== projectId) return p;
            const now = Date.now();
            const assistantMsg: ChatMessage = {
              id: createId('msg'),
              role: 'assistant',
              content: errorMessage,
              timestamp: now,
              status,
              errorDetail: errorMessage,
            };
            return {
              ...p,
              conversationHistory: [...p.conversationHistory, assistantMsg],
              updatedAt: now,
            };
          }),
        })),

      restoreVersion: (projectId, versionId) =>
        set((state) => ({
          projects: state.projects.map((p) => {
            if (p.id !== projectId) return p;
            const target = p.versions.find((v) => v.id === versionId);
            if (!target) return p;
            const now = Date.now();
            const restoredFiles = target.files.map((f) => ({ ...f, updatedAt: now }));
            const nextVersion = p.currentVersion + 1;
            const snapshot = {
              id: createId('ver'),
              versionNumber: nextVersion,
              summary: `Restored from v${target.versionNumber}`,
              createdAt: now,
              files: restoredFiles.map((f) => ({ ...f })),
            };
            const systemNote: ChatMessage = {
              id: createId('msg'),
              role: 'assistant',
              content: `Restored project files to Version ${target.versionNumber} (${target.summary}).`,
              timestamp: now,
              status: 'modification_completed',
              changedFiles: restoredFiles.map((f) => f.path),
            };
            return {
              ...p,
              files: restoredFiles,
              currentVersion: nextVersion,
              versions: [snapshot, ...p.versions].slice(0, 20),
              conversationHistory: [...p.conversationHistory, systemNote],
              updatedAt: now,
            };
          }),
        })),

      updateSingleFile: (projectId, filePath, content) =>
        set((state) => ({
          projects: state.projects.map((p) => {
            if (p.id !== projectId) return p;
            const now = Date.now();
            return {
              ...p,
              updatedAt: now,
              files: p.files.map((f) =>
                f.path === filePath ? { ...f, content, updatedAt: now } : f
              ),
            };
          }),
        })),

      setGenerationState: (patch) => set((state) => ({ ...state, ...patch })),

      updateSettings: (patch) =>
        set((state) => ({
          settings: { ...state.settings, ...patch },
        })),

      setProviderModel: (provider, modelId) =>
        set((state) => ({
          settings: {
            ...state.settings,
            selectedModels: {
              ...state.settings.selectedModels,
              [provider]: modelId,
            },
          },
        })),

      importWorkspaceBackup: (jsonText) => {
        const parsed = JSON.parse(jsonText) as { projects?: Project[] };
        if (!Array.isArray(parsed.projects)) {
          throw new Error('Invalid NOVIX backup file: missing projects array.');
        }
        const existingIds = new Set(get().projects.map((p) => p.id));
        const incoming = parsed.projects.filter(
          (p) => p && typeof p.id === 'string' && typeof p.name === 'string' && Array.isArray(p.files)
        );
        const merged = [
          ...incoming.map((p) =>
            existingIds.has(p.id) ? { ...p, id: createId('proj'), name: `${p.name} (Imported)` } : p
          ),
          ...get().projects,
        ];
        set({ projects: merged });
        return { importedCount: incoming.length };
      },

      clearAllLocalProjects: () =>
        set({
          projects: [],
          selectedProjectId: null,
          activeScreen: 'projects',
          activeTab: 'projects',
        }),

      setExportModalProjectId: (projectId) => set({ exportModalProjectId: projectId }),

      addToast: (toast) => {
        const id = createId('toast');
        set((state) => ({
          toasts: [...state.toasts, { ...toast, id }].slice(-3),
        }));
        setTimeout(() => {
          get().dismissToast(id);
        }, 4000);
      },

      dismissToast: (id) =>
        set((state) => ({
          toasts: state.toasts.filter((t) => t.id !== id),
        })),
    }),
    {
      name: 'novix_studio_storage_v1',
      partialize: (state) => ({
        projects: state.settings.saveLocalHistory ? state.projects : [],
        settings: state.settings,
      }),
    }
  )
);

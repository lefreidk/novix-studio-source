export type MainTab = 'home' | 'projects' | 'settings';
export type AppScreen = 'home' | 'new-project' | 'workspace' | 'projects' | 'settings';
export type WorkspaceMode = 'preview' | 'code' | 'chat';
export type PreviewViewport = 'mobile' | 'tablet' | 'desktop';

export type ProviderId = 'gemini' | 'openrouter' | 'venice' | 'local';

export type WebsiteCategory =
  | 'E-commerce'
  | 'Product Landing Page'
  | 'Marketing Website'
  | 'Business Website'
  | 'Portfolio'
  | 'SaaS Landing Page';

export type GenerationOutcome =
  | 'idle'
  | 'streaming'
  | 'generation_completed'
  | 'modification_completed'
  | 'generation_failed'
  | 'missing_assets'
  | 'validation_error';

export interface ProjectFile {
  path: string;
  content: string;
  language: 'html' | 'css' | 'javascript' | 'markdown' | 'json' | 'text';
  updatedAt: number;
}

export interface ProjectVersion {
  id: string;
  versionNumber: number;
  summary: string;
  createdAt: number;
  files: ProjectFile[];
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: number;
  status?: GenerationOutcome;
  changedFiles?: string[];
  attachmentName?: string;
  attachmentDataUrl?: string;
  errorDetail?: string;
}

export interface Project {
  id: string;
  name: string;
  description: string;
  websiteType: WebsiteCategory;
  designPreferences: string;
  targetAudience: string;
  language: string;
  colorPreferences: string;
  files: ProjectFile[];
  conversationHistory: ChatMessage[];
  currentVersion: number;
  versions: ProjectVersion[];
  createdAt: number;
  updatedAt: number;
  lastExportedAt?: number;
  exportCount: number;
}

export interface ProviderModelOption {
  id: string;
  label: string;
  tier?: string;
}

export interface NovixSettings {
  activeProvider: ProviderId;
  selectedModels: Record<ProviderId, string>;
  openrouterApiKey: string;
  veniceApiKey: string;
  localBaseUrl: string;
  localApiKey: string;
  glassIntensity: 'subtle' | 'balanced' | 'rich';
  compactWorkspaceHeader: boolean;
  appLanguage: 'English' | 'French' | 'Arabic' | 'Spanish';
  saveLocalHistory: boolean;
  strictSecretSanitizer: boolean;
}

export interface NewProjectDraft {
  name: string;
  websiteType: WebsiteCategory;
  description: string;
  designPreferences: string;
  targetAudience: string;
  language: string;
  colorPreferences: string;
  model: string;
}

export interface ToastItem {
  id: string;
  type: 'success' | 'error' | 'info';
  title: string;
  message?: string;
}

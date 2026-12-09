import React from 'react';
import { ArrowLeft, Code2, Download, Eye, History, MessageSquare } from 'lucide-react';
import type { WorkspaceMode } from '../../types/novix';

interface WorkspaceToolbarProps {
  projectName: string;
  versionNumber: number;
  hasFiles: boolean;
  isGenerating: boolean;
  mode: WorkspaceMode;
  onBack: () => void;
  onSelectMode: (mode: WorkspaceMode) => void;
  onOpenVersions: () => void;
  onOpenExport: () => void;
  compact?: boolean;
}

const MODES: Array<{
  id: WorkspaceMode;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'preview', label: 'Preview', icon: Eye },
  { id: 'code', label: 'Code', icon: Code2 },
  { id: 'chat', label: 'Chat', icon: MessageSquare },
];

export const WorkspaceToolbar: React.FC<WorkspaceToolbarProps> = ({
  projectName,
  versionNumber,
  hasFiles,
  isGenerating,
  mode,
  onBack,
  onSelectMode,
  onOpenVersions,
  onOpenExport,
  compact = false,
}) => {
  return (
    <header className="sticky top-0 z-30 novix-glass-balanced border-x-0 border-t-0 rounded-none pt-safe">
      <div className="max-w-6xl mx-auto px-3 sm:px-6 py-2.5 space-y-2">
        {/* Top Row: Back · Project Name & Save Status · Versions + Export */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={onBack}
              aria-label="Back to projects"
              className="min-w-[40px] min-h-[40px] rounded-xl flex items-center justify-center text-[#9EAD9F] hover:text-[#F7F5EF] hover:bg-[#202B24] transition-colors shrink-0 cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <div className="min-w-0">
              <h1 className="text-sm font-bold text-[#F7F5EF] truncate">{projectName}</h1>
              {!compact && (
                <p className="text-[11px] text-[#9EAD9F] truncate tabular-nums">
                  {isGenerating
                    ? 'Generating changes...'
                    : versionNumber > 0
                      ? `Saved locally · Version ${versionNumber}`
                      : 'Draft · Ready to generate'}
                </p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={onOpenVersions}
              disabled={versionNumber === 0}
              aria-label="Version history"
              title="Version history"
              className="min-w-[40px] min-h-[40px] px-2.5 rounded-xl bg-[#18221C]/80 hover:bg-[#202B24] border border-[#A8B9A5]/15 text-xs font-medium text-[#9EAD9F] hover:text-[#F7F5EF] inline-flex items-center gap-1.5 disabled:opacity-40 disabled:pointer-events-none transition-colors cursor-pointer"
            >
              <History className="w-3.5 h-3.5" />
              <span className="hidden sm:inline tabular-nums">v{versionNumber}</span>
            </button>

            <button
              type="button"
              onClick={onOpenExport}
              disabled={!hasFiles}
              className="min-h-[40px] px-3.5 rounded-xl bg-[#00D99A] hover:bg-[#70F0C2] text-[#0B100E] text-xs font-semibold inline-flex items-center gap-1.5 disabled:opacity-40 disabled:pointer-events-none transition-colors cursor-pointer whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export</span>
            </button>
          </div>
        </div>

        {/* Mode Switcher Row: Preview · Code · Chat */}
        <div
          role="tablist"
          aria-label="Workspace mode"
          className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-[#0B100E]/75 border border-[#A8B9A5]/15"
        >
          {MODES.map((m) => {
            const Icon = m.icon;
            const active = mode === m.id;
            return (
              <button
                key={m.id}
                role="tab"
                type="button"
                aria-selected={active}
                onClick={() => onSelectMode(m.id)}
                className={`min-h-[38px] rounded-lg inline-flex items-center justify-center gap-1.5 text-xs font-semibold transition-all cursor-pointer whitespace-nowrap ${
                  active
                    ? 'bg-[#183D32] text-[#70F0C2] border border-[#00D99A]/30 shadow-sm'
                    : 'text-[#9EAD9F] hover:text-[#F7F5EF] border border-transparent'
                }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" />
                <span>{m.label}</span>
              </button>
            );
          })}
        </div>
      </div>
    </header>
  );
};

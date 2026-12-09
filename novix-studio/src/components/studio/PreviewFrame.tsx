import React, { useMemo, useState } from 'react';
import { Maximize2, Monitor, RotateCw, Smartphone, Tablet, X } from 'lucide-react';
import type { PreviewViewport, ProjectFile } from '../../types/novix';
import { buildPreviewDocument } from '../../lib/previewBuilder';
import { GlassButton } from '../ds/GlassButton';

interface PreviewFrameProps {
  projectName: string;
  files: ProjectFile[];
  viewport: PreviewViewport;
  onChangeViewport: (vp: PreviewViewport) => void;
  onSwitchToChat: () => void;
}

export const PreviewFrame: React.FC<PreviewFrameProps> = ({
  projectName,
  files,
  viewport,
  onChangeViewport,
  onSwitchToChat,
}) => {
  const [refreshSeed, setRefreshSeed] = useState(0);
  const [fullscreenOpen, setFullscreenOpen] = useState(false);

  const hasIndex = files.some((f) => f.path === 'index.html');
  const srcDoc = useMemo(() => buildPreviewDocument(files), [files]);

  if (!hasIndex) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center p-6 text-center min-h-[380px]">
        <div className="novix-glass-balanced rounded-2xl p-6 max-w-sm w-full space-y-3">
          <h3 className="text-base font-bold text-[#F7F5EF]">Preview is empty</h3>
          <p className="text-xs text-[#9EAD9F] leading-relaxed">
            Describe your landing page in AI Chat to generate HTML, CSS, and interactive JavaScript.
          </p>
          <GlassButton variant="primary" size="md" fullWidth onClick={onSwitchToChat}>
            Open AI Chat Builder
          </GlassButton>
        </div>
      </div>
    );
  }

  const viewportOptions: Array<{
    id: PreviewViewport;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }> = [
    { id: 'mobile', label: 'Mobile', icon: Smartphone },
    { id: 'tablet', label: 'Tablet', icon: Tablet },
    { id: 'desktop', label: 'Desktop', icon: Monitor },
  ];

  const frameWidthClass =
    viewport === 'mobile'
      ? 'w-full max-w-[390px]'
      : viewport === 'tablet'
        ? 'w-full max-w-[768px]'
        : 'w-full';

  return (
    <div className="flex-1 flex flex-col min-h-0">
      {/* Preview Controls Strip */}
      <div className="px-3 sm:px-6 py-2.5 border-b border-[#A8B9A5]/12 bg-[#111914] flex items-center justify-between gap-2">
        <div className="flex items-center gap-1 p-1 rounded-xl bg-[#0B100E] border border-[#A8B9A5]/15">
          {viewportOptions.map((opt) => {
            const Icon = opt.icon;
            const active = viewport === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => onChangeViewport(opt.id)}
                className={`min-h-[34px] px-2.5 rounded-lg inline-flex items-center gap-1.5 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? 'bg-[#202B24] text-[#00D99A]'
                    : 'text-[#9EAD9F] hover:text-[#F7F5EF]'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span className="hidden xs:inline">{opt.label}</span>
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setRefreshSeed((n) => n + 1)}
            aria-label="Refresh preview"
            title="Refresh preview"
            className="min-w-[38px] min-h-[38px] px-2.5 rounded-xl bg-[#18221C] hover:bg-[#202B24] border border-[#A8B9A5]/15 text-xs font-medium text-[#9EAD9F] hover:text-[#F7F5EF] inline-flex items-center gap-1.5 cursor-pointer"
          >
            <RotateCw className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Refresh</span>
          </button>

          <button
            type="button"
            onClick={() => setFullscreenOpen(true)}
            aria-label="Open preview separately"
            title="Open preview separately"
            className="min-w-[38px] min-h-[38px] px-2.5 rounded-xl bg-[#18221C] hover:bg-[#202B24] border border-[#A8B9A5]/15 text-xs font-medium text-[#9EAD9F] hover:text-[#F7F5EF] inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Maximize2 className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Expand</span>
          </button>
        </div>
      </div>

      {/* Sandboxed Website Canvas */}
      <div className="flex-1 overflow-auto p-3 sm:p-6 bg-[#0B100E] flex justify-center">
        <div
          className={`${frameWidthClass} h-full min-h-[540px] rounded-2xl overflow-hidden border border-[#A8B9A5]/20 bg-white shadow-2xl transition-all duration-200`}
        >
          <iframe
            key={`${refreshSeed}-${viewport}`}
            title={`${projectName} live preview`}
            srcDoc={srcDoc}
            sandbox="allow-scripts allow-forms allow-modals"
            className="w-full h-full min-h-[540px] border-0 bg-white"
          />
        </div>
      </div>

      {/* Fullscreen Standalone Preview Modal */}
      {fullscreenOpen && (
        <div className="fixed inset-0 z-50 bg-[#0B100E] flex flex-col pt-safe">
          <div className="px-4 py-2.5 border-b border-[#A8B9A5]/15 bg-[#111914] flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="text-xs font-bold text-[#F7F5EF] truncate">{projectName}</p>
              <p className="text-[11px] text-[#9EAD9F]">Isolated Standalone Preview</p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setRefreshSeed((n) => n + 1)}
                className="min-h-[38px] px-3 rounded-xl bg-[#18221C] text-xs font-medium text-[#F7F5EF] inline-flex items-center gap-1.5 cursor-pointer"
              >
                <RotateCw className="w-3.5 h-3.5" />
                <span>Reload</span>
              </button>
              <button
                type="button"
                onClick={() => setFullscreenOpen(false)}
                aria-label="Close standalone preview"
                className="min-w-[38px] min-h-[38px] rounded-xl bg-[#202B24] text-[#F7F5EF] inline-flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
          <iframe
            key={`fs-${refreshSeed}`}
            title={`${projectName} standalone preview`}
            srcDoc={srcDoc}
            sandbox="allow-scripts allow-forms allow-modals"
            className="flex-1 w-full border-0 bg-white"
          />
        </div>
      )}
    </div>
  );
};

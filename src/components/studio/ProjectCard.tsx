import React, { useMemo } from 'react';
import { Copy, Download, ExternalLink, Pencil, Trash2 } from 'lucide-react';
import type { Project } from '../../types/novix';
import { buildPreviewDocument } from '../../lib/previewBuilder';
import { GlassCard } from '../ds/GlassCard';

interface ProjectCardProps {
  project: Project;
  onOpen: (projectId: string) => void;
  onRename: (project: Project) => void;
  onDuplicate: (projectId: string) => void;
  onDelete: (project: Project) => void;
  onExport: (projectId: string) => void;
  compact?: boolean;
}

function formatShortDate(timestamp: number): string {
  return new Date(timestamp).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
  });
}

export const ProjectCard: React.FC<ProjectCardProps> = ({
  project,
  onOpen,
  onRename,
  onDuplicate,
  onDelete,
  onExport,
  compact = false,
}) => {
  const hasFiles = project.files.length > 0;
  const previewSrcDoc = useMemo(
    () => (hasFiles ? buildPreviewDocument(project.files) : ''),
    [hasFiles, project.files]
  );

  return (
    <GlassCard padding="none" className="overflow-hidden flex flex-col">
      {/* Interactive Thumbnail Preview */}
      <button
        type="button"
        onClick={() => onOpen(project.id)}
        className={`relative w-full ${
          compact ? 'h-32' : 'h-40'
        } bg-[#0B100E] border-b border-[#A8B9A5]/12 overflow-hidden text-left group cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00D99A]`}
      >
        {hasFiles ? (
          <div className="w-full h-full overflow-hidden pointer-events-none select-none">
            <iframe
              title={`${project.name} thumbnail`}
              srcDoc={previewSrcDoc}
              sandbox="allow-scripts"
              tabIndex={-1}
              className="w-[1000px] h-[640px] origin-top-left scale-[0.34] sm:scale-[0.38] border-0 bg-[#0B100E]"
            />
          </div>
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center p-4 text-center bg-gradient-to-br from-[#111914] to-[#0B100E]">
            <p className="text-xs font-semibold text-[#A8B9A5]">Draft Project</p>
            <p className="text-[11px] text-[#9EAD9F]/70 mt-1 max-w-[200px] line-clamp-2">
              {project.description}
            </p>
          </div>
        )}

        <div className="absolute inset-0 bg-gradient-to-t from-[#0B100E]/85 via-transparent to-transparent opacity-80 group-hover:opacity-60 transition-opacity" />
        <div className="absolute bottom-2.5 right-2.5 inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#111914]/90 border border-[#A8B9A5]/20 text-[11px] font-medium text-[#F7F5EF]">
          <span>Open</span>
          <ExternalLink className="w-3 h-3 text-[#00D99A]" />
        </div>
      </button>

      {/* Card Body & Unboxed Metadata */}
      <div className="p-4 flex-1 flex flex-col justify-between gap-3">
        <div>
          <button
            type="button"
            onClick={() => onOpen(project.id)}
            className="text-left w-full group cursor-pointer"
          >
            <h3 className="text-sm sm:text-base font-bold text-[#F7F5EF] group-hover:text-[#00D99A] transition-colors truncate">
              {project.name}
            </h3>
          </button>

          <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#9EAD9F]">
            <span>{project.websiteType}</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">v{project.currentVersion}</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">Updated {formatShortDate(project.updatedAt)}</span>
            {project.lastExportedAt && (
              <>
                <span aria-hidden="true">·</span>
                <span className="text-[#70F0C2]">Exported</span>
              </>
            )}
          </div>

          {!compact && (
            <p className="mt-2 text-xs text-[#9EAD9F]/85 line-clamp-2 leading-relaxed">
              {project.description}
            </p>
          )}
        </div>

        {/* Action Strip */}
        {!compact && (
          <div className="pt-2.5 border-t border-[#A8B9A5]/12 flex items-center justify-between gap-1">
            <div className="flex items-center gap-0.5">
              <button
                type="button"
                onClick={() => onRename(project)}
                aria-label={`Rename ${project.name}`}
                title="Rename"
                className="min-w-[40px] min-h-[40px] rounded-xl flex items-center justify-center text-[#9EAD9F] hover:text-[#F7F5EF] hover:bg-[#202B24] transition-colors cursor-pointer"
              >
                <Pencil className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => onDuplicate(project.id)}
                aria-label={`Duplicate ${project.name}`}
                title="Duplicate"
                className="min-w-[40px] min-h-[40px] rounded-xl flex items-center justify-center text-[#9EAD9F] hover:text-[#F7F5EF] hover:bg-[#202B24] transition-colors cursor-pointer"
              >
                <Copy className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => onDelete(project)}
                aria-label={`Delete ${project.name}`}
                title="Delete"
                className="min-w-[40px] min-h-[40px] rounded-xl flex items-center justify-center text-[#9EAD9F] hover:text-[#FCA5A5] hover:bg-[#2A1515]/60 transition-colors cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>

            <button
              type="button"
              disabled={!hasFiles}
              onClick={() => onExport(project.id)}
              className="min-h-[40px] px-3 rounded-xl inline-flex items-center gap-1.5 text-xs font-semibold bg-[#183D32]/70 hover:bg-[#183D32] text-[#70F0C2] border border-[#00D99A]/25 disabled:opacity-40 disabled:pointer-events-none transition-colors cursor-pointer whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export</span>
            </button>
          </div>
        )}
      </div>
    </GlassCard>
  );
};

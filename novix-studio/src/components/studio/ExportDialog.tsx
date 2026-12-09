import React, { useMemo, useState } from 'react';
import { AlertTriangle, CheckCircle2, Download, FileArchive, FileCode2, ShieldCheck } from 'lucide-react';
import type { Project } from '../../types/novix';
import { validateProjectFiles } from '../../lib/previewBuilder';
import { exportProjectAsZip, exportSingleProjectFile } from '../../lib/zipExporter';
import { useNovixStore } from '../../store/useNovixStore';
import { GlassModal } from '../ds/GlassModal';
import { GlassButton } from '../ds/GlassButton';

interface ExportDialogProps {
  project: Project | null;
  open: boolean;
  onClose: () => void;
}

export const ExportDialog: React.FC<ExportDialogProps> = ({ project, open, onClose }) => {
  const settings = useNovixStore((s) => s.settings);
  const markProjectExported = useNovixStore((s) => s.markProjectExported);
  const addToast = useNovixStore((s) => s.addToast);

  const [exporting, setExporting] = useState(false);
  const [progress, setProgress] = useState(0);

  const knownSecrets = useMemo(
    () => [settings.openrouterApiKey, settings.veniceApiKey, settings.localApiKey],
    [settings.openrouterApiKey, settings.veniceApiKey, settings.localApiKey]
  );

  const validation = useMemo(
    () => (project ? validateProjectFiles(project.files, knownSecrets) : null),
    [project, knownSecrets]
  );

  if (!project || !validation) return null;

  const handleExportZip = async () => {
    setExporting(true);
    setProgress(10);
    try {
      const result = await exportProjectAsZip(project, {
        strictSecretSanitizer: settings.strictSecretSanitizer,
        knownSecrets,
        onProgress: setProgress,
      });
      markProjectExported(project.id);
      addToast({
        type: 'success',
        title: result.nativeShared ? 'Ready to save or share' : 'ZIP archive downloaded',
        message: `${result.fileName} · Standalone website package`,
      });
      onClose();
    } catch (err) {
      addToast({
        type: 'error',
        title: 'Export failed',
        message: err instanceof Error ? err.message : 'Unable to generate ZIP archive.',
      });
    } finally {
      setExporting(false);
      setProgress(0);
    }
  };

  const handleDownloadSingle = async (filePath: string) => {
    const file = project.files.find((f) => f.path === filePath);
    if (!file) return;
    try {
      await exportSingleProjectFile(
        file,
        project.name,
        settings.strictSecretSanitizer,
        knownSecrets
      );
      addToast({ type: 'success', title: `Exported ${file.path}` });
    } catch (err) {
      addToast({
        type: 'error',
        title: 'File export failed',
        message: err instanceof Error ? err.message : 'Could not save file.',
      });
    }
  };

  return (
    <GlassModal
      open={open}
      onClose={onClose}
      title="Export Standalone Website"
      subtitle={`${project.name} · v${project.currentVersion} · ${validation.totalFiles} files (${(
        validation.totalBytes / 1024
      ).toFixed(1)} KB)`}
    >
      <div className="space-y-4">
        {/* Pre-Export Validation Summary */}
        <div className="rounded-xl bg-[#111914] border border-[#A8B9A5]/15 p-3.5 space-y-2.5">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#F7F5EF]">
            {validation.valid ? (
              <CheckCircle2 className="w-4 h-4 text-[#00D99A] shrink-0" />
            ) : (
              <AlertTriangle className="w-4 h-4 text-[#FCD34D] shrink-0" />
            )}
            <span>
              {validation.valid
                ? 'All referenced files verified & ready for export'
                : 'Pre-export validation notice'}
            </span>
          </div>

          {validation.missingAssets.length > 0 && (
            <p className="text-xs text-[#FCD34D] leading-relaxed">
              Missing local paths referenced in HTML: {validation.missingAssets.join(', ')}
            </p>
          )}

          <div className="flex items-center gap-2 text-xs text-[#9EAD9F]">
            <ShieldCheck className="w-4 h-4 text-[#70F0C2] shrink-0" />
            <span>
              Zero API keys or NOVIX credentials included in exported files.
            </span>
          </div>
        </div>

        {/* ZIP Archive Primary Export */}
        <div className="space-y-2">
          {exporting && (
            <div className="space-y-1">
              <div className="h-1.5 w-full rounded-full bg-[#18221C] overflow-hidden">
                <div
                  className="h-full bg-[#00D99A] transition-all duration-200"
                  style={{ width: `${progress}%` }}
                />
              </div>
              <p className="text-[11px] text-[#9EAD9F] text-right tabular-nums">{progress}%</p>
            </div>
          )}

          <GlassButton
            variant="primary"
            size="lg"
            fullWidth
            disabled={!validation.hasIndexHtml || exporting}
            onClick={handleExportZip}
          >
            <FileArchive className="w-4 h-4" />
            <span>{exporting ? 'Packaging ZIP Archive...' : 'Export Complete ZIP Archive'}</span>
          </GlassButton>
        </div>

        {/* Individual Source Files */}
        <div className="pt-2 border-t border-[#A8B9A5]/15 space-y-2">
          <p className="text-xs font-semibold text-[#A8B9A5]">Individual Source Files</p>
          <div className="space-y-1.5">
            {project.files.map((file) => (
              <div
                key={file.path}
                className="px-3 py-2 rounded-xl bg-[#111914]/90 border border-[#A8B9A5]/12 flex items-center justify-between gap-2"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <FileCode2 className="w-3.5 h-3.5 text-[#70F0C2] shrink-0" />
                  <span className="text-xs font-mono-code text-[#F7F5EF] truncate">
                    project/{file.path}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => handleDownloadSingle(file.path)}
                  className="min-h-[34px] px-2.5 rounded-lg bg-[#18221C] hover:bg-[#202B24] text-xs font-medium text-[#9EAD9F] hover:text-[#F7F5EF] inline-flex items-center gap-1 cursor-pointer shrink-0"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Save</span>
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>
    </GlassModal>
  );
};

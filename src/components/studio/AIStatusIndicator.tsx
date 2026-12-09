import React from 'react';
import { AlertTriangle, CheckCircle2, FileWarning, Loader2, XCircle } from 'lucide-react';
import type { GenerationOutcome } from '../../types/novix';

interface AIStatusIndicatorProps {
  status: GenerationOutcome;
  phase?: string;
  streamingChars?: number;
}

export const AIStatusIndicator: React.FC<AIStatusIndicatorProps> = ({
  status,
  phase,
  streamingChars = 0,
}) => {
  if (status === 'idle') return null;

  if (status === 'streaming') {
    return (
      <div className="novix-glass-balanced rounded-xl px-3.5 py-2.5 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <Loader2 className="w-4 h-4 text-[#00D99A] animate-spin shrink-0" />
          <span className="text-xs font-medium text-[#F7F5EF] truncate">
            {phase || 'Building website source...'}
          </span>
        </div>
        {streamingChars > 0 && (
          <span className="text-[11px] font-mono-code text-[#70F0C2] tabular-nums shrink-0">
            {streamingChars} chars
          </span>
        )}
      </div>
    );
  }

  const configMap: Record<
    Exclude<GenerationOutcome, 'idle' | 'streaming'>,
    {
      label: string;
      icon: React.ComponentType<{ className?: string }>;
      tone: string;
    }
  > = {
    generation_completed: {
      label: 'Generation completed',
      icon: CheckCircle2,
      tone: 'text-[#00D99A]',
    },
    modification_completed: {
      label: 'Modification completed',
      icon: CheckCircle2,
      tone: 'text-[#70F0C2]',
    },
    generation_failed: {
      label: 'Generation failed',
      icon: XCircle,
      tone: 'text-[#FCA5A5]',
    },
    missing_assets: {
      label: 'Missing referenced assets',
      icon: FileWarning,
      tone: 'text-[#FCD34D]',
    },
    validation_error: {
      label: 'Validation error',
      icon: AlertTriangle,
      tone: 'text-[#FCA5A5]',
    },
  };

  const cfg = configMap[status];
  const Icon = cfg.icon;

  return (
    <div className={`inline-flex items-center gap-1.5 text-xs font-medium ${cfg.tone}`}>
      <Icon className="w-3.5 h-3.5 shrink-0" />
      <span>{cfg.label}</span>
    </div>
  );
};

import React, { useRef } from 'react';
import { ArrowUp, ImagePlus, SlidersHorizontal, Square, X } from 'lucide-react';
import { GlassButton } from '../ds/GlassButton';

interface PromptComposerProps {
  value: string;
  onChange: (value: string) => void;
  onSubmit: () => void;
  onStop?: () => void;
  onConfigureDetails?: () => void;
  placeholder?: string;
  submitLabel?: string;
  isGenerating?: boolean;
  providerLabel?: string;
  attachmentDataUrl?: string;
  attachmentName?: string;
  onAttachImage?: (name: string, dataUrl: string) => void;
  onRemoveAttachment?: () => void;
}

export const PromptComposer: React.FC<PromptComposerProps> = ({
  value,
  onChange,
  onSubmit,
  onStop,
  onConfigureDetails,
  placeholder = 'Describe the landing page you want to create...',
  submitLabel = 'Generate',
  isGenerating = false,
  providerLabel,
  attachmentDataUrl,
  attachmentName,
  onAttachImage,
  onRemoveAttachment,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !onAttachImage) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onAttachImage(file.name, reader.result);
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
      e.preventDefault();
      if (!isGenerating && value.trim()) {
        onSubmit();
      }
    }
  };

  return (
    <div className="novix-glass-rich rounded-2xl p-3.5 sm:p-4 transition-all focus-within:border-[#00D99A]/45">
      {attachmentDataUrl && (
        <div className="mb-3 flex items-center gap-3 p-2 rounded-xl bg-[#0B100E]/65 border border-[#A8B9A5]/15">
          <img
            src={attachmentDataUrl}
            alt={attachmentName || 'Reference attachment'}
            className="w-11 h-11 rounded-lg object-cover shrink-0 border border-[#A8B9A5]/20"
          />
          <div className="min-w-0 flex-1">
            <p className="text-xs font-medium text-[#F7F5EF] truncate">
              {attachmentName || 'Reference visual'}
            </p>
            <p className="text-[11px] text-[#9EAD9F]">Attached as visual reference</p>
          </div>
          {onRemoveAttachment && (
            <button
              type="button"
              onClick={onRemoveAttachment}
              aria-label="Remove attachment"
              className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-lg text-[#9EAD9F] hover:text-[#F7F5EF] hover:bg-[#202B24] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      )}

      <textarea
        rows={3}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={handleKeyDown}
        placeholder={placeholder}
        aria-label={placeholder}
        className="w-full bg-transparent text-sm sm:text-[15px] text-[#F7F5EF] placeholder:text-[#9EAD9F]/60 leading-relaxed focus:outline-none resize-none"
      />

      <div className="mt-2.5 pt-2.5 border-t border-[#A8B9A5]/12 flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 min-w-0">
          {onAttachImage && (
            <>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleFileChange}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                aria-label="Attach reference image"
                className="min-w-[40px] min-h-[40px] px-2.5 rounded-xl text-[#9EAD9F] hover:text-[#F7F5EF] hover:bg-[#202B24]/70 inline-flex items-center justify-center gap-1.5 text-xs font-medium transition-colors cursor-pointer"
              >
                <ImagePlus className="w-4 h-4" />
                <span className="hidden sm:inline">Reference</span>
              </button>
            </>
          )}

          {onConfigureDetails && (
            <button
              type="button"
              onClick={onConfigureDetails}
              className="min-h-[40px] px-2.5 rounded-xl text-[#9EAD9F] hover:text-[#F7F5EF] hover:bg-[#202B24]/70 inline-flex items-center gap-1.5 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap"
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <span>Options</span>
            </button>
          )}

          {providerLabel && (
            <span className="text-[11px] text-[#9EAD9F] truncate pl-1 hidden xs:inline">
              {providerLabel}
            </span>
          )}
        </div>

        <div className="shrink-0 flex items-center gap-2">
          {isGenerating && onStop ? (
            <GlassButton variant="danger" size="sm" onClick={onStop}>
              <Square className="w-3.5 h-3.5 fill-current" />
              <span>Stop</span>
            </GlassButton>
          ) : (
            <GlassButton
              variant="primary"
              size="sm"
              disabled={!value.trim()}
              onClick={onSubmit}
            >
              <span>{submitLabel}</span>
              <ArrowUp className="w-3.5 h-3.5" />
            </GlassButton>
          )}
        </div>
      </div>
    </div>
  );
};

import React from 'react';

interface GlassInputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  hint?: string;
  error?: string;
}

export const GlassInput: React.FC<GlassInputProps> = ({
  label,
  hint,
  error,
  id,
  className = '',
  ...rest
}) => {
  const inputId = id || (label ? `input-${label.toLowerCase().replace(/\s+/g, '-')}` : undefined);

  return (
    <div className="space-y-1.5 w-full">
      {label && (
        <label htmlFor={inputId} className="block text-xs font-semibold text-[#A8B9A5] tracking-wide">
          {label}
        </label>
      )}
      <input
        id={inputId}
        className={`w-full min-h-[44px] px-3.5 py-2.5 rounded-xl bg-[#111914]/90 border ${
          error ? 'border-[#EF4444]/60' : 'border-[#A8B9A5]/20 focus:border-[#00D99A]/60'
        } text-sm text-[#F7F5EF] placeholder:text-[#9EAD9F]/55 focus:outline-none focus:ring-2 focus:ring-[#00D99A]/25 transition-colors ${className}`}
        {...rest}
      />
      {error ? (
        <p className="text-xs text-[#FCA5A5]">{error}</p>
      ) : hint ? (
        <p className="text-xs text-[#9EAD9F]">{hint}</p>
      ) : null}
    </div>
  );
};

interface GlassTextAreaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  hint?: string;
}

export const GlassTextArea: React.FC<GlassTextAreaProps> = ({
  label,
  hint,
  id,
  className = '',
  ...rest
}) => {
  const areaId = id || (label ? `textarea-${label.toLowerCase().replace(/\s+/g, '-')}` : undefined);

  return (
    <div className="space-y-1.5 w-full">
      {label && (
        <label htmlFor={areaId} className="block text-xs font-semibold text-[#A8B9A5] tracking-wide">
          {label}
        </label>
      )}
      <textarea
        id={areaId}
        className={`w-full px-3.5 py-3 rounded-xl bg-[#111914]/90 border border-[#A8B9A5]/20 focus:border-[#00D99A]/60 text-sm text-[#F7F5EF] placeholder:text-[#9EAD9F]/55 focus:outline-none focus:ring-2 focus:ring-[#00D99A]/25 transition-colors resize-none ${className}`}
        {...rest}
      />
      {hint && <p className="text-xs text-[#9EAD9F]">{hint}</p>}
    </div>
  );
};

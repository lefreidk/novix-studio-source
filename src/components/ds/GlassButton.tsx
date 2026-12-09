import React from 'react';

interface GlassButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger';
  size?: 'sm' | 'md' | 'lg';
  fullWidth?: boolean;
  loading?: boolean;
}

export const GlassButton: React.FC<GlassButtonProps> = ({
  variant = 'secondary',
  size = 'md',
  fullWidth = false,
  loading = false,
  disabled,
  className = '',
  children,
  type = 'button',
  ...rest
}) => {
  const sizeClass =
    size === 'sm'
      ? 'min-h-[40px] px-3.5 text-xs gap-1.5'
      : size === 'lg'
        ? 'min-h-[48px] px-6 text-sm gap-2'
        : 'min-h-[44px] px-4 text-sm gap-2';

  const variantClass =
    variant === 'primary'
      ? 'bg-[#00D99A] hover:bg-[#70F0C2] text-[#0B100E] font-semibold shadow-[0_8px_24px_rgba(0,217,154,0.22)] border border-[#70F0C2]/40'
      : variant === 'danger'
        ? 'bg-[#2A1515]/80 hover:bg-[#3A1B1B] text-[#FCA5A5] border border-[#EF4444]/35 font-medium'
        : variant === 'ghost'
          ? 'bg-transparent hover:bg-[#18221C]/75 text-[#9EAD9F] hover:text-[#F7F5EF] border border-transparent font-medium'
          : 'bg-[#18221C]/85 hover:bg-[#202B24] text-[#F7F5EF] border border-[#A8B9A5]/20 hover:border-[#00D99A]/35 font-medium backdrop-blur-md';

  return (
    <button
      type={type}
      disabled={disabled || loading}
      className={`inline-flex items-center justify-center rounded-xl whitespace-nowrap shrink-0 transition-all duration-150 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00D99A]/70 disabled:opacity-50 disabled:pointer-events-none cursor-pointer ${sizeClass} ${variantClass} ${
        fullWidth ? 'w-full' : ''
      } ${className}`}
      {...rest}
    >
      {children}
    </button>
  );
};

import React from 'react';
import { useNovixStore } from '../../store/useNovixStore';

interface GlassCardProps extends React.HTMLAttributes<HTMLDivElement> {
  tier?: 'subtle' | 'balanced' | 'rich';
  interactive?: boolean;
  padding?: 'none' | 'sm' | 'md' | 'lg';
}

export const GlassCard: React.FC<GlassCardProps> = ({
  tier,
  interactive = false,
  padding = 'md',
  className = '',
  children,
  ...rest
}) => {
  const userIntensity = useNovixStore((s) => s.settings.glassIntensity);
  const resolvedTier = tier ?? userIntensity;

  const glassClass =
    resolvedTier === 'rich'
      ? 'novix-glass-rich'
      : resolvedTier === 'subtle'
        ? 'novix-glass-subtle'
        : 'novix-glass-balanced';

  const padClass =
    padding === 'none'
      ? ''
      : padding === 'sm'
        ? 'p-3.5'
        : padding === 'lg'
          ? 'p-6'
          : 'p-4 sm:p-5';

  const interactiveClass = interactive
    ? 'transition-all duration-200 hover:border-[#00D99A]/35 hover:shadow-[0_14px_36px_rgba(0,0,0,0.48),0_0_24px_rgba(0,217,154,0.08)] active:scale-[0.99] cursor-pointer'
    : '';

  return (
    <div
      className={`rounded-2xl ${glassClass} ${padClass} ${interactiveClass} ${className}`}
      {...rest}
    >
      {children}
    </div>
  );
};

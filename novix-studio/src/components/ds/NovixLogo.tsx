import React from 'react';

interface NovixLogoProps {
  size?: 'sm' | 'md' | 'lg';
  showWordmark?: boolean;
  showTagline?: boolean;
}

export const NovixLogo: React.FC<NovixLogoProps> = ({
  size = 'md',
  showWordmark = true,
  showTagline = false,
}) => {
  const iconDims =
    size === 'sm' ? 'w-8 h-8 rounded-lg' : size === 'lg' ? 'w-14 h-14 rounded-2xl' : 'w-10 h-10 rounded-xl';

  return (
    <div className="inline-flex items-center gap-3 select-none">
      <div
        className={`${iconDims} overflow-hidden shrink-0 border border-[#70F0C2]/25 bg-[#111914] shadow-[0_0_20px_rgba(0,217,154,0.16)]`}
      >
        <img
          src="/assets/aistudio/file_00000000471481f48edc0fb58d13f46d_976c1121.png"
          alt="NOVIX Studio geometric ribbon N mark"
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover"
        />
      </div>
      {showWordmark && (
        <div className="flex flex-col leading-none">
          <span
            className={`font-bold tracking-tight text-[#F7F5EF] whitespace-nowrap ${
              size === 'lg' ? 'text-2xl' : size === 'sm' ? 'text-base' : 'text-lg'
            }`}
          >
            NOVI<span className="text-[#00D99A]">X</span>
          </span>
          {showTagline && (
            <span className="text-[11px] font-medium text-[#9EAD9F] mt-1 whitespace-nowrap">
              Ideas become experiences.
            </span>
          )}
        </div>
      )}
    </div>
  );
};

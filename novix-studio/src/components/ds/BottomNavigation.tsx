import React from 'react';
import { motion } from 'motion/react';
import { FolderKanban, Home, Settings } from 'lucide-react';
import type { MainTab } from '../../types/novix';

interface BottomNavigationProps {
  activeTab: MainTab;
  onSelectTab: (tab: MainTab) => void;
  projectCount: number;
}

const NAV_ITEMS: Array<{
  id: MainTab;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'home', label: 'Home', icon: Home },
  { id: 'projects', label: 'Projects', icon: FolderKanban },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export const BottomNavigation: React.FC<BottomNavigationProps> = ({
  activeTab,
  onSelectTab,
  projectCount,
}) => {
  return (
    <nav
      aria-label="Primary navigation"
      className="fixed bottom-0 left-0 right-0 z-40 px-3 pb-safe pt-1.5 pointer-events-none"
    >
      <div className="max-w-md mx-auto pointer-events-auto novix-glass-rich rounded-2xl px-2 py-1.5 grid grid-cols-3 gap-1">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectTab(item.id)}
              aria-current={isActive ? 'page' : undefined}
              className={`relative min-h-[48px] rounded-xl flex flex-col items-center justify-center gap-0.5 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00D99A] ${
                isActive ? 'text-[#00D99A]' : 'text-[#9EAD9F] hover:text-[#F7F5EF]'
              }`}
            >
              {isActive && (
                <motion.span
                  layoutId="novix-bottom-nav-indicator"
                  transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                  className="absolute inset-0 rounded-xl bg-[#183D32]/65 border border-[#00D99A]/30"
                />
              )}
              <span className="relative z-10 flex items-center gap-1">
                <Icon className="w-[18px] h-[18px]" />
                {item.id === 'projects' && projectCount > 0 && (
                  <span className="text-[10px] font-semibold tabular-nums opacity-85">
                    {projectCount}
                  </span>
                )}
              </span>
              <span className="relative z-10 text-[11px] font-medium tracking-tight whitespace-nowrap">
                {item.label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
};

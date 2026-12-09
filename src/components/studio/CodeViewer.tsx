import React, { useMemo, useState } from 'react';
import { Check, Copy, Download, FileCode2, FolderOpen, Search, X } from 'lucide-react';
import type { ProjectFile } from '../../types/novix';
import { exportSingleProjectFile } from '../../lib/zipExporter';
import { useNovixStore } from '../../store/useNovixStore';

interface CodeViewerProps {
  projectName: string;
  files: ProjectFile[];
  onSwitchToChat: () => void;
}

function renderHighlightedLine(line: string, language: ProjectFile['language'], query: string): React.ReactNode {
  if (query.trim()) {
    const idx = line.toLowerCase().indexOf(query.toLowerCase());
    if (idx !== -1) {
      const before = line.slice(0, idx);
      const match = line.slice(idx, idx + query.length);
      const after = line.slice(idx + query.length);
      return (
        <>
          <span className="text-[#F7F5EF]/90">{before}</span>
          <mark className="bg-[#00D99A]/35 text-[#70F0C2] rounded px-0.5">{match}</mark>
          <span className="text-[#F7F5EF]/90">{after}</span>
        </>
      );
    }
  }

  const trimmed = line.trim();
  if (
    trimmed.startsWith('<!--') ||
    trimmed.startsWith('/*') ||
    trimmed.startsWith('//') ||
    trimmed.startsWith('# ')
  ) {
    return <span className="text-[#9EAD9F]/70 italic">{line}</span>;
  }

  if (language === 'html') {
    const parts = line.split(/(<\/?[a-zA-Z0-9-]+|\/?>)/g);
    return parts.map((part, i) => {
      if (part.startsWith('<')) {
        return (
          <span key={i} className="text-[#00D99A]">
            {part}
          </span>
        );
      }
      if (part === '>' || part === '/>') {
        return (
          <span key={i} className="text-[#00D99A]">
            {part}
          </span>
        );
      }
      return (
        <span key={i} className="text-[#F7F5EF]/90">
          {part}
        </span>
      );
    });
  }

  if (language === 'css') {
    const colonIdx = line.indexOf(':');
    if (colonIdx > 0 && !trimmed.endsWith('{')) {
      return (
        <>
          <span className="text-[#70F0C2]">{line.slice(0, colonIdx)}</span>
          <span className="text-[#9EAD9F]">:</span>
          <span className="text-[#F7F5EF]/90">{line.slice(colonIdx + 1)}</span>
        </>
      );
    }
    if (trimmed.endsWith('{')) {
      return <span className="text-[#00D99A]">{line}</span>;
    }
  }

  if (language === 'javascript') {
    const tokens = line.split(/(\b(?:const|let|var|function|return|if|else|for|of|await|async|document|window|true|false|null)\b)/g);
    return tokens.map((tok, i) =>
      /^(const|let|var|function|return|if|else|for|of|await|async)$/.test(tok) ? (
        <span key={i} className="text-[#00D99A] font-medium">
          {tok}
        </span>
      ) : /^(document|window|true|false|null)$/.test(tok) ? (
        <span key={i} className="text-[#70F0C2]">
          {tok}
        </span>
      ) : (
        <span key={i} className="text-[#F7F5EF]/90">
          {tok}
        </span>
      )
    );
  }

  return <span className="text-[#F7F5EF]/90">{line}</span>;
}

export const CodeViewer: React.FC<CodeViewerProps> = ({
  projectName,
  files,
  onSwitchToChat,
}) => {
  const settings = useNovixStore((s) => s.settings);
  const addToast = useNovixStore((s) => s.addToast);

  const [selectedPath, setSelectedPath] = useState<string>(files[0]?.path || 'index.html');
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [copied, setCopied] = useState(false);

  const activeFile = useMemo(
    () => files.find((f) => f.path === selectedPath) || files[0] || null,
    [files, selectedPath]
  );

  const lines = useMemo(
    () => (activeFile ? activeFile.content.split('\n') : []),
    [activeFile]
  );

  const matchCount = useMemo(() => {
    if (!searchQuery.trim() || !activeFile) return 0;
    const q = searchQuery.toLowerCase();
    return lines.filter((l) => l.toLowerCase().includes(q)).length;
  }, [activeFile, lines, searchQuery]);

  if (files.length === 0 || !activeFile) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center p-6 text-center min-h-[380px]">
        <div className="novix-glass-balanced rounded-2xl p-6 max-w-sm w-full space-y-3">
          <h3 className="text-base font-bold text-[#F7F5EF]">No source files yet</h3>
          <p className="text-xs text-[#9EAD9F] leading-relaxed">
            Generate your website first to inspect HTML, CSS, JavaScript, and README source files.
          </p>
          <button
            type="button"
            onClick={onSwitchToChat}
            className="w-full min-h-[44px] rounded-xl bg-[#00D99A] text-[#0B100E] text-sm font-semibold cursor-pointer"
          >
            Go to AI Chat
          </button>
        </div>
      </div>
    );
  }

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(activeFile.content);
      setCopied(true);
      addToast({ type: 'success', title: `Copied ${activeFile.path}` });
      setTimeout(() => setCopied(false), 1800);
    } catch {
      addToast({ type: 'error', title: 'Clipboard unavailable' });
    }
  };

  const handleDownloadFile = async () => {
    const secrets = [settings.openrouterApiKey, settings.veniceApiKey, settings.localApiKey];
    await exportSingleProjectFile(activeFile, projectName, settings.strictSecretSanitizer, secrets);
    addToast({ type: 'success', title: `Exported ${activeFile.path}` });
  };

  return (
    <div className="flex-1 flex flex-col lg:flex-row min-h-0 bg-[#0B100E]">
      {/* File Tree Explorer — Horizontal scroll on mobile, Left sidebar on lg: */}
      <aside className="border-b lg:border-b-0 lg:border-r border-[#A8B9A5]/15 bg-[#111914] lg:w-64 shrink-0">
        <div className="px-3.5 py-2.5 border-b border-[#A8B9A5]/10 flex items-center gap-2 text-xs font-semibold text-[#A8B9A5]">
          <FolderOpen className="w-3.5 h-3.5 text-[#00D99A]" />
          <span>project/</span>
        </div>
        <div className="p-2 flex lg:flex-col gap-1 overflow-x-auto lg:overflow-x-visible">
          {files.map((file) => {
            const isSelected = file.path === activeFile.path;
            return (
              <button
                key={file.path}
                type="button"
                onClick={() => setSelectedPath(file.path)}
                className={`min-h-[38px] px-3 py-1.5 rounded-xl inline-flex items-center gap-2 text-xs font-mono-code whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  isSelected
                    ? 'bg-[#183D32]/80 text-[#70F0C2] border border-[#00D99A]/30'
                    : 'text-[#9EAD9F] hover:text-[#F7F5EF] hover:bg-[#18221C] border border-transparent'
                }`}
              >
                <FileCode2 className="w-3.5 h-3.5 shrink-0" />
                <span>{file.path}</span>
              </button>
            );
          })}
        </div>
      </aside>

      {/* Source Inspection Pane */}
      <div className="flex-1 flex flex-col min-w-0 min-h-0">
        {/* Code Action Bar */}
        <div className="px-3.5 py-2 border-b border-[#A8B9A5]/12 bg-[#111914]/90 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0 text-xs text-[#9EAD9F]">
            <span className="font-mono-code text-[#F7F5EF] truncate">{activeFile.path}</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums shrink-0">{lines.length} lines</span>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={() => {
                setSearchOpen((v) => !v);
                if (searchOpen) setSearchQuery('');
              }}
              aria-label="Search in file"
              className={`min-w-[36px] min-h-[36px] px-2.5 rounded-lg inline-flex items-center gap-1.5 text-xs font-medium cursor-pointer ${
                searchOpen
                  ? 'bg-[#183D32] text-[#70F0C2]'
                  : 'text-[#9EAD9F] hover:text-[#F7F5EF] hover:bg-[#18221C]'
              }`}
            >
              <Search className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Search</span>
            </button>

            <button
              type="button"
              onClick={handleCopy}
              className="min-w-[36px] min-h-[36px] px-2.5 rounded-lg text-xs font-medium text-[#9EAD9F] hover:text-[#F7F5EF] hover:bg-[#18221C] inline-flex items-center gap-1.5 cursor-pointer"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-[#00D99A]" /> : <Copy className="w-3.5 h-3.5" />}
              <span className="hidden sm:inline">{copied ? 'Copied' : 'Copy'}</span>
            </button>

            <button
              type="button"
              onClick={handleDownloadFile}
              aria-label={`Download ${activeFile.path}`}
              title={`Download ${activeFile.path}`}
              className="min-w-[36px] min-h-[36px] px-2.5 rounded-lg text-xs font-medium text-[#9EAD9F] hover:text-[#F7F5EF] hover:bg-[#18221C] inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">File</span>
            </button>
          </div>
        </div>

        {/* Search Input Bar */}
        {searchOpen && (
          <div className="px-3.5 py-2 border-b border-[#A8B9A5]/12 bg-[#18221C] flex items-center gap-2">
            <Search className="w-3.5 h-3.5 text-[#9EAD9F] shrink-0" />
            <input
              type="text"
              autoFocus
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={`Find in ${activeFile.path}...`}
              className="flex-1 bg-transparent text-xs text-[#F7F5EF] placeholder:text-[#9EAD9F]/60 focus:outline-none"
            />
            {searchQuery && (
              <span className="text-[11px] text-[#70F0C2] tabular-nums shrink-0">
                {matchCount} {matchCount === 1 ? 'line' : 'lines'}
              </span>
            )}
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setSearchOpen(false);
              }}
              aria-label="Close search"
              className="p-1 text-[#9EAD9F] hover:text-[#F7F5EF] cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* Code Lines */}
        <div className="flex-1 overflow-auto p-3 sm:p-4 font-mono-code text-xs leading-6 bg-[#0B100E]">
          <div className="min-w-max">
            {lines.map((line, idx) => (
              <div key={idx} className="flex items-start gap-4 hover:bg-[#111914]/70 px-1 rounded">
                <span className="w-8 text-right select-none text-[#9EAD9F]/40 tabular-nums shrink-0">
                  {idx + 1}
                </span>
                <span className="whitespace-pre">
                  {renderHighlightedLine(line, activeFile.language, searchQuery)}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

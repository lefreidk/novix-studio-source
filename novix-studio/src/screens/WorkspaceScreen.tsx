import React, { useEffect, useRef, useState } from 'react';
import { History, RotateCcw } from 'lucide-react';
import { useNovixStore } from '../store/useNovixStore';
import { useWebsiteGeneration } from '../hooks/useWebsiteGeneration';
import { WorkspaceToolbar } from '../components/studio/WorkspaceToolbar';
import { PreviewFrame } from '../components/studio/PreviewFrame';
import { CodeViewer } from '../components/studio/CodeViewer';
import { ChatBubble } from '../components/studio/ChatBubble';
import { AIStatusIndicator } from '../components/studio/AIStatusIndicator';
import { PromptComposer } from '../components/studio/PromptComposer';
import { GlassModal } from '../components/ds/GlassModal';
import { GlassButton } from '../components/ds/GlassButton';

const QUICK_REFINEMENTS = [
  'Make the hero section more elegant and add customer testimonials',
  'Change the background to dark charcoal with crisp ivory typography',
  'Add a transparent pricing section with 3 tiers',
  'Make the mobile layout more compact and add an FAQ accordion',
];

export const WorkspaceScreen: React.FC = () => {
  const selectedProjectId = useNovixStore((s) => s.selectedProjectId);
  const project = useNovixStore((s) =>
    s.projects.find((p) => p.id === selectedProjectId) ?? null
  );
  const workspaceMode = useNovixStore((s) => s.workspaceMode);
  const setWorkspaceMode = useNovixStore((s) => s.setWorkspaceMode);
  const previewViewport = useNovixStore((s) => s.previewViewport);
  const setPreviewViewport = useNovixStore((s) => s.setPreviewViewport);
  const setTab = useNovixStore((s) => s.setTab);
  const settings = useNovixStore((s) => s.settings);
  const isGenerating = useNovixStore((s) => s.isGenerating);
  const generationPhase = useNovixStore((s) => s.generationPhase);
  const streamingChars = useNovixStore((s) => s.streamingChars);
  const restoreVersion = useNovixStore((s) => s.restoreVersion);
  const setExportModalProjectId = useNovixStore((s) => s.setExportModalProjectId);
  const addToast = useNovixStore((s) => s.addToast);

  const { runForProject, stopGeneration } = useWebsiteGeneration();

  const [chatInput, setChatInput] = useState('');
  const [attachment, setAttachment] = useState<{ name: string; dataUrl: string } | null>(null);
  const [versionsOpen, setVersionsOpen] = useState(false);
  const chatEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (workspaceMode === 'chat') {
      chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [workspaceMode, project?.conversationHistory.length, isGenerating]);

  if (!project) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6">
        <div className="novix-glass-balanced rounded-2xl p-6 max-w-sm w-full text-center space-y-3">
          <p className="text-sm font-bold text-[#F7F5EF]">Project not found</p>
          <GlassButton variant="primary" onClick={() => setTab('projects')}>
            Back to Projects
          </GlassButton>
        </div>
      </div>
    );
  }

  const handleSendChat = async () => {
    const text = chatInput.trim();
    if (!text || isGenerating) return;
    setChatInput('');
    const currentAttachment = attachment;
    setAttachment(null);
    await runForProject(project, text, {
      mode: project.files.length > 0 ? 'modify' : 'create',
      attachmentDataUrl: currentAttachment?.dataUrl,
      attachmentName: currentAttachment?.name,
    });
  };

  const handleRegenerate = async () => {
    if (isGenerating) return;
    const lastUserMessage = [...project.conversationHistory]
      .reverse()
      .find((m) => m.role === 'user');
    if (!lastUserMessage) return;

    await runForProject(project, lastUserMessage.content, {
      mode: project.files.length > 0 ? 'modify' : 'create',
      skipAddingUserMessage: true,
      attachmentDataUrl: lastUserMessage.attachmentDataUrl,
      attachmentName: lastUserMessage.attachmentName,
    });
  };

  const lastAssistantIdx = (() => {
    for (let i = project.conversationHistory.length - 1; i >= 0; i--) {
      if (project.conversationHistory[i].role === 'assistant') return i;
    }
    return -1;
  })();

  return (
    <div className="min-h-screen flex flex-col bg-[#0B100E]">
      <WorkspaceToolbar
        projectName={project.name}
        versionNumber={project.currentVersion}
        hasFiles={project.files.length > 0}
        isGenerating={isGenerating}
        mode={workspaceMode}
        onBack={() => setTab('projects')}
        onSelectMode={setWorkspaceMode}
        onOpenVersions={() => setVersionsOpen(true)}
        onOpenExport={() => setExportModalProjectId(project.id)}
        compact={settings.compactWorkspaceHeader}
      />

      {workspaceMode === 'preview' && (
        <PreviewFrame
          projectName={project.name}
          files={project.files}
          viewport={previewViewport}
          onChangeViewport={setPreviewViewport}
          onSwitchToChat={() => setWorkspaceMode('chat')}
        />
      )}

      {workspaceMode === 'code' && (
        <CodeViewer
          projectName={project.name}
          files={project.files}
          onSwitchToChat={() => setWorkspaceMode('chat')}
        />
      )}

      {workspaceMode === 'chat' && (
        <div className="flex-1 flex flex-col max-w-3xl w-full mx-auto min-h-0">
          {/* Conversation History */}
          <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-4 space-y-4">
            {project.conversationHistory.length === 0 && (
              <div className="novix-glass-subtle rounded-2xl p-5 text-center space-y-2">
                <p className="text-sm font-semibold text-[#F7F5EF]">
                  Ready to build {project.name}
                </p>
                <p className="text-xs text-[#9EAD9F]">
                  Describe the sections, copy, and visual mood you want below.
                </p>
              </div>
            )}

            {project.conversationHistory.map((msg, idx) => (
              <ChatBubble
                key={msg.id}
                message={msg}
                isLastAssistant={idx === lastAssistantIdx}
                disabled={isGenerating}
                onRegenerate={handleRegenerate}
                onOpenPreview={() => setWorkspaceMode('preview')}
                onInspectCode={() => setWorkspaceMode('code')}
              />
            ))}

            {isGenerating && (
              <div className="space-y-2.5">
                <AIStatusIndicator
                  status="streaming"
                  phase={generationPhase}
                  streamingChars={streamingChars}
                />
                <div className="rounded-2xl bg-[#111914] border border-[#A8B9A5]/12 p-4 space-y-2.5 animate-pulse">
                  <div className="h-3 w-2/5 rounded bg-[#202B24]" />
                  <div className="h-3 w-4/5 rounded bg-[#18221C]" />
                  <div className="h-3 w-3/5 rounded bg-[#18221C]" />
                </div>
              </div>
            )}

            <div ref={chatEndRef} />
          </div>

          {/* Quick Incremental Modification Chips (functional buttons) */}
          {project.files.length > 0 && !isGenerating && (
            <div className="px-4 sm:px-6 pb-2 flex items-center gap-2 overflow-x-auto">
              {QUICK_REFINEMENTS.map((suggestion) => (
                <button
                  key={suggestion}
                  type="button"
                  onClick={() => setChatInput(suggestion)}
                  className="min-h-[34px] px-3 rounded-xl bg-[#111914] hover:bg-[#18221C] border border-[#A8B9A5]/15 text-[11px] font-medium text-[#9EAD9F] hover:text-[#F7F5EF] whitespace-nowrap shrink-0 transition-colors cursor-pointer"
                >
                  {suggestion}
                </button>
              ))}
            </div>
          )}

          {/* Chat Composer */}
          <div className="px-4 sm:px-6 pb-4 pb-safe">
            <PromptComposer
              value={chatInput}
              onChange={setChatInput}
              onSubmit={handleSendChat}
              onStop={stopGeneration}
              isGenerating={isGenerating}
              providerLabel={`${settings.activeProvider} · ${
                settings.selectedModels[settings.activeProvider]
              }`}
              attachmentDataUrl={attachment?.dataUrl}
              attachmentName={attachment?.name}
              onAttachImage={(name, dataUrl) => setAttachment({ name, dataUrl })}
              onRemoveAttachment={() => setAttachment(null)}
              placeholder={
                project.files.length > 0
                  ? 'Request an update (e.g., "Make the hero more elegant and add testimonials")...'
                  : 'Describe the landing page to generate...'
              }
              submitLabel={project.files.length > 0 ? 'Apply' : 'Generate'}
            />
          </div>
        </div>
      )}

      {/* Version History Modal */}
      <GlassModal
        open={versionsOpen}
        onClose={() => setVersionsOpen(false)}
        title="Project Version History"
        subtitle={`${project.versions.length} saved snapshot(s)`}
      >
        <div className="space-y-2.5">
          {project.versions.map((ver) => {
            const isCurrent = ver.versionNumber === project.currentVersion;
            return (
              <div
                key={ver.id}
                className="p-3.5 rounded-xl bg-[#111914] border border-[#A8B9A5]/15 flex items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2 text-xs">
                    <History className="w-3.5 h-3.5 text-[#00D99A] shrink-0" />
                    <span className="font-bold text-[#F7F5EF] tabular-nums">
                      Version {ver.versionNumber}
                    </span>
                    {isCurrent && (
                      <span className="text-[#70F0C2] font-medium">· Active</span>
                    )}
                  </div>
                  <p className="text-xs text-[#9EAD9F] mt-1 line-clamp-2">{ver.summary}</p>
                  <p className="text-[11px] text-[#9EAD9F]/70 mt-0.5 tabular-nums">
                    {new Date(ver.createdAt).toLocaleString()} · {ver.files.length} files
                  </p>
                </div>

                {!isCurrent && (
                  <GlassButton
                    size="sm"
                    onClick={() => {
                      restoreVersion(project.id, ver.id);
                      setVersionsOpen(false);
                      addToast({
                        type: 'success',
                        title: `Restored Version ${ver.versionNumber}`,
                      });
                    }}
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Restore</span>
                  </GlassButton>
                )}
              </div>
            );
          })}
        </div>
      </GlassModal>
    </div>
  );
};

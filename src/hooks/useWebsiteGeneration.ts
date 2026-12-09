import { useRef } from 'react';
import { generateOrModifyWebsite } from '../lib/aiClient';
import { validateProjectFiles } from '../lib/previewBuilder';
import { useNovixStore } from '../store/useNovixStore';
import type { NewProjectDraft, Project } from '../types/novix';

export function useWebsiteGeneration() {
  const abortRef = useRef<AbortController | null>(null);

  const settings = useNovixStore((s) => s.settings);
  const createProject = useNovixStore((s) => s.createProject);
  const addChatMessage = useNovixStore((s) => s.addChatMessage);
  const applyGenerationResult = useNovixStore((s) => s.applyGenerationResult);
  const recordGenerationFailure = useNovixStore((s) => s.recordGenerationFailure);
  const setGenerationState = useNovixStore((s) => s.setGenerationState);
  const setWorkspaceMode = useNovixStore((s) => s.setWorkspaceMode);
  const addToast = useNovixStore((s) => s.addToast);

  const stopGeneration = () => {
    if (abortRef.current) {
      abortRef.current.abort();
      abortRef.current = null;
    }
    setGenerationState({
      isGenerating: false,
      generationPhase: '',
      streamingChars: 0,
      generationOutcome: 'idle',
    });
    addToast({ type: 'info', title: 'Generation stopped' });
  };

  const runForProject = async (
    project: Project,
    promptText: string,
    options?: {
      mode?: 'create' | 'modify';
      attachmentDataUrl?: string;
      skipAddingUserMessage?: boolean;
      attachmentName?: string;
    }
  ) => {
    const cleanPrompt = promptText.trim();
    if (!cleanPrompt) return;

    const mode: 'create' | 'modify' =
      options?.mode ?? (project.files.length > 0 ? 'modify' : 'create');

    if (!options?.skipAddingUserMessage) {
      addChatMessage(project.id, {
        role: 'user',
        content: cleanPrompt,
        attachmentDataUrl: options?.attachmentDataUrl,
        attachmentName: options?.attachmentName,
      });
    }

    if (abortRef.current) {
      abortRef.current.abort();
    }
    const controller = new AbortController();
    abortRef.current = controller;

    setGenerationState({
      isGenerating: true,
      generationPhase:
        mode === 'modify' ? 'Planning incremental updates...' : 'Designing landing page...',
      streamingChars: 0,
      generationOutcome: 'streaming',
    });

    try {
      const result = await generateOrModifyWebsite({
        settings,
        mode,
        prompt: cleanPrompt,
        projectName: project.name,
        websiteType: project.websiteType,
        designPreferences: project.designPreferences,
        targetAudience: project.targetAudience,
        language: project.language,
        colorPreferences: project.colorPreferences,
        existingFiles: mode === 'modify' ? project.files : undefined,
        conversationHistory: project.conversationHistory.map((m) => ({
          role: m.role,
          content: m.content,
        })),
        attachmentDataUrl: options?.attachmentDataUrl,
        signal: controller.signal,
        onStatus: (phase) => setGenerationState({ generationPhase: phase }),
        onChunk: (_text, totalLength) => setGenerationState({ streamingChars: totalLength }),
      });

      const knownSecrets = [
        settings.openrouterApiKey,
        settings.veniceApiKey,
        settings.localApiKey,
      ];
      const validation = validateProjectFiles(result.files, knownSecrets);

      const finalStatus =
        validation.missingAssets.length > 0 ? 'missing_assets' : result.status;

      applyGenerationResult(project.id, {
        ...result,
        status: finalStatus,
      });

      setGenerationState({
        isGenerating: false,
        generationPhase: '',
        streamingChars: 0,
        generationOutcome: finalStatus,
      });

      if (validation.missingAssets.length > 0) {
        addToast({
          type: 'info',
          title: 'Generated with asset notice',
          message: `Missing local reference: ${validation.missingAssets.join(', ')}`,
        });
      } else {
        addToast({
          type: 'success',
          title: mode === 'modify' ? 'Website updated' : 'Landing page ready',
          message: `${project.name} · Preview updated`,
        });
      }

      if (mode === 'create') {
        setWorkspaceMode('preview');
      }
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        setGenerationState({
          isGenerating: false,
          generationPhase: '',
          streamingChars: 0,
          generationOutcome: 'idle',
        });
        return;
      }

      const message =
        err instanceof Error ? err.message : 'Website generation failed unexpectedly.';
      const outcome = message.toLowerCase().includes('validation')
        ? 'validation_error'
        : 'generation_failed';

      recordGenerationFailure(project.id, outcome, message);
      setGenerationState({
        isGenerating: false,
        generationPhase: '',
        streamingChars: 0,
        generationOutcome: outcome,
      });
      addToast({
        type: 'error',
        title: outcome === 'validation_error' ? 'Validation error' : 'Generation failed',
        message,
      });
    } finally {
      if (abortRef.current === controller) {
        abortRef.current = null;
      }
    }
  };

  const createAndGenerate = async (
    draft: NewProjectDraft,
    attachment?: { name: string; dataUrl: string }
  ) => {
    const project = createProject(draft, draft.description);
    await runForProject(project, draft.description, {
      mode: 'create',
      skipAddingUserMessage: true,
      attachmentDataUrl: attachment?.dataUrl,
      attachmentName: attachment?.name,
    });
  };

  return {
    runForProject,
    createAndGenerate,
    stopGeneration,
  };
}

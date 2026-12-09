import React, { useMemo, useState } from 'react';
import { FolderPlus, Search, X } from 'lucide-react';
import { useNovixStore } from '../store/useNovixStore';
import type { Project } from '../types/novix';
import { ProjectCard } from '../components/studio/ProjectCard';
import { GlassCard } from '../components/ds/GlassCard';
import { GlassButton } from '../components/ds/GlassButton';
import { GlassModal } from '../components/ds/GlassModal';
import { GlassInput } from '../components/ds/GlassInput';

export const ProjectsScreen: React.FC = () => {
  const projects = useNovixStore((s) => s.projects);
  const openProject = useNovixStore((s) => s.openProject);
  const renameProject = useNovixStore((s) => s.renameProject);
  const duplicateProject = useNovixStore((s) => s.duplicateProject);
  const deleteProject = useNovixStore((s) => s.deleteProject);
  const resetNewProjectDraft = useNovixStore((s) => s.resetNewProjectDraft);
  const setScreen = useNovixStore((s) => s.setScreen);
  const setExportModalProjectId = useNovixStore((s) => s.setExportModalProjectId);
  const addToast = useNovixStore((s) => s.addToast);

  const [query, setQuery] = useState('');
  const [renamingProject, setRenamingProject] = useState<Project | null>(null);
  const [renameValue, setRenameValue] = useState('');
  const [deletingProject, setDeletingProject] = useState<Project | null>(null);

  const filteredProjects = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return projects;
    return projects.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.websiteType.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q)
    );
  }, [projects, query]);

  const handleStartNew = () => {
    resetNewProjectDraft();
    setScreen('new-project');
  };

  const handleOpenRename = (project: Project) => {
    setRenamingProject(project);
    setRenameValue(project.name);
  };

  const handleConfirmRename = (e: React.FormEvent) => {
    e.preventDefault();
    if (!renamingProject || !renameValue.trim()) return;
    renameProject(renamingProject.id, renameValue);
    addToast({ type: 'success', title: 'Project renamed' });
    setRenamingProject(null);
  };

  const handleDuplicate = (projectId: string) => {
    const cloned = duplicateProject(projectId);
    if (cloned) {
      addToast({ type: 'success', title: 'Project duplicated', message: cloned.name });
    }
  };

  const handleConfirmDelete = () => {
    if (!deletingProject) return;
    const name = deletingProject.name;
    deleteProject(deletingProject.id);
    addToast({ type: 'info', title: 'Project deleted', message: name });
    setDeletingProject(null);
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 pt-5 pb-28 space-y-5">
      {/* Header */}
      <header className="flex items-center justify-between gap-3 pt-safe">
        <div className="min-w-0">
          <h1 className="text-xl sm:text-2xl font-bold text-[#F7F5EF] truncate">Projects</h1>
          <p className="text-xs text-[#9EAD9F] tabular-nums">
            {projects.length} {projects.length === 1 ? 'landing page' : 'landing pages'} stored locally
          </p>
        </div>

        <GlassButton variant="primary" size="sm" onClick={handleStartNew}>
          <FolderPlus className="w-4 h-4" />
          <span>New Project</span>
        </GlassButton>
      </header>

      {/* Search Bar */}
      {projects.length > 0 && (
        <div className="relative">
          <Search className="w-4 h-4 text-[#9EAD9F] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search projects by title, type, or prompt..."
            aria-label="Search projects"
            className="w-full min-h-[44px] pl-10 pr-10 rounded-xl bg-[#111914] border border-[#A8B9A5]/20 text-sm text-[#F7F5EF] placeholder:text-[#9EAD9F]/55 focus:outline-none focus:border-[#00D99A]/60"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label="Clear search"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 text-[#9EAD9F] hover:text-[#F7F5EF] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      )}

      {/* Project Grid or Empty States */}
      {projects.length === 0 ? (
        <GlassCard tier="balanced" className="py-12 px-5 text-center space-y-3">
          <h2 className="text-base font-bold text-[#F7F5EF]">Your studio is ready</h2>
          <p className="text-xs text-[#9EAD9F] max-w-sm mx-auto leading-relaxed">
            Create your first AI landing page to preview responsive layouts, inspect clean source files, and export standalone ZIP archives.
          </p>
          <div className="pt-1">
            <GlassButton variant="primary" size="md" onClick={handleStartNew}>
              <FolderPlus className="w-4 h-4" />
              <span>Create First Project</span>
            </GlassButton>
          </div>
        </GlassCard>
      ) : filteredProjects.length === 0 ? (
        <GlassCard tier="subtle" className="py-10 px-5 text-center space-y-2">
          <p className="text-sm font-semibold text-[#F7F5EF]">No matching projects</p>
          <p className="text-xs text-[#9EAD9F]">
            No projects matched &ldquo;{query}&rdquo;.
          </p>
          <button
            type="button"
            onClick={() => setQuery('')}
            className="text-xs font-medium text-[#00D99A] hover:underline pt-1 cursor-pointer"
          >
            Reset search
          </button>
        </GlassCard>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredProjects.map((project) => (
            <ProjectCard
              key={project.id}
              project={project}
              onOpen={(id) => openProject(id)}
              onRename={handleOpenRename}
              onDuplicate={handleDuplicate}
              onDelete={setDeletingProject}
              onExport={(id) => setExportModalProjectId(id)}
            />
          ))}
        </div>
      )}

      {/* Rename Modal */}
      <GlassModal
        open={Boolean(renamingProject)}
        onClose={() => setRenamingProject(null)}
        title="Rename Project"
      >
        <form onSubmit={handleConfirmRename} className="space-y-4">
          <GlassInput
            label="Project title"
            value={renameValue}
            onChange={(e) => setRenameValue(e.target.value)}
            autoFocus
            required
          />
          <div className="flex justify-end gap-2">
            <GlassButton variant="ghost" onClick={() => setRenamingProject(null)}>
              Cancel
            </GlassButton>
            <GlassButton type="submit" variant="primary" disabled={!renameValue.trim()}>
              Save Name
            </GlassButton>
          </div>
        </form>
      </GlassModal>

      {/* Delete Confirmation Modal */}
      <GlassModal
        open={Boolean(deletingProject)}
        onClose={() => setDeletingProject(null)}
        title="Delete Project"
        subtitle="This action removes all generated files and version history from this device."
      >
        <div className="space-y-4">
          <p className="text-sm text-[#F7F5EF]">
            Delete <span className="font-semibold">{deletingProject?.name}</span> permanently?
          </p>
          <div className="flex justify-end gap-2">
            <GlassButton variant="ghost" onClick={() => setDeletingProject(null)}>
              Cancel
            </GlassButton>
            <GlassButton variant="danger" onClick={handleConfirmDelete}>
              Delete Project
            </GlassButton>
          </div>
        </div>
      </GlassModal>
    </div>
  );
};

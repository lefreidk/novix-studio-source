import JSZip from 'jszip';
import { Capacitor } from '@capacitor/core';
import { Directory, Filesystem } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';
import type { Project, ProjectFile } from '../types/novix';
import { sanitizeCredentials, validateProjectFiles, type ValidationReport } from './previewBuilder';

export function slugifyProjectName(name: string): string {
  const slug = name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return slug || 'novix-landing-page';
}

export interface ExportResult {
  fileName: string;
  validation: ValidationReport;
  nativeShared: boolean;
}

function generateDefaultReadme(project: Project): string {
  return `# ${project.name}

${project.description}

## Project Structure

- \`index.html\` — Semantic landing page markup
- \`css/style.css\` — Responsive layout & visual styling
- \`js/script.js\` — Interactive navigation and UI behaviors
- \`assets/\` — Static project assets

## Running Locally

Open \`index.html\` directly in any modern browser, or serve this folder using any static file server:

\`\`\`bash
npx serve .
\`\`\`

Generated with NOVIX Studio — Standalone Export (no external studio dependencies).
`;
}

export async function exportProjectAsZip(
  project: Project,
  options: {
    strictSecretSanitizer: boolean;
    knownSecrets: string[];
    onProgress?: (percent: number) => void;
  }
): Promise<ExportResult> {
  const { strictSecretSanitizer, knownSecrets, onProgress } = options;

  onProgress?.(15);
  const validation = validateProjectFiles(project.files, knownSecrets);

  if (!validation.hasIndexHtml) {
    throw new Error('Cannot export: project does not contain a valid index.html file.');
  }

  const zip = new JSZip();
  const rootFolder = zip.folder('project');
  if (!rootFolder) {
    throw new Error('Failed to initialize ZIP archive folder.');
  }

  // Ensure standard directories exist
  rootFolder.folder('css');
  rootFolder.folder('js');
  rootFolder.folder('assets')?.folder('images');

  const hasReadme = project.files.some((f) => f.path === 'README.md');
  const filesToWrite: ProjectFile[] = hasReadme
    ? project.files
    : [
        ...project.files,
        {
          path: 'README.md',
          language: 'markdown',
          content: generateDefaultReadme(project),
          updatedAt: Date.now(),
        },
      ];

  onProgress?.(45);

  for (const file of filesToWrite) {
    const cleanPath = file.path.replace(/^\/+/, '');
    if (file.content.startsWith('data:')) {
      // Write binary data URI asset cleanly
      const base64Part = file.content.split(',')[1];
      if (base64Part) {
        rootFolder.file(cleanPath, base64Part, { base64: true });
      }
    } else {
      const content = strictSecretSanitizer
        ? sanitizeCredentials(file.content, knownSecrets)
        : file.content;
      rootFolder.file(cleanPath, content);
    }
  }

  onProgress?.(75);
  const slug = slugifyProjectName(project.name);
  const fileName = `${slug}-v${project.currentVersion}.zip`;

  if (Capacitor.isNativePlatform()) {
    const base64Zip = await zip.generateAsync({ type: 'base64' });
    const saved = await Filesystem.writeFile({
      path: fileName,
      data: base64Zip,
      directory: Directory.Cache,
    });
    onProgress?.(100);
    await Share.share({
      title: `${project.name} Website Export`,
      text: `Exported standalone landing page archive (${fileName})`,
      url: saved.uri,
      dialogTitle: 'Export NOVIX Website ZIP',
    });
    return { fileName, validation, nativeShared: true };
  }

  const blob = await zip.generateAsync({ type: 'blob' });
  onProgress?.(100);

  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = fileName;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  setTimeout(() => URL.revokeObjectURL(url), 1500);

  return { fileName, validation, nativeShared: false };
}

export async function exportSingleProjectFile(
  file: ProjectFile,
  projectName: string,
  strictSecretSanitizer: boolean,
  knownSecrets: string[]
): Promise<void> {
  const safeContent =
    strictSecretSanitizer && !file.content.startsWith('data:')
      ? sanitizeCredentials(file.content, knownSecrets)
      : file.content;

  const baseName = file.path.split('/').pop() || 'file.txt';
  const mimeMap: Record<ProjectFile['language'], string> = {
    html: 'text/html;charset=utf-8',
    css: 'text/css;charset=utf-8',
    javascript: 'application/javascript;charset=utf-8',
    markdown: 'text/markdown;charset=utf-8',
    json: 'application/json;charset=utf-8',
    text: 'text/plain;charset=utf-8',
  };

  if (Capacitor.isNativePlatform()) {
    const saved = await Filesystem.writeFile({
      path: `${slugifyProjectName(projectName)}-${baseName}`,
      data: safeContent,
      directory: Directory.Cache,
    });
    await Share.share({
      title: baseName,
      url: saved.uri,
      dialogTitle: `Share ${baseName}`,
    });
    return;
  }

  const blob = new Blob([safeContent], { type: mimeMap[file.language] ?? 'text/plain' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = baseName;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

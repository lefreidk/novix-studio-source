import type { ProjectFile } from '../types/novix';

export interface ValidationReport {
  valid: boolean;
  hasIndexHtml: boolean;
  missingAssets: string[];
  securityWarnings: string[];
  totalFiles: number;
  totalBytes: number;
}

const SECRET_PATTERNS: RegExp[] = [
  /AIza[0-9A-Za-z\-_]{30,}/g,
  /sk-or-v1-[0-9a-zA-Z]{20,}/g,
  /sk-[a-zA-Z0-9]{24,}/g,
  /GEMINI_API_KEY/g,
  /OPENROUTER_API_KEY/g,
  /VENICE_API_KEY/g,
];

export function sanitizeCredentials(content: string, knownSecrets: string[] = []): string {
  let clean = content;
  for (const secret of knownSecrets) {
    if (secret && secret.trim().length > 6) {
      clean = clean.split(secret.trim()).join('[REDACTED]');
    }
  }
  for (const pattern of SECRET_PATTERNS) {
    clean = clean.replace(pattern, '[REDACTED]');
  }
  return clean;
}

export function validateProjectFiles(
  files: ProjectFile[],
  knownSecrets: string[] = []
): ValidationReport {
  const normalizedPaths = new Set(files.map((f) => f.path.replace(/^\.\//, '')));
  const indexFile = files.find((f) => f.path === 'index.html');
  const hasIndexHtml = Boolean(indexFile && indexFile.content.trim().length > 0);
  const missingAssets: string[] = [];
  const securityWarnings: string[] = [];

  if (indexFile) {
    // Check local href / src references
    const refRegex = /(?:href|src)=["'](\.?\/?(?:css|js|assets)\/[^"'#?]+)["']/gi;
    let match: RegExpExecArray | null;
    while ((match = refRegex.exec(indexFile.content)) !== null) {
      const refPath = match[1].replace(/^\.\//, '');
      if (!normalizedPaths.has(refPath)) {
        if (!missingAssets.includes(refPath)) {
          missingAssets.push(refPath);
        }
      }
    }
  }

  for (const file of files) {
    for (const secret of knownSecrets) {
      if (secret && secret.trim().length > 6 && file.content.includes(secret.trim())) {
        securityWarnings.push(`Credential string detected in ${file.path} (will be stripped on export).`);
      }
    }
    for (const pattern of SECRET_PATTERNS) {
      pattern.lastIndex = 0;
      if (pattern.test(file.content)) {
        securityWarnings.push(`Sensitive token pattern detected in ${file.path} (will be sanitized).`);
      }
    }
  }

  const totalBytes = files.reduce((acc, f) => acc + new Blob([f.content]).size, 0);

  return {
    valid: hasIndexHtml && missingAssets.length === 0,
    hasIndexHtml,
    missingAssets,
    securityWarnings: Array.from(new Set(securityWarnings)),
    totalFiles: files.length,
    totalBytes,
  };
}

export function buildPreviewDocument(files: ProjectFile[]): string {
  const indexFile = files.find((f) => f.path === 'index.html');
  if (!indexFile) {
    return `<!doctype html>
<html lang="en">
<head><meta charset="utf-8"><style>body{background:#0B100E;color:#9EAD9F;font-family:sans-serif;display:grid;place-items:center;min-height:100vh;margin:0;padding:24px;text-align:center}</style></head>
<body><div><h2 style="color:#F7F5EF;margin:0 0 8px">No preview generated yet</h2><p style="margin:0;font-size:14px">Describe your landing page in Chat to build index.html.</p></div></body>
</html>`;
  }

  let html = indexFile.content;

  const cssFiles = files.filter((f) => f.path.endsWith('.css'));
  const jsFiles = files.filter((f) => f.path.endsWith('.js'));

  // Strip local stylesheet link tags so inline injection doesn't trigger relative 404s in srcDoc
  html = html.replace(/<link[^>]*href=["']\.?\/?css\/[^"']+["'][^>]*>/gi, '');
  // Strip local script src tags so inline injection executes cleanly in srcDoc
  html = html.replace(/<script[^>]*src=["']\.?\/?js\/[^"']+["'][^>]*>\s*<\/script>/gi, '');

  // Replace any inline data-URL assets stored in virtual assets/
  const assetFiles = files.filter((f) => f.path.startsWith('assets/') && f.content.startsWith('data:'));
  for (const asset of assetFiles) {
    const escaped = asset.path.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    html = html.replace(new RegExp(`(\\.\\/)?${escaped}`, 'g'), asset.content);
  }

  const combinedCss = cssFiles.map((f) => `/* ${f.path} */\n${f.content}`).join('\n\n');
  const combinedJs = jsFiles.map((f) => `// ${f.path}\n${f.content}`).join('\n\n');

  if (combinedCss.trim()) {
    const styleBlock = `<style data-novix-preview="true">\n${combinedCss}\n</style>`;
    if (html.includes('</head>')) {
      html = html.replace('</head>', `${styleBlock}\n</head>`);
    } else {
      html = `${styleBlock}\n${html}`;
    }
  }

  if (combinedJs.trim()) {
    const safeJs = combinedJs.replace(/<\/script>/gi, '<\\/script>');
    const scriptBlock = `<script data-novix-preview="true">\n${safeJs}\n</script>`;
    if (html.includes('</body>')) {
      html = html.replace('</body>', `${scriptBlock}\n</body>`);
    } else {
      html = `${html}\n${scriptBlock}`;
    }
  }

  return html;
}

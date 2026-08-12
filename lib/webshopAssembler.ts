'use client';

import type { TaskOutput } from '@/lib/types';

export function assembleWebshop(
  projectName: string,
  sections: TaskOutput[],
): string {
  const allCss = sections.map((s) => `/* ${s.section} */\n${s.css}`).join('\n\n');
  const allHtml = sections.map((s) => `<!-- ${s.section} -->\n${s.html}`).join('\n\n');

  return `<!DOCTYPE html>
<html lang="nl">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${escapeHtml(projectName)}</title>
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap" rel="stylesheet">
  <style>
    :root {
      --primary: #7C3AED;
      --primary-light: #8B5CF6;
      --accent: #FF6B9D;
      --bg: #FFFCF5;
      --text: #1E293B;
      --text-light: #64748B;
      --border: #E2E8F0;
      --success: #00D4AA;
      --white: #FFFFFF;
    }

    * {
      margin: 0;
      padding: 0;
      box-sizing: border-box;
    }

    body {
      font-family: 'Inter', system-ui, -apple-system, sans-serif;
      background: var(--bg);
      color: var(--text);
      line-height: 1.6;
    }

    img {
      max-width: 100%;
      height: auto;
    }

    a {
      color: var(--primary);
      text-decoration: none;
    }

    a:hover {
      color: var(--primary-light);
    }

    ${allCss}
  </style>
</head>
<body>
  ${allHtml}

  <div style="text-align: center; padding: 2rem; font-size: 0.75rem; color: var(--text-light); border-top: 1px solid var(--border);">
    Gebouwd door Bobbetjes B.V. ★ Dit is een statisch prototype — echte backend-functionaliteit (betalingen, database, bestellingen) is nog niet geïmplementeerd.
  </div>
</body>
</html>`;
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function downloadWebshop(html: string, projectName: string): void {
  const blob = new Blob([html], { type: 'text/html' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${projectName.toLowerCase().replace(/\s+/g, '-')}.html`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

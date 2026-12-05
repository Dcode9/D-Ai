/**
 * D'Ai Sandboxed Preview Design System for Code Studio & In-Chat Previews.
 */

export const DAI_DESIGN_SYSTEM_CSS = `
  @import url('https://fonts.googleapis.com/css2?family=Geist:wght@400;500;600;700&family=Geist+Mono:wght@400;500&display=swap');

  :root {
    --bg-canvas: #121211;
    --bg-surface: #191817;
    --bg-surface-2: #22211f;
    --text-primary: #eae6df;
    --text-secondary: #a6a095;
    --text-muted: #857f75;
    --border-subtle: rgba(234, 230, 223, 0.08);
    --border-default: rgba(234, 230, 223, 0.16);
    --accent: #c89b54;
    --accent-hover: #d6ad69;
    --accent-ink: #121211;
    --accent-soft: rgba(200, 155, 84, 0.12);
    --font-sans: 'Geist', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
    --font-mono: 'Geist Mono', ui-monospace, SFMono-Regular, monospace;
  }

  * {
    box-sizing: border-box;
    margin: 0;
    padding: 0;
  }

  html, body {
    background-color: var(--bg-canvas);
    color: var(--text-primary);
    font-family: var(--font-sans);
    font-size: 16px;
    line-height: 1.6;
    -webkit-font-smoothing: antialiased;
    overflow-x: clip;
  }

  body {
    padding: 1.25rem;
  }

  h1, h2, h3, .dai-display {
    font-family: var(--font-sans);
    color: var(--text-primary);
    font-weight: 600;
    letter-spacing: -0.02em;
    line-height: 1.2;
  }
  h1 { font-size: 1.85rem; }
  h2 { font-size: 1.45rem; }
  h3 { font-size: 1.15rem; }

  p, span, label {
    color: var(--text-secondary);
  }

  code, pre, .dai-mono {
    font-family: var(--font-mono);
  }

  :where(button, a, input, textarea, select):focus-visible {
    outline: 2px solid var(--accent);
    outline-offset: 2px;
  }

  .dai-btn {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 0.5rem;
    min-height: 44px;
    padding: 0.6rem 1.15rem;
    font-family: var(--font-sans);
    font-size: 0.9375rem;
    font-weight: 500;
    color: var(--accent-ink);
    background-color: var(--accent);
    border: 1px solid transparent;
    border-radius: 10px;
    cursor: pointer;
    text-decoration: none;
    transition: transform 150ms cubic-bezier(0.2, 0, 0, 1), background-color 150ms ease-out, border-color 150ms ease-out;
  }
  .dai-btn:hover {
    background-color: var(--accent-hover);
  }
  .dai-btn:active {
    transform: scale(0.96);
  }

  .dai-btn-secondary {
    background-color: var(--bg-surface-2);
    border-color: var(--border-default);
    color: var(--text-primary);
  }
  .dai-btn-secondary:hover {
    background-color: var(--bg-surface);
    border-color: var(--accent);
  }

  .dai-card {
    background-color: var(--bg-surface);
    border: 1px solid var(--border-default);
    border-radius: 14px;
    padding: 1.5rem;
  }

  .dai-input, .dai-textarea, .dai-select {
    width: 100%;
    min-height: 44px;
    background-color: var(--bg-surface-2);
    border: 1px solid var(--border-default);
    border-radius: 10px;
    padding: 0.6rem 0.9rem;
    color: var(--text-primary);
    font-family: var(--font-sans);
    font-size: 16px;
    outline: none;
    transition: border-color 150ms ease-out;
  }
  .dai-input:focus, .dai-textarea:focus, .dai-select:focus {
    border-color: var(--accent);
  }

  .dai-badge {
    display: inline-flex;
    align-items: center;
    gap: 0.35rem;
    padding: 0.2rem 0.65rem;
    border-radius: 9999px;
    font-size: 0.8125rem;
    font-weight: 500;
    background-color: var(--accent-soft);
    border: 1px solid rgba(200, 155, 84, 0.36);
    color: var(--accent-hover);
  }

  .dai-divider {
    height: 1px;
    background-color: var(--border-subtle);
    margin: 1.25rem 0;
    border: none;
  }
`;

export function wrapCodeInDaiSandboxedHtml(rawCode: string): string {
  const trimmed = rawCode.trim();

  if (/<html[\s>]/i.test(trimmed)) {
    if (/<head[\s>]/i.test(trimmed)) {
      return trimmed.replace(
        /<head([^>]*)>/i,
        `<head$1>\n<style id="dai-theme">${DAI_DESIGN_SYSTEM_CSS}</style>`,
      );
    }
    return `<!DOCTYPE html>\n<html><head><style id="dai-theme">${DAI_DESIGN_SYSTEM_CSS}</style></head>${trimmed}</html>`;
  }

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>D’Ai Output Preview</title>
  <style>
${DAI_DESIGN_SYSTEM_CSS}
  </style>
</head>
<body>
  ${trimmed}
</body>
</html>`;
}

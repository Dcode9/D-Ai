/**
 * D'Ai Design System for Sandboxed Code Studio & In-Chat Previews.
 * Injected into HTML sandboxes so live previews match D'Ai's warm obsidian and brass tokens.
 */

export const DAI_DESIGN_SYSTEM_CSS = `
  @import url('https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;500&family=Instrument+Serif:ital@0;1&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap');

  :root {
    --ink: #161513;
    --ink-2: #1e1c19;
    --ink-3: #12110f;
    --gold: #c9a86a;
    --gold-2: #e8d3a0;
    --gold-bright: #f2ead8;
    --cream: #f2ead8;
    --cream-soft: rgba(242, 234, 216, 0.8);
    --muted: #9b9282;
    --amber: #c9a04a;
    --font-display: 'Instrument Serif', Georgia, serif;
    --font-body: 'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, sans-serif;
    --font-sans: 'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, sans-serif;
    --font-mono: 'IBM Plex Mono', ui-monospace, SFMono-Regular, Menlo, monospace;
  }

  * {
    box-sizing: border-box;
    margin: 0;
    padding: 0;
  }

  body {
    background-color: var(--ink);
    color: var(--cream);
    font-family: var(--font-sans);
    font-size: 16px;
    line-height: 1.6;
    -webkit-font-smoothing: antialiased;
    -moz-osx-font-smoothing: grayscale;
    padding: 1.25rem;
    overflow-x: clip;
  }

  :where(button, a, input, textarea, select):focus-visible {
    outline: 2px solid var(--gold-2);
    outline-offset: 2px;
  }

  /* Typography */
  h1, h2, h3, .dai-display {
    font-family: var(--font-display);
    color: var(--cream);
    font-weight: 400;
    letter-spacing: -0.01em;
    line-height: 1.2;
    text-wrap: balance;
  }
  h1 { font-size: 2.1rem; }
  h2 { font-size: 1.6rem; }
  h3 { font-size: 1.3rem; }

  p, span, label {
    color: var(--cream-soft);
  }

  code, pre, .dai-mono {
    font-family: var(--font-mono);
  }

  /* Buttons */
  .dai-btn {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 0.5rem;
    padding: 0.55rem 1.15rem;
    font-family: var(--font-sans);
    font-size: 0.9rem;
    font-weight: 600;
    color: var(--ink);
    background: var(--gold-2);
    border: 1px solid transparent;
    border-radius: 10px;
    cursor: pointer;
    text-decoration: none;
    transition: transform 150ms cubic-bezier(0.2, 0, 0, 1), background-color 150ms ease, border-color 150ms ease, color 150ms ease;
  }
  @media (hover: hover) {
    .dai-btn:hover {
      background: var(--cream);
    }
  }
  .dai-btn:not(:disabled):active {
    transform: scale(0.96);
  }

  .dai-btn-secondary {
    background: rgba(242, 234, 216, 0.05);
    border-color: rgba(201, 168, 106, 0.28);
    color: var(--cream);
  }
  @media (hover: hover) {
    .dai-btn-secondary:hover {
      background: rgba(201, 168, 106, 0.14);
      border-color: rgba(201, 168, 106, 0.52);
    }
  }

  /* Cards */
  .dai-card {
    background: var(--ink-2);
    border: 1px solid rgba(201, 168, 106, 0.24);
    border-radius: 16px;
    padding: 1.5rem;
    position: relative;
    box-shadow: 0 10px 32px rgba(0, 0, 0, 0.42);
  }

  /* Inputs & Forms */
  .dai-input, .dai-textarea, .dai-select {
    width: 100%;
    background: var(--ink-3);
    border: 1px solid rgba(201, 168, 106, 0.28);
    border-radius: 10px;
    padding: 0.6rem 0.9rem;
    color: var(--cream);
    font-family: var(--font-sans);
    font-size: 16px;
    transition: border-color 150ms ease;
  }
  .dai-input:focus, .dai-textarea:focus, .dai-select:focus {
    border-color: var(--gold-2);
  }
  .dai-input::placeholder {
    color: var(--muted);
  }

  /* Badges & Pills */
  .dai-badge {
    display: inline-flex;
    align-items: center;
    gap: 0.35rem;
    padding: 0.25rem 0.7rem;
    border-radius: 9999px;
    font-family: var(--font-sans);
    font-size: 0.78rem;
    font-weight: 500;
    background: rgba(201, 168, 106, 0.12);
    border: 1px solid rgba(201, 168, 106, 0.28);
    color: var(--gold-2);
  }

  /* Divider */
  .dai-divider {
    height: 1px;
    background: rgba(242, 234, 216, 0.1);
    margin: 1.25rem 0;
    border: none;
  }

  /* Scrollbar */
  ::-webkit-scrollbar {
    width: 5px;
    height: 5px;
  }
  ::-webkit-scrollbar-track {
    background: transparent;
  }
  ::-webkit-scrollbar-thumb {
    background: rgba(201, 168, 106, 0.3);
    border-radius: 9999px;
  }
  @media (hover: hover) {
    ::-webkit-scrollbar-thumb:hover {
      background: rgba(201, 168, 106, 0.55);
    }
  }
`;

/**
 * Wraps raw HTML or snippet into a full, self-contained document
 * incorporating D'Ai's semantic tokens so live previews stay cohesive.
 */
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
  <title>D'Ai Output Preview</title>
  <style>
${DAI_DESIGN_SYSTEM_CSS}
  </style>
</head>
<body>
  ${trimmed}
</body>
</html>`;
}

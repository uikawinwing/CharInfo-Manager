// The script and ST are different documents. Construct sheets in the host realm
// once, then share them between cards instead of copying the CSS per message.
let sheets: CSSStyleSheet[] | undefined;

export function isolatedSurface(host: HTMLElement): ShadowRoot {
  if (host.shadowRoot) return host.shadowRoot;
  const root = host.attachShadow({ mode: 'open' });
  if (!sheets) {
    const Sheet = host.ownerDocument.defaultView!.CSSStyleSheet;
    const base = new Sheet();
    base.replaceSync(`
      :host { -webkit-text-fill-color: currentColor !important; text-shadow: none !important; }
      :host > * { white-space: normal; letter-spacing: normal; text-transform: none; text-shadow: none; }
      *, *::before, *::after { box-sizing: border-box; }
      :where(button, input, select, textarea) { font: inherit; color: inherit; }
      :where(button) { background: transparent; border: none; cursor: pointer; }
      :where(button, input, select, textarea):focus-visible { outline: 2px solid var(--ci-primary, currentColor); }
      :where(input,textarea)::placeholder { color: var(--ci-text-muted, currentColor); opacity: 1; }
      :where(select, option) { color: var(--ci-text); background-color: var(--ci-input); }
      :where(h1,h2,h3,h4,p) { margin: 0; }
    `);
    sheets = [base];
    for (const style of document.head.querySelectorAll('style')) {
      const css = style.textContent?.trim();
      // Font imports remain on the parent document via teleportStyle.
      if (!css || css.startsWith('@import')) continue;
      const sheet = new Sheet();
      sheet.replaceSync(css);
      sheets.push(sheet);
    }
  }
  root.adoptedStyleSheets = sheets;
  return root;
}

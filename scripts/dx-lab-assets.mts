import { createRequire } from 'node:module';

const toolchainRequire = createRequire(new URL('../../../Toolchain/package.json', import.meta.url));
const { Parser } = createRequire(toolchainRequire.resolve('html-loader'))('htmlparser2');

export function extractEmbeddedAssets(html: string) {
  let embeddedScript: string | null = null;
  const styles: string[] = [];
  let activeTag: 'script' | 'style' | null = null;

  // HTML raw-text rules keep tag strings inside bundled JavaScript out of the stylesheet list.
  const parser = new Parser({
    onopentag(name: string, attributes: Record<string, string>) {
      if (name === 'style') {
        activeTag = 'style';
        styles.push('');
      } else if (name === 'script' && !Object.hasOwn(attributes, 'src') && embeddedScript === null) {
        activeTag = 'script';
        embeddedScript = '';
      }
    },
    ontext(text: string) {
      if (activeTag === 'style') styles[styles.length - 1] += text;
      else if (activeTag === 'script') embeddedScript += text;
    },
    onclosetag(name: string) {
      if (name === activeTag) activeTag = null;
    },
  });
  parser.end(html);

  return {
    embeddedScript: embeddedScript ?? '',
    embeddedStyles: styles.join('\n'),
  };
}

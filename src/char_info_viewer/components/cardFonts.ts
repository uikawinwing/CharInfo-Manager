import sans from './normalFonts/sans.woff2?url';
import serif from './normalFonts/serif.woff2?url';
import sirenSerif from './illustrated/dx/themes/fonts/siren-serif.woff2?url';
import venusSans from './illustrated/dx/themes/fonts/venus-sans.woff2?url';
import venusSerif from './illustrated/dx/themes/fonts/venus-serif.woff2?url';
import { assetSources } from './assetSources';

const groups = {
  normal: [['CI Normal Sans', sans, '100 900'], ['CI Normal Serif', serif, '700']],
  venus: [['Venus Serif', venusSerif, '200 900'], ['Venus Sans', venusSans, '100 900']],
  seren: [['Siren Serif', sirenSerif, '200 900']],
} as const;

type FontGroup = keyof typeof groups | 'quote';
type Registration = { users: number; dispose: () => void };
const documents = new WeakMap<Document, Map<FontGroup, Registration>>();

function register(host: Document, group: FontGroup): () => void {
  if (group === 'quote') {
    const link = host.createElement('link');
    link.rel = 'stylesheet';
    link.href = 'https://fontsapi.zeoseven.com/293/main/result.css';
    link.referrerPolicy = 'no-referrer';
    host.head.append(link);
    return () => link.remove();
  }
  const Face = host.defaultView?.FontFace ?? FontFace;
  const faces = groups[group].map(([name, url, weight]) => {
    const sources = assetSources(url).map(src => `url("${src}") format("woff2")`).join(', ');
    return new Face(name, sources, { weight, display: 'swap' });
  });
  for (const face of faces) host.fonts.add(face);
  return () => {
    for (const face of faces) host.fonts.delete(face);
  };
}

// Cards live in the host document or the editor iframe. Let the browser fetch only used faces.
export function useCardFonts(host: Document, group: FontGroup) {
  let fonts = documents.get(host);
  if (!fonts) {
    fonts = new Map();
    documents.set(host, fonts);
  }
  const entry = fonts.get(group) ?? { users: 0, dispose: register(host, group) };
  fonts.set(group, entry);
  entry.users++;
  return () => {
    if (--entry.users === 0) {
      entry.dispose();
      fonts.delete(group);
    }
  };
}

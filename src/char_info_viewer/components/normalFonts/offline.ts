import sans from './sans.woff2?url';
import serif from './serif.woff2?url';

// A Tavern Helper script runs in an iframe, but its cards live in the chat document.
const registrations = new WeakMap<Document, { faces: FontFace[]; users: number }>();

export function useNormalFonts(host: Document) {
  let registration = registrations.get(host);
  if (!registration) {
    const faces = [
      new FontFace('CI Normal Sans', `url("${sans}")`, { weight: '100 900', display: 'swap' }),
      new FontFace('CI Normal Serif', `url("${serif}")`, { weight: '700', display: 'swap' }),
    ];
    for (const face of faces) host.fonts.add(face);
    registration = { faces, users: 0 };
    registrations.set(host, registration);
  }
  registration.users++;
  return () => {
    if (--registration.users > 0) return;
    for (const face of registration.faces) host.fonts.delete(face);
    registrations.delete(host);
  };
}

import type { InjectionKey, Ref } from 'vue';
import corners from './corners.svg?url';
import flourish from './flourish.svg?url';
import { hexToRgb, normalizeCustomHexColor, resolveTheme } from '../../../../services/themeService';

export const astraSampling: InjectionKey<Readonly<Ref<boolean>>> = Symbol('astraSampling');
export const astraFrame: InjectionKey<(canvas: HTMLCanvasElement | null) => void> = Symbol('astraFrame');

// Use the edges for the setting and the full image for the contrasting fabric/metal colour.
// Ignore grey shadows, white highlights and transparent padding when voting on hue.
export function sampleArtwork(canvas: HTMLCanvasElement) {
  const { width, height } = canvas;
  let pixels: Uint8ClampedArray | undefined;
  try {
    pixels = canvas.getContext('2d')?.getImageData(0, 0, width, height).data;
  } catch (error) {
    // A remote portrait may display normally without allowing canvas reads.
    if (typeof error === 'object' && error && 'name' in error && error.name === 'SecurityError') return null;
    throw error;
  }
  if (!pixels) return null;
  const scene = Array<number>(24).fill(0);
  const detail = scene.slice();
  const shadows = scene.slice();
  let light = 0;
  let count = 0;
  for (let i = 0; i < pixels.length; i += 4) {
    if (pixels[i + 3] < 128) continue;
    const r = pixels[i],
      g = pixels[i + 1],
      b = pixels[i + 2];
    const max = Math.max(r, g, b);
    const chroma = max - Math.min(r, g, b);
    light += 0.3 * r + 0.6 * g + 0.1 * b;
    count++;
    if (chroma < 16) continue;
    const hue = max === r ? (g - b) / chroma : max === g ? 2 + (b - r) / chroma : 4 + (r - g) / chroma;
    const bin = (Math.round(hue * 4) + 24) % 24;
    const x = ((i / 4) % width) / width;
    scene[bin] += chroma * chroma * (x < 0.2 || x > 0.8 ? 3 : 1);
    if (max < 155) shadows[bin] += chroma;
    // Discount peach midtones so skin doesn't drown out jewellery and hair highlights.
    else detail[bin] += chroma * (bin < 2 ? 0.25 : 1);
  }
  if (!count) return null;
  const main = scene.indexOf(Math.max(...scene));
  const shadow = shadows.indexOf(Math.max(...shadows));
  const contrasts = detail.map((weight, i) => {
    const distance = Math.abs(main - i);
    return Math.min(distance, 24 - distance) >= 4 ? weight : 0;
  });
  const trim = contrasts.indexOf(Math.max(...contrasts));
  return {
    bright: light / count > 130,
    base: scene[main] ? main * 15 : null,
    shadow: shadows[shadow] ? shadow * 15 : null,
    trim: contrasts[trim] ? trim * 15 : null,
    wash: `url(${canvas.toDataURL()})`,
  };
}

export type Artwork = ReturnType<typeof sampleArtwork>;

function paint(hue: number, saturation: number, lightness: number) {
  const amplitude = (saturation * Math.min(lightness, 100 - lightness)) / 100;
  const channel = (n: number) => {
    const k = (n + hue / 30) % 12;
    const value = lightness - amplitude * Math.max(-1, Math.min(k - 3, 9 - k, 1));
    return Math.round(value * 2.55)
      .toString(16)
      .padStart(2, '0');
  };
  return `#${channel(0)}${channel(8)}${channel(4)}`;
}

export function artworkStyle(art: Artwork, data: Parameters<typeof resolveTheme>[0]) {
  const palette = resolveTheme(data);
  const base =
    normalizeCustomHexColor(data.custom_racecolor) ?? (art?.base != null ? paint(art.base, 54, 49) : palette.raceHex);
  const trim =
    normalizeCustomHexColor(data.custom_tiercolor) ?? (art?.trim != null ? paint(art.trim, 72, 66) : palette.tierHex);
  // A warm gold shadow often belongs to the same trim. Keep the scene colour in that case.
  const cloth = art?.shadow != null && art.shadow !== art.trim ? paint(art.shadow, 48, 43) : base;
  return {
    '--art-base': base,
    '--art-corners': `url(${corners})`,
    '--art-flourish': `url(${flourish})`,
    '--art-trim': trim,
    '--art-cloth': cloth,
    '--art-wash': art?.wash ?? 'none',
    '--illustrated-race-accent-rgb': hexToRgb(base),
    '--illustrated-tier-accent-rgb': hexToRgb(trim),
  };
}

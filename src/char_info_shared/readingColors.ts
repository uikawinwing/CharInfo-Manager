// WCAG 2.2 relative luminance, with opaque sRGB colours (#RRGGBB).
const channels = (hex: string) => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
function luminance(color: string) {
  const [r, g, b] = channels(color).map(byte => {
    const c = byte / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
export function contrastRatio(first: string, second: string) {
  const a = luminance(first) + 0.05;
  const b = luminance(second) + 0.05;
  return Math.max(a, b) / Math.min(a, b);
}

// Move all three sRGB channels towards the same endpoint, preserving hue.
// Compare rounded output bytes so the colour we actually paint passes the test.
export function readableColor(background: string, preferred: string, target = 4.5) {
  if (contrastRatio(background, preferred) >= target) return preferred;
  const source = channels(preferred);
  const endpoint = contrastRatio(background, '#000000') >= contrastRatio(background, '#FFFFFF') ? 0 : 255;
  const mix = (t: number) => '#' + source.map(c => Math.round(c + (endpoint - c) * t).toString(16).padStart(2, '0')).join('').toUpperCase();
  let low = 0;
  let high = 1;
  for (let i = 0; i < 14; i++) {
    const mid = (low + high) / 2;
    if (contrastRatio(background, mix(mid)) >= target) high = mid;
    else low = mid;
  }
  return mix(high);
}

export function readingColors(background: string, tone?: string, trim?: string) {
  const light = contrastRatio(background, '#000000') >= contrastRatio(background, '#FFFFFF');
  const ink = tone ? readableColor(background, tone) : readableColor(background, light ? '#202433' : '#F5F3EB', 7);
  const accent = readableColor(background, trim ?? ink);
  return {
    light, ink, ratio: contrastRatio(background, ink),
    style: {
      '--pf-background': background,
      '--pf-ink': ink,
      '--pf-secondary': readableColor(background, light ? '#51586A' : '#C3CADD'),
      '--pf-accent': accent,
      '--pf-red': readableColor(background, light ? '#9C2943' : '#FFB4AD'),
      '--pf-green': readableColor(background, light ? '#146443' : '#98E5B3'),
      '--pf-blue': readableColor(background, light ? '#20549B' : '#A6D6FF'),
    },
  };
}

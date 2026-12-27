import portraitCornerSvg from '../../../../../assets/char_info_viewer/materials/floral-corners-all-svg/corner-03.svg?raw';
import nameLeftFlourishSvg from '../../../../../assets/char_info_viewer/materials/ornament-parts-all-svg/01-top-left-flourish.svg?raw';
import nameRightFlourishSvg from '../../../../../assets/char_info_viewer/materials/ornament-parts-all-svg/03-top-right-flourish.svg?raw';
import nameBottomCrestSvg from '../../../../../assets/char_info_viewer/materials/ornament-parts-all-svg/10-lower-divider.svg?raw';

// 维纳丝登神舞台背景。填入 HTTPS 图片直链，留空或加载失败时显示原有渐变。
export const venusDivinityBackgroundUrl: string = '';

function svgToCssUrl(svg: string): string {
  return `url("data:image/svg+xml,${encodeURIComponent(svg).replace(/'/g, '%27').replace(/\(/g, '%28').replace(/\)/g, '%29')}")`;
}

const [cornerX, cornerY, cornerWidth, cornerHeight] = portraitCornerSvg
  .match(/viewBox="([^"]+)"/)![1]
  .split(/\s+/)
  .map(Number);
const coloredCorner = portraitCornerSvg.replaceAll('#100f0d', '#f6d982');
const flipCorner = (scaleX: number, scaleY: number) =>
  svgToCssUrl(
    coloredCorner.replace(
      '<g id="corner-03-paths">',
      `<g transform="translate(${scaleX < 0 ? 2 * cornerX + cornerWidth : 0} ${scaleY < 0 ? 2 * cornerY + cornerHeight : 0}) scale(${scaleX} ${scaleY})">`,
    ),
  );

export const venusPortraitCssVars: Record<string, string> = {
  '--venus-portrait-corner-tl-url': svgToCssUrl(coloredCorner),
  '--venus-portrait-corner-tr-url': flipCorner(-1, 1),
  '--venus-portrait-corner-bl-url': flipCorner(1, -1),
  '--venus-portrait-corner-br-url': flipCorner(-1, -1),
};

export const venusNameFrameCssVars: Record<string, string> = {
  '--venus-name-left-flourish-url': svgToCssUrl(nameLeftFlourishSvg),
  '--venus-name-right-flourish-url': svgToCssUrl(nameRightFlourishSvg),
  '--venus-name-bottom-crest-url': svgToCssUrl(nameBottomCrestSvg),
};

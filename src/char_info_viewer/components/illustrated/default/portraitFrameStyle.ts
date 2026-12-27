import type { PortraitFraming } from '../../../../char_info_shared/portraitFraming';

/** The layout breakpoint belongs to each renderer, just like the default crop. */
export function portraitFrameStyle(frame?: PortraitFraming[string]) {
  if (!frame) return;
  const { base, mobile } = frame;
  return {
    'data-frame-base': base ? '' : undefined,
    'data-frame-mobile': mobile ? '' : undefined,
    style: {
      '--portrait-base-position': base ? `${base.x}% ${base.y}%` : undefined,
      '--portrait-base-fit': base?.fit ? 'contain' : 'cover',
      '--portrait-base-zoom': base?.zoom,
      '--portrait-mobile-position': mobile ? `${mobile.x}% ${mobile.y}%` : undefined,
      '--portrait-mobile-fit': mobile?.fit ? 'contain' : 'cover',
      '--portrait-mobile-zoom': mobile?.zoom,
    },
  };
}

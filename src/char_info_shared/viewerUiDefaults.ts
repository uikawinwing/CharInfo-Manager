export const ILLUSTRATED_CARD_STYLES = ['auto', 'default', 'astra-01', 'astra-01-auto'] as const;
export type IllustratedCardStyle = (typeof ILLUSTRATED_CARD_STYLES)[number];
export const DEFAULT_ILLUSTRATED_CARD_STYLE: IllustratedCardStyle = 'auto';

export const NORMAL_CARD_STYLES = ['legacy', 'folio-01', 'folio-02'] as const;
export type NormalCardStyle = (typeof NORMAL_CARD_STYLES)[number];
export const DEFAULT_NORMAL_CARD_STYLE: NormalCardStyle = 'legacy';
export const DEFAULT_VIEWER_ACTIVE_FLOOR_LIMIT = 6;
export const DEFAULT_VIEWER_EFFECTS_ENABLED = true;
export const DEFAULT_VIEWER_FORCE_MOBILE_LAYOUT = false;
export const DEFAULT_VIEWER_FONT_SIZE_ADJUSTMENT = 0;
export const DEFAULT_VIEWER_DEBUG_ENABLED = false;

export const DEFAULT_VIEWER_COLLAPSE_MODE_ENABLED = false;
export const DEFAULT_VIEWER_ALWAYS_EXPAND_RULES = '';
export const DEFAULT_VIEWER_AUTO_COLLAPSE_RULES = '';
export const DEFAULT_VIEWER_LEVEL_GAP_COLLAPSE_ENABLED = false;
export const DEFAULT_VIEWER_LEVEL_GAP_COLLAPSE_THRESHOLD = 5;

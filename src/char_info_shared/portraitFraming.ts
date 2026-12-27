import { isSupportedRemoteMediaUrl } from './remoteMediaUrl.ts';
import { isLocalMedia } from './localMedia.ts';

/** Alignment within the available crop, in percent. Zoom 1 fills the portrait. */
export type PortraitFrame = { x: number; y: number; zoom: number; fit?: true };

/** Keyed by the original primary URL, independent of gallery order or the loaded mirror. */
export type PortraitFraming = Record<string, { base?: PortraitFrame; mobile?: PortraitFrame }>;

function readFrame(value: unknown): PortraitFrame | undefined {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return;
  const { x, y, zoom, fit } = value as Record<string, unknown>;
  if (
    typeof x === 'number' && x >= 0 && x <= 100 &&
    typeof y === 'number' && y >= 0 && y <= 100 &&
    typeof zoom === 'number' && zoom >= 1 && zoom <= 3
  ) return { x, y, zoom, ...(fit === true ? { fit: true } : {}) };
}

export function readPortraitFraming(value: unknown, preview = false): PortraitFraming | undefined {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return;
  const result: PortraitFraming = {};
  for (const [source, settings] of Object.entries(value)) {
    const url = source.trim();
    if (/<%|%>/.test(url) || !(isSupportedRemoteMediaUrl(url) || (preview && isLocalMedia(url)))) continue;
    if (!settings || typeof settings !== 'object' || Array.isArray(settings)) continue;
    const base = readFrame(settings.base);
    const mobile = readFrame(settings.mobile);
    if (base || mobile) result[url] = { ...(base ? { base } : {}), ...(mobile ? { mobile } : {}) };
  }
  return Object.keys(result).length ? result : undefined;
}

import { matchCharacterProfile } from '../char_info_shared/characterName.ts';
import { isSupportedRemoteImageUrl } from '../char_info_shared/remoteMediaUrl.ts';
import { prioritizeImageSources } from '../char_info_viewer/services/imageSourcePriority.ts';
import { resolveRemoteGalleryPresentation } from '../char_info_viewer/services/remoteGalleryService.ts';
import type { SpeechBlock } from '../char_info_viewer/runtime/speechMessage';
import type { CharInfoUiSettings } from './runtimeSettings';

function record(value: unknown): Record<string, unknown> {
  return value && typeof value === 'object' && !Array.isArray(value) ? (value as Record<string, unknown>) : {};
}
function images(values: unknown[]) {
  return values.filter((v): v is string => typeof v === 'string' && isSupportedRemoteImageUrl(v));
}

export function speechAssets(block: SpeechBlock, chat: Record<string, unknown>, settings: CharInfoUiSettings) {
  const match = matchCharacterProfile(block.name, record(record(chat.char_info).profiles));
  const profile = match.kind === 'matched' ? record(match.profile) : {};
  const key = match.kind === 'matched' ? match.key : block.name;
  const avatars = record(record(record(chat.status).externalAvatars).partners);
  const avatar = record(avatars[block.name] ?? avatars[key]).url;
  const color = profile.role_color ?? profile.custom_racecolor;
  const theme = profile.thought_theme;
  const priorities = settings.imageSourcePriorityEnabled ? settings.imageSourcePriority : [];
  const local = Array.isArray(profile.gallery) ? profile.gallery : [];
  return {
    color: typeof color === 'string' && /^#[0-9a-f]{6}$/i.test(color) ? color : '',
    theme: theme === 'mist' || theme === 'paper' || theme === 'sea' ? theme : settings.thoughtTheme,
    async sources() {
      const remote = profile.gallery_pack_url
        ? await resolveRemoteGalleryPresentation(profile.gallery_pack_url).catch(error => {
            console.warn('[CharInfo] 对白远程图库读取失败，使用本地图片。', error);
            return null;
          })
        : null;
      const expressions: string[][] = [];
      const ordinary: string[] = [];
      const fallback: string[] = [];
      for (const item of [...(remote?.gallery ?? []), ...local]) {
        const image = record(item);
        const title = String(image.title ?? '')
          .replace(/\.(?:webp|png|jpe?g|gif|avif|apng)$/i, '')
          .trim();
        const urls = prioritizeImageSources(
          images([image.thumbnail, ...(Array.isArray(image.sources) ? image.sources : [])]),
          priorities,
        );
        if (!urls.length) continue;
        const mood = title.replace(/^表情\s*[:：]\s*/, '').trim();
        if (block.mood && mood === block.mood) expressions.push(urls);
        else if (mood === '通用') ordinary.push(...urls);
        else if (
          title === '主立绘' &&
          image.viewer_visible !== false &&
          image.viewerVisible !== false &&
          !fallback.length
        )
          fallback.push(...urls);
      }
      // A re-render of the same line should keep the same expression.
      const seed = Array.from(block.text).reduce((n, c) => (31 * n + c.charCodeAt(0)) >>> 0, 0);
      const offset = expressions.length ? seed % expressions.length : 0;
      return [
        ...new Set([
          ...expressions.slice(offset).flat(),
          ...expressions.slice(0, offset).flat(),
          ...ordinary,
          ...images([avatar, remote?.avatarUrl, profile.cover_url]),
          ...fallback,
        ]),
      ];
    },
  };
}

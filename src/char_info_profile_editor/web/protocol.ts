import { normalizeProfile, validateProfile, type CharacterProfile } from '../../char_info_shared/characterProfile';
import type { CharacterData } from '../../char_info_viewer/types';
import type { CharInfoThemeMode } from '../../char_info_shared/managerTheme';

export const EDITOR_PROTOCOL = 'char-info-editor/v1';
export interface EditorSession {
  /** The host can approve an upload before the website publishes any files. */
  uploadPreflight?: true;
  profile: CharacterProfile;
  target: string;
  chat?: CharacterData;
  themeMode: CharInfoThemeMode;
  fontSizeAdjustment: number;
  debugEnabled: boolean;
  forceMobileLayout: boolean;
  blocked: boolean;
  migration: boolean;
}

export function readProfile(input: unknown): CharacterProfile {
  if (!input || typeof input !== 'object') throw new Error('无法识别角色档案。');
  const p = input as CharacterProfile;
  if (![p.characterName, p.avatarUrl, p.coverUrl, p.raceColor, p.tierColor, p.entranceQuote].every(x => typeof x === 'string') ||
      !Array.isArray(p.gallery) || !p.gallery.every(item => item && typeof item.title === 'string' &&
        Array.isArray(item.sources) && item.sources.every(x => typeof x === 'string'))) throw new Error('角色档案格式不完整。');
  const errors = validateProfile(p);
  if (errors.length) throw new Error(errors[0]);
  const normalized = normalizeProfile(p);
  const problems = validateProfile(normalized);
  if (problems.length) throw new Error(problems[0]);
  return normalized;
}

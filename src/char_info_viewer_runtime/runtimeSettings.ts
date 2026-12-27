import { z } from 'zod';
import type { ImgbedSite } from '../char_info_shared/imgbedSite';

import { CHAR_INFO_THEME_MODES, DEFAULT_CHAR_INFO_THEME_MODE, type CharInfoThemeMode } from '../char_info_shared/managerTheme.ts';
import {
  DEFAULT_NORMAL_CARD_STYLE,
  NORMAL_CARD_STYLES,
  type NormalCardStyle,
  DEFAULT_VIEWER_ACTIVE_FLOOR_LIMIT,
  DEFAULT_VIEWER_ALWAYS_EXPAND_RULES,
  DEFAULT_VIEWER_AUTO_COLLAPSE_RULES,
  DEFAULT_VIEWER_COLLAPSE_MODE_ENABLED,
  DEFAULT_VIEWER_DEBUG_ENABLED,
  DEFAULT_VIEWER_EFFECTS_ENABLED,
  DEFAULT_VIEWER_FONT_SIZE_ADJUSTMENT,
  DEFAULT_VIEWER_FORCE_MOBILE_LAYOUT,
  DEFAULT_VIEWER_LEVEL_GAP_COLLAPSE_ENABLED,
  DEFAULT_VIEWER_LEVEL_GAP_COLLAPSE_THRESHOLD,
} from '../char_info_shared/viewerUiDefaults.ts';
import { normalizeImageSourcePriority } from '../char_info_viewer/services/imageSourcePriority.ts';
import { COLLAPSE_CONDITIONS, type CollapseRuleSource } from '../char_info_viewer/services/characterCollapse.ts';
import { PORTRAIT_PROVIDERS, type PortraitProviderId } from './portraitProvider.ts';
import { DEFAULT_PORTRAIT_REWRITE_INSTRUCTIONS, LEGACY_PORTRAIT_REWRITE_INSTRUCTIONS } from './portraitPrompt.ts';
import { PortraitOptionsSchema, type PortraitOptions } from './portraitSettings.ts';

export const DEFAULT_ACTIVE_FLOOR_LIMIT = DEFAULT_VIEWER_ACTIVE_FLOOR_LIMIT;
export const MIN_ACTIVE_FLOOR_LIMIT = 0;
export const MAX_ACTIVE_FLOOR_LIMIT = 20;
export const DEFAULT_MAX_CARDS_PER_MESSAGE = 0;
export const MIN_MAX_CARDS_PER_MESSAGE = 0;
export const MAX_MAX_CARDS_PER_MESSAGE = 20;
export const DEFAULT_IMAGE_SOURCE_PRIORITY = ['files.catbox.moe', 'i.ibb.co'];
export const DEFAULT_COLLAPSE_LEVEL_GAP = DEFAULT_VIEWER_LEVEL_GAP_COLLAPSE_THRESHOLD;
export const MIN_COLLAPSE_LEVEL_GAP = 1;
export const MAX_COLLAPSE_LEVEL_GAP = 99;
export const DEFAULT_FONT_SIZE_ADJUSTMENT = DEFAULT_VIEWER_FONT_SIZE_ADJUSTMENT;
export const MIN_FONT_SIZE_ADJUSTMENT = -1;
export const MAX_FONT_SIZE_ADJUSTMENT = 4;

export type CharInfoUiSettings = {
  dialogueMode: 'off' | 'images' | 'all';
  subtextMode: 'click' | 'always' | 'hidden';
  thoughtEnabled: boolean;
  thoughtTheme: 'paper' | 'mist' | 'sea';
  activeFloorLimit: number;
  maxCardsPerMessage: number;
  unlimitedCardsPerMessage: boolean;
  effectsEnabled: boolean;
  imgbedSite: ImgbedSite;
  forceMobileLayout: boolean;
  activityDisplay: 'inline' | 'popup';
  normalCardStyle: NormalCardStyle;
  themeMode: CharInfoThemeMode;
  fontSizeAdjustment: number;
  debugEnabled: boolean;
  collapseModeEnabled: boolean;
  alwaysExpandRules: CollapseRuleSource;
  autoCollapseRules: CollapseRuleSource;
  levelGapCollapseEnabled: boolean;
  levelGapCollapseThreshold: number;
  imageSourcePriorityEnabled: boolean;
  imageSourcePriority: string[];
  portraitProvider: PortraitProviderId;
  autoGeneratePortraits: boolean;
  portraitRewriteInstructions: string;
  portraitOptions: PortraitOptions;
  autoUpdateEnabled: boolean;
};

export type CharInfoFloatingButtonPosition = {
  left: number;
  top: number;
};

const DEFAULT_SETTINGS: CharInfoUiSettings = {
  dialogueMode: 'off',
  subtextMode: 'click',
  thoughtEnabled: false,
  thoughtTheme: 'paper',
  activeFloorLimit: DEFAULT_ACTIVE_FLOOR_LIMIT,
  maxCardsPerMessage: DEFAULT_MAX_CARDS_PER_MESSAGE,
  unlimitedCardsPerMessage: true,
  effectsEnabled: DEFAULT_VIEWER_EFFECTS_ENABLED,
  imgbedSite: 'production',
  forceMobileLayout: DEFAULT_VIEWER_FORCE_MOBILE_LAYOUT,
  activityDisplay: 'inline',
  normalCardStyle: DEFAULT_NORMAL_CARD_STYLE,
  themeMode: DEFAULT_CHAR_INFO_THEME_MODE,
  fontSizeAdjustment: DEFAULT_FONT_SIZE_ADJUSTMENT,
  debugEnabled: DEFAULT_VIEWER_DEBUG_ENABLED,
  collapseModeEnabled: DEFAULT_VIEWER_COLLAPSE_MODE_ENABLED,
  alwaysExpandRules: DEFAULT_VIEWER_ALWAYS_EXPAND_RULES,
  autoCollapseRules: DEFAULT_VIEWER_AUTO_COLLAPSE_RULES,
  levelGapCollapseEnabled: DEFAULT_VIEWER_LEVEL_GAP_COLLAPSE_ENABLED,
  levelGapCollapseThreshold: DEFAULT_COLLAPSE_LEVEL_GAP,
  imageSourcePriorityEnabled: false,
  imageSourcePriority: [...DEFAULT_IMAGE_SOURCE_PRIORITY],
  portraitProvider: 'none',
  autoGeneratePortraits: false,
  portraitRewriteInstructions: DEFAULT_PORTRAIT_REWRITE_INSTRUCTIONS,
  portraitOptions: PortraitOptionsSchema.parse(undefined),
  autoUpdateEnabled: false,
};

const CollapseRuleSchema = z.union([
  z.string(),
  z.array(z.object({ path: z.string(), condition: z.enum(COLLAPSE_CONDITIONS), value: z.string() })),
]);

const SettingsSchema = z
  .object({
    dialogueMode: z.enum(['off', 'images', 'all']).catch(DEFAULT_SETTINGS.dialogueMode),
    subtextMode: z.enum(['click', 'always', 'hidden']).catch(DEFAULT_SETTINGS.subtextMode),
    thoughtEnabled: z.boolean().catch(DEFAULT_SETTINGS.thoughtEnabled),
    thoughtTheme: z.enum(['paper', 'mist', 'sea']).catch(DEFAULT_SETTINGS.thoughtTheme),
    activeFloorLimit: z.coerce
      .number()
      .int()
      .min(MIN_ACTIVE_FLOOR_LIMIT)
      .max(MAX_ACTIVE_FLOOR_LIMIT)
      .catch(DEFAULT_SETTINGS.activeFloorLimit),
    maxCardsPerMessage: z.coerce
      .number()
      .int()
      .min(MIN_MAX_CARDS_PER_MESSAGE)
      .max(MAX_MAX_CARDS_PER_MESSAGE)
      .catch(DEFAULT_SETTINGS.maxCardsPerMessage),
    unlimitedCardsPerMessage: z.boolean().catch(DEFAULT_SETTINGS.unlimitedCardsPerMessage),
    effectsEnabled: z.boolean().catch(DEFAULT_SETTINGS.effectsEnabled),
    imgbedSite: z.enum(['production', 'staging']).catch(DEFAULT_SETTINGS.imgbedSite),
    forceMobileLayout: z.boolean().catch(DEFAULT_SETTINGS.forceMobileLayout),
    activityDisplay: z.enum(['inline', 'popup']).catch(DEFAULT_SETTINGS.activityDisplay),
    normalCardStyle: z.enum(NORMAL_CARD_STYLES).catch(DEFAULT_SETTINGS.normalCardStyle),
    themeMode: z.enum(CHAR_INFO_THEME_MODES).catch(DEFAULT_SETTINGS.themeMode),
    fontSizeAdjustment: z.coerce
      .number()
      .int()
      .min(MIN_FONT_SIZE_ADJUSTMENT)
      .max(MAX_FONT_SIZE_ADJUSTMENT)
      .catch(DEFAULT_SETTINGS.fontSizeAdjustment),
    debugEnabled: z.boolean().catch(DEFAULT_SETTINGS.debugEnabled),
    collapseModeEnabled: z.boolean().catch(DEFAULT_SETTINGS.collapseModeEnabled),
    alwaysExpandRules: CollapseRuleSchema.catch(DEFAULT_SETTINGS.alwaysExpandRules),
    autoCollapseRules: CollapseRuleSchema.catch(DEFAULT_SETTINGS.autoCollapseRules),
    levelGapCollapseEnabled: z.boolean().catch(DEFAULT_SETTINGS.levelGapCollapseEnabled),
    levelGapCollapseThreshold: z.coerce
      .number()
      .int()
      .min(MIN_COLLAPSE_LEVEL_GAP)
      .max(MAX_COLLAPSE_LEVEL_GAP)
      .catch(DEFAULT_SETTINGS.levelGapCollapseThreshold),
    imageSourcePriorityEnabled: z.boolean().catch(DEFAULT_SETTINGS.imageSourcePriorityEnabled),
    imageSourcePriority: z
      .unknown()
      .default([...DEFAULT_SETTINGS.imageSourcePriority])
      .transform(normalizeImageSourcePriority)
      .catch([...DEFAULT_SETTINGS.imageSourcePriority]),
    portraitProvider: z.enum(PORTRAIT_PROVIDERS).catch(DEFAULT_SETTINGS.portraitProvider),
    autoGeneratePortraits: z.boolean().catch(DEFAULT_SETTINGS.autoGeneratePortraits),
    portraitRewriteInstructions: z.string().trim().min(1).catch(DEFAULT_SETTINGS.portraitRewriteInstructions)
      .transform(value => LEGACY_PORTRAIT_REWRITE_INSTRUCTIONS.includes(value) ? DEFAULT_SETTINGS.portraitRewriteInstructions : value),
    portraitOptions: PortraitOptionsSchema.catch(DEFAULT_SETTINGS.portraitOptions),
    autoUpdateEnabled: z.boolean().catch(DEFAULT_SETTINGS.autoUpdateEnabled),
  })
  .prefault(DEFAULT_SETTINGS);

const FloatingButtonPositionSchema = z.object({
  left: z.number().finite(),
  top: z.number().finite(),
});

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function normalizeRuntimeSettings(value: unknown): CharInfoUiSettings {
  const source = isRecord(value) ? value : {};
  const normalized = SettingsSchema.parse(source);
  if (source.unlimitedCardsPerMessage === true) normalized.maxCardsPerMessage = 0;
  normalized.unlimitedCardsPerMessage = normalized.maxCardsPerMessage === 0;

  // 旧版本只保存优先级列表。迁移时保持其原有启用行为；全新设置默认关闭，避免改变图片顺序。
  if (
    !Object.prototype.hasOwnProperty.call(source, 'imageSourcePriorityEnabled') &&
    Object.prototype.hasOwnProperty.call(source, 'imageSourcePriority')
  ) {
    normalized.imageSourcePriorityEnabled = normalized.imageSourcePriority.length > 0;
  }

  return {
    ...normalized,
    imageSourcePriority: [...normalized.imageSourcePriority],
  };
}

export function readRuntimeSettings(scriptVariables: unknown): CharInfoUiSettings {
  if (!isRecord(scriptVariables)) return defaultRuntimeSettings();
  const namespace = isRecord(scriptVariables.char_info_runtime) ? scriptVariables.char_info_runtime : {};
  const settings = isRecord(namespace.settings) ? namespace.settings : {};
  return normalizeRuntimeSettings({
    ...settings,
    autoUpdateEnabled: settings.autoUpdateConsentVersion === 1 && settings.autoUpdateEnabled === true,
  });
}

export function mergeRuntimeSettings(scriptVariables: unknown, settings: unknown): Record<string, unknown> {
  const root = isRecord(scriptVariables) ? { ...scriptVariables } : {};
  const namespace = isRecord(root.char_info_runtime) ? { ...root.char_info_runtime } : {};
  const persisted = normalizeRuntimeSettings(settings);
  persisted.portraitOptions = { ...persisted.portraitOptions, apiKey: '' };
  return {
    ...root,
    char_info_runtime: {
      ...namespace,
      settings: { ...persisted, autoUpdateConsentVersion: 1 },
    },
  };
}

export function readRuntimeFloatingButtonPosition(scriptVariables: unknown): CharInfoFloatingButtonPosition | null {
  if (!isRecord(scriptVariables)) return null;
  const namespace = isRecord(scriptVariables.char_info_runtime) ? scriptVariables.char_info_runtime : {};
  const result = FloatingButtonPositionSchema.safeParse(namespace.floatingButtonPosition);
  return result.success ? result.data : null;
}

export function mergeRuntimeFloatingButtonPosition(
  scriptVariables: unknown,
  position: CharInfoFloatingButtonPosition,
): Record<string, unknown> {
  const root = isRecord(scriptVariables) ? { ...scriptVariables } : {};
  const namespace = isRecord(root.char_info_runtime) ? { ...root.char_info_runtime } : {};
  return {
    ...root,
    char_info_runtime: {
      ...namespace,
      floatingButtonPosition: FloatingButtonPositionSchema.parse(position),
    },
  };
}

export function defaultRuntimeSettings(): CharInfoUiSettings {
  return {
    ...DEFAULT_SETTINGS,
    imageSourcePriority: [...DEFAULT_SETTINGS.imageSourcePriority],
    portraitOptions: { ...DEFAULT_SETTINGS.portraitOptions },
  };
}

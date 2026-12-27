import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { DEFAULT_PORTRAIT_REWRITE_INSTRUCTIONS, LEGACY_PORTRAIT_REWRITE_INSTRUCTIONS } from '../../src/char_info_viewer_runtime/portraitPrompt.ts';

import {
  defaultRuntimeSettings,
  mergeRuntimeFloatingButtonPosition,
  mergeRuntimeSettings,
  normalizeRuntimeSettings,
  readRuntimeFloatingButtonPosition,
  readRuntimeSettings,
} from '../../src/char_info_viewer_runtime/runtimeSettings.ts';

test('运行时设置使用稳定默认值并修复越界输入', () => {
  assert.equal(normalizeRuntimeSettings({ activeFloorLimit: 0 }).activeFloorLimit, 0);
  assert.equal(normalizeRuntimeSettings({ maxCardsPerMessage: 7 }).maxCardsPerMessage, 7);
  assert.equal(normalizeRuntimeSettings({ maxCardsPerMessage: 4, unlimitedCardsPerMessage: true }).maxCardsPerMessage, 0);
  assert.equal(normalizeRuntimeSettings({ portraitProvider: 'chatu8' }).portraitProvider, 'none');
  for (const previousDefault of LEGACY_PORTRAIT_REWRITE_INSTRUCTIONS) {
    assert.equal(
      normalizeRuntimeSettings({ portraitRewriteInstructions: previousDefault }).portraitRewriteInstructions,
      DEFAULT_PORTRAIT_REWRITE_INSTRUCTIONS,
    );
  }
  assert.deepEqual(defaultRuntimeSettings(), {
    dialogueMode: 'off',
    subtextMode: 'click',
    thoughtEnabled: false,
    thoughtTheme: 'paper',
    activeFloorLimit: 6,
    maxCardsPerMessage: 0,
    unlimitedCardsPerMessage: true,
    effectsEnabled: true,
    forceMobileLayout: false,
    imgbedSite: 'production',
    activityDisplay: 'inline',
    normalCardStyle: 'legacy',
    themeMode: 'dark',
    fontSizeAdjustment: 0,
    debugEnabled: false,
    collapseModeEnabled: false,
    alwaysExpandRules: '',
    autoCollapseRules: '',
    levelGapCollapseEnabled: false,
    levelGapCollapseThreshold: 5,
    imageSourcePriorityEnabled: false,
    imageSourcePriority: ['files.catbox.moe', 'i.ibb.co'],
    portraitProvider: 'none',
    autoGeneratePortraits: false,
    portraitRewriteInstructions: DEFAULT_PORTRAIT_REWRITE_INSTRUCTIONS,
    portraitOptions: defaultRuntimeSettings().portraitOptions,
    autoUpdateEnabled: false,
  });
  assert.deepEqual(
    normalizeRuntimeSettings({
      activeFloorLimit: 99,
      effectsEnabled: 'false',
    }),
    {
      dialogueMode: 'off',
      subtextMode: 'click',
      thoughtEnabled: false,
      thoughtTheme: 'paper',
      activeFloorLimit: 6,
      maxCardsPerMessage: 0,
      unlimitedCardsPerMessage: true,
      effectsEnabled: true,
      forceMobileLayout: false,
      imgbedSite: 'production',
      activityDisplay: 'inline',
      normalCardStyle: 'legacy',
      themeMode: 'dark',
      fontSizeAdjustment: 0,
      debugEnabled: false,
      collapseModeEnabled: false,
      alwaysExpandRules: '',
      autoCollapseRules: '',
      levelGapCollapseEnabled: false,
      levelGapCollapseThreshold: 5,
      imageSourcePriorityEnabled: false,
      imageSourcePriority: ['files.catbox.moe', 'i.ibb.co'],
      portraitProvider: 'none',
      autoGeneratePortraits: false,
      portraitRewriteInstructions: DEFAULT_PORTRAIT_REWRITE_INSTRUCTIONS,
      portraitOptions: defaultRuntimeSettings().portraitOptions,
      autoUpdateEnabled: false,
    },
  );
  assert.deepEqual(
    normalizeRuntimeSettings({
      activeFloorLimit: '12',
      effectsEnabled: false,
      themeMode: 'light',
    }),
    {
      dialogueMode: 'off',
      subtextMode: 'click',
      thoughtEnabled: false,
      thoughtTheme: 'paper',
      activeFloorLimit: 12,
      maxCardsPerMessage: 0,
      unlimitedCardsPerMessage: true,
      effectsEnabled: false,
      forceMobileLayout: false,
      imgbedSite: 'production',
      activityDisplay: 'inline',
      normalCardStyle: 'legacy',
      themeMode: 'light',
      fontSizeAdjustment: 0,
      debugEnabled: false,
      collapseModeEnabled: false,
      alwaysExpandRules: '',
      autoCollapseRules: '',
      levelGapCollapseEnabled: false,
      levelGapCollapseThreshold: 5,
      imageSourcePriorityEnabled: false,
      imageSourcePriority: ['files.catbox.moe', 'i.ibb.co'],
      portraitProvider: 'none',
      autoGeneratePortraits: false,
      portraitRewriteInstructions: DEFAULT_PORTRAIT_REWRITE_INSTRUCTIONS,
      portraitOptions: defaultRuntimeSettings().portraitOptions,
      autoUpdateEnabled: false,
    },
  );
});

test('普通角色卡样式兼容旧设置，保留选择并回退未知样式', () => {
  assert.equal(readRuntimeSettings({}).normalCardStyle, 'legacy');
  const saved = mergeRuntimeSettings({}, { normalCardStyle: 'folio-02' });
  assert.equal(readRuntimeSettings(saved).normalCardStyle, 'folio-02');
  assert.equal(normalizeRuntimeSettings({ normalCardStyle: 'unknown' }).normalCardStyle, 'legacy');
});

test('切换界面主题会同步当前运行时 reactive state，避免浅色立即被旧深色状态覆盖', async () => {
  const runtimeSource = await readFile(new URL('../../src/char_info_viewer_runtime/runtime.ts', import.meta.url), 'utf8');

  assert.match(runtimeSource, /state\.settings\.themeMode = nextSettings\.themeMode;/u);
});

test('自动更新默认关闭，旧设置需由用户主动开启后保存', () => {
  assert.equal(defaultRuntimeSettings().autoUpdateEnabled, false);
  assert.equal(normalizeRuntimeSettings({ autoUpdateEnabled: 'false' }).autoUpdateEnabled, false);
  assert.equal(normalizeRuntimeSettings({ autoUpdateEnabled: true }).autoUpdateEnabled, true);
  const original = {
    unrelated: { keep: true },
    char_info_runtime: {
      settings: { effectsEnabled: false, autoUpdateEnabled: true },
      floatingButtonPosition: { left: 18, top: 24 },
    },
  };
  assert.equal(readRuntimeSettings(original).autoUpdateEnabled, false);
  assert.equal(original.char_info_runtime.settings.autoUpdateEnabled, true);

  const optedIn = mergeRuntimeSettings(original, { ...readRuntimeSettings(original), autoUpdateEnabled: true });
  assert.equal(readRuntimeSettings(optedIn).autoUpdateEnabled, true);
  assert.equal(optedIn.char_info_runtime.settings.autoUpdateConsentVersion, 1);
  assert.equal(readRuntimeSettings(optedIn).effectsEnabled, false);
  assert.deepEqual(optedIn.unrelated, original.unrelated);
  assert.deepEqual(optedIn.char_info_runtime.floatingButtonPosition, original.char_info_runtime.floatingButtonPosition);

  const saved = mergeRuntimeSettings(optedIn, { ...readRuntimeSettings(optedIn), autoUpdateEnabled: false });

  assert.equal(readRuntimeSettings(saved).autoUpdateEnabled, false);
  assert.equal(readRuntimeSettings(saved).effectsEnabled, false);
  assert.deepEqual(saved.unrelated, original.unrelated);
  assert.deepEqual(saved.char_info_runtime.floatingButtonPosition, original.char_info_runtime.floatingButtonPosition);
});

test('文字大小设置可持久化，并限制在安全的角色卡字号范围', async () => {
  assert.equal(normalizeRuntimeSettings({ fontSizeAdjustment: '4' }).fontSizeAdjustment, 4);
  assert.equal(normalizeRuntimeSettings({ fontSizeAdjustment: -1 }).fontSizeAdjustment, -1);
  assert.equal(normalizeRuntimeSettings({ fontSizeAdjustment: 5 }).fontSizeAdjustment, 0);

  const [runtimeSource, runtimeRootSource, viewerSource] = await Promise.all([
    readFile(new URL('../../src/char_info_viewer_runtime/runtime.ts', import.meta.url), 'utf8'),
    readFile(new URL('../../src/char_info_viewer_runtime/RuntimeRoot.vue', import.meta.url), 'utf8'),
    readFile(new URL('../../src/char_info_viewer/App.vue', import.meta.url), 'utf8'),
  ]);
  assert.match(runtimeSource, /state\.settings\.fontSizeAdjustment = nextSettings\.fontSizeAdjustment;/u);
  assert.match(runtimeRootSource, /v-model\.number="fontSizeAdjustmentDraft"/u);
  assert.match(runtimeRootSource, /:font-size-adjustment="state\.settings\.fontSizeAdjustment"/u);
  assert.match(viewerSource, /--ci-font-size-adjust/u);
});

test('悬浮角色按钮位置作为脚本 UI 偏好独立保存', () => {
  const original = {
    unrelated: true,
    char_info_runtime: {
      settings: { activeFloorLimit: 6, effectsEnabled: true },
    },
  };
  const merged = mergeRuntimeFloatingButtonPosition(original, { left: 18, top: 240 });

  assert.deepEqual(readRuntimeFloatingButtonPosition(merged), { left: 18, top: 240 });
  assert.equal(merged.unrelated, true);
  assert.deepEqual(merged.char_info_runtime.settings, original.char_info_runtime.settings);
  assert.equal(
    readRuntimeFloatingButtonPosition({ char_info_runtime: { floatingButtonPosition: { left: 'x' } } }),
    null,
  );
});

test('运行时设置只读写脚本变量命名空间，并保留其他脚本数据', () => {
  const original = {
    unrelated: { keep: true },
    char_info_runtime: {
      cacheVersion: 3,
      settings: {
        activeFloorLimit: 8,
        effectsEnabled: false,
      },
    },
  };

  assert.deepEqual(readRuntimeSettings(original), {
    dialogueMode: 'off',
    subtextMode: 'click',
    thoughtEnabled: false,
    thoughtTheme: 'paper',
    activeFloorLimit: 8,
    maxCardsPerMessage: 0,
    unlimitedCardsPerMessage: true,
    effectsEnabled: false,
    forceMobileLayout: false,
    imgbedSite: 'production',
    activityDisplay: 'inline',
    normalCardStyle: 'legacy',
    themeMode: 'dark',
    fontSizeAdjustment: 0,
    debugEnabled: false,
    collapseModeEnabled: false,
    alwaysExpandRules: '',
    autoCollapseRules: '',
    levelGapCollapseEnabled: false,
    levelGapCollapseThreshold: 5,
    imageSourcePriorityEnabled: false,
    imageSourcePriority: ['files.catbox.moe', 'i.ibb.co'],
    portraitProvider: 'none',
    autoGeneratePortraits: false,
    portraitRewriteInstructions: DEFAULT_PORTRAIT_REWRITE_INSTRUCTIONS,
    portraitOptions: defaultRuntimeSettings().portraitOptions,
    autoUpdateEnabled: false,
  });
  assert.deepEqual(
    mergeRuntimeSettings(original, {
      activeFloorLimit: 4,
      effectsEnabled: true,
      portraitProvider: 'baibai',
      autoGeneratePortraits: true,
      portraitRewriteInstructions: ' Preserve the eye color. ',
    }),
    {
      unrelated: { keep: true },
      char_info_runtime: {
        cacheVersion: 3,
        settings: {
          dialogueMode: 'off',
          subtextMode: 'click',
          thoughtEnabled: false,
          thoughtTheme: 'paper',
          activeFloorLimit: 4,
          maxCardsPerMessage: 0,
          unlimitedCardsPerMessage: true,
          effectsEnabled: true,
          forceMobileLayout: false,
          imgbedSite: 'production',
          activityDisplay: 'inline',
          normalCardStyle: 'legacy',
          themeMode: 'dark',
          fontSizeAdjustment: 0,
          debugEnabled: false,
          collapseModeEnabled: false,
          alwaysExpandRules: '',
          autoCollapseRules: '',
          levelGapCollapseEnabled: false,
          levelGapCollapseThreshold: 5,
          imageSourcePriorityEnabled: false,
          imageSourcePriority: ['files.catbox.moe', 'i.ibb.co'],
          portraitProvider: 'baibai',
          autoGeneratePortraits: true,
          portraitRewriteInstructions: 'Preserve the eye color.',
          portraitOptions: defaultRuntimeSettings().portraitOptions,
          autoUpdateEnabled: false,
          autoUpdateConsentVersion: 1,
        },
      },
    },
  );
});

test('折叠设置会规范化、保存并限制借过一下的等级差', () => {
  const settings = normalizeRuntimeSettings({
    collapseModeEnabled: true,
    alwaysExpandRules: '种族: 精灵',
    autoCollapseRules: '身份: 魔物',
    levelGapCollapseEnabled: true,
    levelGapCollapseThreshold: '8',
  });

  assert.equal(settings.collapseModeEnabled, true);
  assert.equal(settings.alwaysExpandRules, '种族: 精灵');
  assert.equal(settings.autoCollapseRules, '身份: 魔物');
  assert.equal(settings.levelGapCollapseEnabled, true);
  assert.equal(settings.levelGapCollapseThreshold, 8);

  assert.equal(normalizeRuntimeSettings({ levelGapCollapseThreshold: 0 }).levelGapCollapseThreshold, 5);
  assert.equal(normalizeRuntimeSettings({ levelGapCollapseThreshold: 100 }).levelGapCollapseThreshold, 5);

  const merged = mergeRuntimeSettings({}, settings);
  assert.equal(readRuntimeSettings(merged).alwaysExpandRules, '种族: 精灵');
  assert.equal(readRuntimeSettings(merged).autoCollapseRules, '身份: 魔物');
});

test('旧版立绘选择不再生效，仍能读取普通角色卡样式', () => {
  const saved = mergeRuntimeSettings({}, { normalCardStyle: 'folio-02' });
  const settings = normalizeRuntimeSettings({ ...readRuntimeSettings(saved), illustratedCardStyle: 'default' });
  assert.equal(settings.normalCardStyle, 'folio-02');
  assert.equal('illustratedCardStyle' in settings, false);
  assert.equal(normalizeRuntimeSettings({ normalCardStyle: 'folio-01' }).normalCardStyle, 'legacy');
});

test('角色动态默认内嵌，浮窗选择可跨加载保存，未知值回退内嵌', () => {
  assert.equal(readRuntimeSettings({}).activityDisplay, 'inline');
  const saved = mergeRuntimeSettings({}, { activityDisplay: 'popup' });
  assert.equal(readRuntimeSettings(saved).activityDisplay, 'popup');
  assert.equal(normalizeRuntimeSettings({ activityDisplay: 'unknown' }).activityDisplay, 'inline');
});


test('界面四套主题独立保存，旧版深色保持深蓝', () => {
  for (const themeMode of ['light', 'parchment', 'gray', 'dark']) {
    assert.equal(readRuntimeSettings(mergeRuntimeSettings({}, { themeMode })).themeMode, themeMode);
  }
  assert.equal(normalizeRuntimeSettings({ themeMode: 'invalid' }).themeMode, 'dark');
});

test('自定义连接地址可保存，运行中的密钥不会进入可导出的脚本设置', () => {
  const live = defaultRuntimeSettings();
  live.portraitOptions = { ...live.portraitOptions, apiKey: 'fixture-only', apiUrl: 'https://example.test/v1' };
  const stored = mergeRuntimeSettings({}, live);
  assert.equal(JSON.stringify(stored).includes('fixture-only'), false);
  assert.equal(live.portraitOptions.apiKey, 'fixture-only');
  assert.equal(readRuntimeSettings(stored).portraitOptions.apiUrl, live.portraitOptions.apiUrl);
});

test('ImgBed 站点仅接受预设值，脚本设置记住测试站', () => {
  const saved = mergeRuntimeSettings({}, { imgbedSite: 'staging' });
  assert.equal(readRuntimeSettings(saved).imgbedSite, 'staging');
  assert.equal(normalizeRuntimeSettings({ imgbedSite: 'https://example.com' }).imgbedSite, 'production');
});

test('潜台词显示方式独立保存，旧配置默认点击显示', () => {
  assert.equal(normalizeRuntimeSettings({subtextMode:'invalid'}).subtextMode,'click');
  for (const subtextMode of ['click','always','hidden']) {
    const saved=mergeRuntimeSettings({}, {subtextMode,dialogueMode:'images',thoughtEnabled:true});
    assert.equal(readRuntimeSettings(saved).subtextMode,subtextMode);
  }
});

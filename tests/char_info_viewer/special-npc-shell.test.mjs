import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

const shellPath = new URL('../../src/char_info_viewer/components/illustrated/default/IllustratedDefaultSheet.vue', import.meta.url);
const navigationPath = new URL('../../src/char_info_viewer/components/illustrated/default/IllustratedTabNav.vue', import.meta.url);
const itemCardPath = new URL('../../src/char_info_viewer/components/illustrated/default/IllustratedItemCard.vue', import.meta.url);
const profilePanelPath = new URL(
  '../../src/char_info_viewer/components/illustrated/default/IllustratedProfilePanel.vue',
  import.meta.url,
);
const panelPath = new URL('../../src/char_info_viewer/components/illustrated/default/IllustratedCharacterPanel.vue', import.meta.url);
const portraitPanePath = new URL(
  '../../src/char_info_viewer/components/illustrated/default/IllustratedPortraitPane.vue',
  import.meta.url,
);
const defaultDivinityPath = new URL(
  '../../src/char_info_viewer/components/illustrated/default/IllustratedDefaultDivinityPanel.vue',
  import.meta.url,
);
const appPath = new URL('../../src/char_info_viewer/App.vue', import.meta.url);
const controllerPath = new URL(
  '../../src/char_info_viewer/components/illustrated/core/useIllustratedSheetController.ts',
  import.meta.url,
);

test('立绘角色卡 沿用有立绘页面，并将导航作为桌面右侧栏和移动底栏', async () => {
  const [sheet, navigation] = await Promise.all([readFile(shellPath, 'utf8'), readFile(navigationPath, 'utf8')]);
  assert.match(sheet, /:is="navigationModule"[\s\S]*?v-if="specialNpc"[\s\S]*?side-rail/);
  assert.match(sheet, /v-if="specialNpc"[\s\S]*?:show-import-action="!readOnly"/);
  assert.match(sheet, /'is-special-npc': specialNpc/);
  assert.match(navigation, /\.illustrated-tabs\.is-side-rail/);
  assert.match(navigation, /@container char-info-viewer \(min-width: 901px\)/);
  assert.match(navigation, /illustrated-tab-icon/);
  assert.doesNotMatch(navigation, /\b(?:d)?vh\b/);
});

test('立绘角色卡 exposes a reusable visual token contract without changing layout ownership', async () => {
  const [sheet, header, navigation, itemCard, profilePanel, defaultDivinity, portraitPane] = await Promise.all([
    readFile(shellPath, 'utf8'),
    readFile(new URL('../../src/char_info_viewer/components/illustrated/default/IllustratedHeader.vue', import.meta.url), 'utf8'),
    readFile(navigationPath, 'utf8'),
    readFile(itemCardPath, 'utf8'),
    readFile(profilePanelPath, 'utf8'),
    readFile(defaultDivinityPath, 'utf8'),
    readFile(portraitPanePath, 'utf8'),
  ]);

  assert.match(sheet, /--illustrated-soft-accent-rgb:\s*var\(--illustrated-race-accent-rgb\)/);
  assert.match(sheet, /--illustrated-shell-background:\s*var\(--illustrated-bg\)/);
  assert.match(sheet, /\.illustrated-shell\s*\{[\s\S]*?background:\s*var\(--illustrated-shell-background\)/);
  assert.match(portraitPane, /\.illustrated-portrait-pane\s*\{[\s\S]*?background:\s*var\(--illustrated-portrait-pane-background\)/);
  assert.match(sheet, /\.illustrated-data-pane\s*\{[\s\S]*?background:\s*var\(--illustrated-data-pane-background\)/);
  assert.match(sheet, /\.import-action-menu\s*\{[\s\S]*?background:\s*var\(--illustrated-import-menu-background\)/);
  assert.match(header, /\.illustrated-name\s*\{[\s\S]*?color:\s*var\(--illustrated-name-fg\)/);
  assert.match(sheet, /--illustrated-name-fg:\s*var\(--illustrated-fg\)/);
  assert.match(navigation, /\.illustrated-tabs\s*\{[\s\S]*?background:\s*var\(--illustrated-nav-background\)/);
  assert.match(itemCard, /\.illustrated-list-item\s*\{[\s\S]*?background:\s*var\(--illustrated-surface-card\)/);
  assert.match(profilePanel, /\.illustrated-text-block\s*\{[\s\S]*?var\(--illustrated-text-block-background\)/);
  assert.match(defaultDivinity, /\.default-divinity-card\s*\{[\s\S]*?var\(--illustrated-divinity-card-overlay\)/);
});

test('立绘角色卡 按实际容器宽度在 901 到 1200 之间等比缩放，900 以下切换移动布局', async () => {
  const [sheet, app] = await Promise.all([readFile(shellPath, 'utf8'), readFile(appPath, 'utf8')]);
  assert.match(app, /container-name:\s*char-info-viewer/);
  assert.match(sheet, /const DESKTOP_REFERENCE_WIDTH = 1200/);
  assert.match(sheet, /const MOBILE_LAYOUT_BREAKPOINT = 900/);
  assert.match(sheet, /layoutResizeObserver = new ResizeObserver/);
  assert.match(sheet, /availableLayoutWidth\.value \/ DESKTOP_REFERENCE_WIDTH/);
  assert.match(sheet, /'is-scaled-desktop': isScaledDesktop/);
  assert.match(sheet, /\.illustrated-wrapper\.is-scaled-desktop \.illustrated-shell\s*\{[\s\S]*?width:\s*1200px;[\s\S]*?height:\s*800px !important;[\s\S]*?transform:\s*scale\(var\(--illustrated-desktop-scale\)\)/);
  assert.match(sheet, /@container char-info-viewer \(max-width: 900px\)/);
});

test('立绘角色卡 手机卡片使用 2:3 固定比例，技能沿用紧凑但可读的移动排版', async () => {
  const [sheet, itemCard, controller] = await Promise.all([
    readFile(shellPath, 'utf8'),
    readFile(itemCardPath, 'utf8'),
    readFile(controllerPath, 'utf8'),
  ]);
  assert.match(sheet, /\.illustrated-wrapper\.is-special-npc\s*\{[\s\S]*?max-width:\s*min\(100%, 414px\)/);
  assert.match(sheet, /\.illustrated-shell\.is-special-npc\s*\{[\s\S]*?aspect-ratio:\s*2 \/ 3/);
  assert.match(sheet, /:variant="specialNpc \? 'skill' : 'item'"/);
  assert.match(sheet, /v-for="group in groupedSkills"/);
  assert.match(sheet, /^\s+groupedSkills,$/m);
  // 技能分组归 core controller 所有，renderer 不再重复实现规则与分组行为。
  assert.match(
    controller,
    /\{ key: 'active', title: '主动技能', icon: '◆', items: \[\] \}[\s\S]*?\{ key: 'passive', title: '被动技能', icon: '◎', items: \[\] \}[\s\S]*?\{ key: 'other', title: '其他技能', icon: '✦', items: \[\] \}/,
  );
  assert.match(controller, /if \(type\.includes\('主动'\) \|\| type\.includes\('主動'\)\) return 'active'/);
  assert.match(controller, /if \(type\.includes\('被动'\) \|\| type\.includes\('被動'\)\) return 'passive'/);
  assert.match(controller, /const collapsedGroupKeys = ref<string\[\]>\(\[\]\)/);
  assert.match(controller, /function toggleGroup\(key: string\): void/);
  assert.match(sheet, /class="illustrated-group-icon" aria-hidden="true">\{\{ group\.icon \}\}<\/span>/);
  assert.match(sheet, /class="illustrated-section illustrated-skill-group illustrated-group-panel"/);
  assert.match(sheet, /:aria-expanded="!isGroupCollapsed\(`skill:\$\{group\.key\}`\)"/);
  assert.match(sheet, /v-show="!isGroupCollapsed\(`skill:\$\{group\.key\}`\)" class="illustrated-group-body"/);
  assert.match(sheet, /^\s+isGroupCollapsed,$/m);
  assert.match(sheet, /^\s+toggleGroup,$/m);
  assert.doesNotMatch(sheet, /const collapsedGroupKeys = ref<string\[\]>\(\[\]\)/);
  assert.match(sheet, /v-if="hideRedundantDetailTitle" class="illustrated-detail-title-spacer"/);
  assert.match(
    controller,
    /hideRedundantDetailTitle = computed\(\(\) => readSpecialNpc\(\) && !isOverviewTab\.value\)/,
  );
  assert.match(itemCard, /'is-compact-skill': isSkillVariant/);
  assert.match(itemCard, /if \(type\.includes\('主动'\)\) return 'active'/);
  assert.match(itemCard, /if \(type\.includes\('被动'\)\) return 'passive'/);
  assert.match(itemCard, /if \(skillKind\.value === 'active'\) return '◆'/);
  assert.match(itemCard, /if \(skillKind\.value === 'passive'\) return '◎'/);
  assert.doesNotMatch(itemCard, /\[\{\{\s*typeText\s*\}\}\]/);
  assert.match(itemCard, /class="illustrated-list-item-body"/);
});

test('立绘角色卡 档案隐藏属性与资源，持有沿用技能的紧凑行式布局', async () => {
  const [sheet, profilePanel, itemCard] = await Promise.all([
    readFile(shellPath, 'utf8'),
    readFile(profilePanelPath, 'utf8'),
    readFile(itemCardPath, 'utf8'),
  ]);
  assert.match(sheet, /:show-stats="!specialNpc"/);
  assert.match(profilePanel, /v-if="showStats"[\s\S]*?class="illustrated-mobile-profile-stats"/);
  assert.match(profilePanel, /'is-compact-profile': !showStats/);
  assert.equal((sheet.match(/:variant="specialNpc \? 'holding' : 'item'"/g) ?? []).length, 2);
  assert.match(itemCard, /variant\?: 'item' \| 'skill' \| 'holding' \| 'status'/);
  assert.match(itemCard, /'is-compact-holding': isHoldingVariant/);
  assert.match(itemCard, /isCompactVariant = computed\(\(\) => isSkillVariant\.value \|\| isHoldingVariant\.value\)/);
  assert.match(sheet, /class="illustrated-section illustrated-holding-section illustrated-group-panel"/);
  assert.match(sheet, /class="illustrated-group-icon" aria-hidden="true">▣<\/span>/);
  assert.match(sheet, /class="illustrated-group-icon" aria-hidden="true">◈<\/span>/);
  assert.match(sheet, /:aria-expanded="!isGroupCollapsed\('holding:equipment'\)"/);
  assert.match(sheet, /v-show="!isGroupCollapsed\('holding:equipment'\)" class="illustrated-group-body"/);
  assert.match(sheet, /class="illustrated-group-chevron" aria-hidden="true"><\/span>/);
  assert.match(sheet, /\.illustrated-group-panel\.is-collapsed \.illustrated-group-chevron\s*\{[\s\S]*?rotate\(-90deg\)/);
  assert.match(sheet, /\.illustrated-panels\s*\{[\s\S]*?overflow-y:\s*auto/);
});

test('立绘角色卡 手机首页将台词与资料直接叠在立绘渐变上，不保留双层矩形卡', async () => {
  const [sheet, portraitPane] = await Promise.all([readFile(shellPath, 'utf8'), readFile(portraitPanePath, 'utf8')]);
  // 手机首页立绘渐变已抽成 visual token：定义在默认 renderer，消费在 PortraitPane。
  assert.match(
    portraitPane,
    /\.illustrated-shell\.is-special-npc\.is-overview-tab\s+#\{\$root\}::after\s*\{[\s\S]*?background:\s*var\(--illustrated-mobile-portrait-overlay\)/,
  );
  assert.match(
    sheet,
    /--illustrated-mobile-portrait-overlay:\s*linear-gradient\(/,
  );
  assert.match(
    portraitPane,
    /\.illustrated-shell\.is-special-npc\.is-overview-tab\s+#\{\$root\} \.illustrated-mobile-entrance-quote\s*\{[\s\S]*?border:\s*0;[\s\S]*?background:\s*transparent;[\s\S]*?box-shadow:\s*none/,
  );
  assert.match(
    portraitPane,
    /\.illustrated-shell\.is-special-npc\.is-overview-tab\s+#\{\$root\} \.illustrated-mobile-header-overlay\s*\{[\s\S]*?border:\s*var\(--illustrated-mobile-header-border\);[\s\S]*?background:\s*var\(--illustrated-mobile-header-background\);[\s\S]*?box-shadow:\s*var\(--illustrated-mobile-header-shadow\)/,
  );
  assert.match(sheet, /--illustrated-mobile-header-border:\s*0;/);
  assert.match(sheet, /--illustrated-mobile-header-background:\s*transparent;/);
  assert.match(sheet, /--illustrated-mobile-header-shadow:\s*none;/);
  // 手机首页叠层已随立绘视觉一起迁入 PortraitPane，父级只保留跨组件覆盖。
  assert.match(portraitPane, /class="illustrated-mobile-overview-overlay"/);
  assert.match(portraitPane, /class="illustrated-mobile-entrance-quote"/);
  assert.match(portraitPane, /<component :is="headerModule" :vm="vm" compact \/>/);
  assert.match(
    sheet,
    /:deep\(\.illustrated-mobile-header-overlay\s+\.illustrated-name:not\(\.illustrated-name-measure\)\)\s*\{[\s\S]*?order:\s*1/,
  );
  assert.match(
    sheet,
    /\.illustrated-shell\.is-special-npc\.is-overview-tab[\s\S]*?:deep\(\.illustrated-mobile-header-overlay\s+\.illustrated-subtitle\),[\s\S]*?:deep\(\.illustrated-mobile-header-overlay\s+\.illustrated-level-tier\)\s*\{[\s\S]*?display:\s*none/,
  );
});

test('立绘角色卡 手机详情沿用当前立绘静态快照，并把 Save 收进六项底栏右侧操作位', async () => {
  const [sheet, navigation, panel, portraitPane, controller] = await Promise.all([
    readFile(shellPath, 'utf8'),
    readFile(navigationPath, 'utf8'),
    readFile(panelPath, 'utf8'),
    readFile(portraitPanePath, 'utf8'),
    readFile(controllerPath, 'utf8'),
  ]);
  assert.match(sheet, /ref="detailWallpaperCanvas"/);
  assert.match(sheet, /\.illustrated-mobile-detail-wallpaper\s*\{\s*display:\s*none/);
  assert.match(
    sheet,
    /@mixin illustrated-mobile-content[\s\S]*?\.illustrated-mobile-detail-wallpaper\s*\{[\s\S]*?display:\s*block/,
  );
  assert.match(sheet, /context\.drawImage\(source,/);
  assert.match(navigation, /'--ci-tab-count': tabs.length/);
  assert.match(navigation, /grid-template-columns:\s*repeat\(var\(--ci-tab-count\), minmax\(0, 1fr\)\) var\(--ci-save-width, 44px\)/);
  assert.match(
    navigation,
    /\.illustrated-tabs\.is-side-rail \.illustrated-nav-action\s*\{[\s\S]*?position:\s*static;[\s\S]*?border-left:/,
  );
  assert.match(navigation, /\.illustrated-nav-save-button > span:last-child\s*\{[\s\S]*?display:\s*none/);
  assert.match(navigation, /class="illustrated-nav-action"/);
  assert.match(navigation, /class="illustrated-nav-save-button"/);
  assert.match(panel, /class="illustrated-mobile-character-summary"/);
  assert.match(panel, /<dt>生命层级<\/dt>/);
  assert.match(panel, /<dt>职业<\/dt>/);
});

test('立绘角色卡 把装备与背包合并为持有，并把资源集中到第二项角色面板', async () => {
  const [sheet, panel, controller] = await Promise.all([
    readFile(shellPath, 'utf8'),
    readFile(panelPath, 'utf8'),
    readFile(controllerPath, 'utf8'),
  ]);
  assert.match(sheet, /activeSpecialTab === 'holdings'[\s\S]*?vm\.equipments[\s\S]*?vm\.inventorySections/);
  assert.match(
    controller,
    /\{ key: 'overview', label: '首页' \},\s*\{ key: 'characterPanel', label: '面板' \},\s*\.\.\.\(options\.hasActivity \? \[\{ key: 'activity' as const, label: '动态' \}\] : \[\]\),\s*\.\.\.readVm\(\)\.visibleTabs/,
  );
  assert.match(sheet, /:is="overviewModule"[\s\S]*?:resource-boxes="\[\]"/);
  assert.match(sheet, /activeSpecialTab === 'characterPanel'/);
  assert.match(panel, /class="illustrated-radar"/);
  assert.match(panel, /class="illustrated-panel-resources"/);
  assert.match(panel, /v-if="statusEffects\.length > 0"/);
  assert.doesNotMatch(panel, /illustrated-attribute/);
});

test('立绘角色卡 手机登神页使用紧凑分隔行', async () => {
  const [sheet, defaultDivinity] = await Promise.all([
    readFile(shellPath, 'utf8'),
    readFile(defaultDivinityPath, 'utf8'),
  ]);
  assert.match(sheet, /<component[\s\S]*?:is="divinityModule"[\s\S]*?:compact="specialNpc"/);
  assert.match(defaultDivinity, /'is-compact': compact/);
  assert.match(defaultDivinity, /v-if="!compact \|\| vm\.divinityGodTitle \|\| vm\.divinityKingdom" class="default-divinity-hero"/);
  assert.match(defaultDivinity, /<h3 v-if="vm\.divinityGodTitle \|\| !compact">\{\{ vm\.divinityGodTitle \|\| '登神长阶' \}\}<\/h3>/);
  assert.match(defaultDivinity, /class="default-divinity-card"/);
});

test('App 在 立绘角色卡 分支复用有立绘页面，而不是挂载独立空壳', async () => {
  const source = await readFile(appPath, 'utf8');
  assert.match(source, /<IllustratedCharacterSheet[\s\S]*?v-if="shouldShowSpecialNpcLayout && vm"/);
  assert.match(source, /:special-npc="shouldShowSpecialNpcLayout"/);
  assert.doesNotMatch(source, /SpecialNpcShell/);
  assert.match(source, /vm\.value\?\.layoutKind === 'special_npc' && !illustratedFallbackActive\.value/);
  assert.match(source, /'special-npc-viewer-root': shouldShowSpecialNpcLayout/);
  assert.match(source, /\.viewer-root\.special-npc-viewer-root\s*\{\s*min-height:\s*0;/);
});

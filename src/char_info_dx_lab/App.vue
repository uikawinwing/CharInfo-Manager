<template>
  <div
    class="dx-lab"
    @click="showImportMenu = false"
    @keydown.esc="
      showImportMenu = false;
      if (compact) sidebar = false;
    "
  >
    <button v-if="sidebar && compact" class="lab-scrim" aria-label="關閉側欄" @click="sidebar = false" />
    <aside v-show="sidebar" id="lab-library" class="lab-side">
      <header>
        <LabIcon name="layers" />DX Lab<button ref="closePanel" aria-label="收起側欄" @click="sidebar = false">
          <LabIcon :name="compact ? 'close' : 'panel'" />
        </button>
      </header>
      <LabLibrary
        ref="library"
        :theme="theme"
        :stills="stills"
        :canonical="canonical"
        :selected="isFolio ? String(sampleIndex) : fixtureId"
        @select="selectTheme"
        @pick="pickCharacter"
      />
      <KeepAlive
        ><FolioControls
          v-if="isFolio"
          v-model="folioData"
          v-model:format="folioFormat"
          :night="theme === 'folio-02'"
          :index="sampleIndex"
      /></KeepAlive>
      <div v-if="autoStyle" class="lab-auto">
        <label
          >五維<select v-model="widget">
            <option v-for="style in widgets" :key="style">{{ style }}</option>
          </select></label
        >
        <div>
          {{ artwork ? '立繪取色' : '檔案配色' }}
          <i
            v-for="(color, i) in [autoStyle['--art-base'], autoStyle['--art-cloth'], autoStyle['--art-trim']]"
            :key="i"
            :title="['背景', '旗面', '飾線'][i] + ' ' + color"
            :style="{ background: color }"
          />
        </div>
      </div>
      <label v-if="!isFolio || theme === 'folio-02'" class="lab-perf"
        >效能模式<input v-model="performanceMode" role="switch" type="checkbox"
      /></label>
    </aside>
    <header class="lab-bar" :inert="compact && sidebar">
      <button
        v-if="!sidebar || compact"
        ref="showPanel"
        aria-label="開啟側欄"
        aria-controls="lab-library"
        @click="sidebar = true"
      >
        <LabIcon name="panel" />
      </button>
      <nav>
        <button @click="browse(0)">{{ themes.find(t => t.id === theme)?.label }}</button><span>/</span
        ><button @click="browse(1)">{{ isFolio ? folioData.姓名 : current.name.split('（')[0] }}</button>
      </nav>
      <div class="lab-devices">
        <button
          v-for="v in viewports"
          :key="v.id"
          :aria-label="v.label"
          :title="v.label"
          :aria-pressed="viewport === v.id"
          @click="viewport = v.id"
        >
          <LabIcon :name="v.id" />
        </button>
      </div>
      <select v-model="hostMode" aria-label="預覽模式">
        <option value="tavern">SillyTavern</option>
        <option value="single">單卡</option>
        <option v-if="isFolio" value="share">分享排版</option>
      </select>
      <select v-model="scale" aria-label="預覽縮放">
        <option :value="0">適寬</option>
        <option v-for="n in [0.5, 0.75, 1, 1.25, 1.5]" :key="n" :value="n">{{ n * 100 }}%</option>
      </select>
    </header>
    <footer class="lab-status" :inert="compact && sidebar">
      <label
        >外觀<select v-model="appearance" aria-label="預覽外觀">
          <option value="dark">深色</option>
          <option value="light">淺色</option>
          <option value="system">跟隨系統</option>
        </select></label
      >
      <template v-if="tavern"
        ><label v-if="viewport !== 'mobile'"
          >聊天寬度<input v-model.number="chatWidth" type="range" min="30" max="100" />{{ chatWidth }}%</label
        >
        <label v-else
          >手機寬度<input v-model.number="phoneWidth" type="range" min="320" max="480" />{{ phoneWidth }}px</label
        >
        <label><input v-model="showStory" type="checkbox" />遊戲正文</label></template
      >
      <span
        ><template v-if="tavern"
          >{{ viewport === 'mobile' ? phoneWidth : viewportSize.width }} ×
          {{ viewportSize.height }}&ensp;/&ensp;</template
        >內容 {{ contentWidth }} px&ensp;·&ensp;{{ layoutLabel }}&ensp;·&ensp;{{ Math.round(zoom * 100) }}%</span
      >
    </footer>
    <div ref="stage" class="dx-lab-stage" :class="{ 'preview-light': light }" :inert="compact && sidebar">
      <TavernPreview
        ref="host"
        :style="{ zoom }"
        :enabled="tavern"
        :light="light"
        :mobile="viewport === 'mobile'"
        :width="hostWidth"
        :height="viewportSize.height"
        :fixture="isFolio ? 'folio-01' : current.id"
        :show-story="showStory"
        @measure="contentWidth = $event"
      >
        <FolioCard
          v-if="isFolio"
          :key="sharing ? 'share' : 'browse'"
          :night="theme === 'folio-02'"
          :data="folioData"
          :effects-enabled="!performanceMode"
          :light="light"
          :format="folioFormat"
          :sharing="sharing"
          :read-only="!tavern"
          :show-import-menu="showImportMenu"
          v-on="savePreviewEvents"
        >
          <template #paperHeading="{ toggleFold, ...heading }">
            <PaperHeading v-bind="heading" @toggle="toggleFold" />
          </template>
        </FolioCard>
        <IllustratedCharacterSheet
          v-else-if="theme === 'astra-01' || theme === 'astra-01-auto'"
          :key="renderKey"
          :class="{
            'astra-01': sheetProps.specialNpc,
            'astra-auto': autoStyle,
            'astra-day': autoStyle && artwork?.bright,
            'astra-flags': autoStyle && widget === '旗幟',
          }"
          :style="autoStyle"
          v-bind="sheetProps"
          :overrides="sheetProps.specialNpc ? astra01 : undefined"
          v-on="savePreviewEvents"
          @toggle-attribute-formula="toggleAttributeFormula"
          @fallback-to-default="onFallbackToDefault"
        />
        <IllustratedV2Sheet
          v-else
          :key="renderKey"
          v-bind="sheetProps"
          :theme="illustratedTheme"
          :performance-mode="performanceMode"
          v-on="savePreviewEvents"
          @toggle-attribute-formula="toggleAttributeFormula"
          @fallback-to-default="onFallbackToDefault"
        />
      </TavernPreview>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, provide, ref, shallowRef, watch } from 'vue';

import IllustratedCharacterSheet from '@/char_info_viewer/components/illustrated/IllustratedCharacterSheet.vue';
import { astra01 } from '@/char_info_viewer/components/illustrated/default/astra-01';
import {
  artworkStyle,
  astraFrame,
  sampleArtwork,
  type Artwork,
} from '@/char_info_viewer/components/illustrated/default/astra-01/autoPalette';
import IllustratedV2Sheet from '@/char_info_viewer/components/illustrated/dx/IllustratedV2Sheet.vue';
import { dxLabFixtures, dxLabThemes, type LabTheme } from './fixtures';
import LabIcon from './LabIcon.vue';
import LabLibrary from './LabLibrary.vue';
import TavernPreview from './TavernPreview.vue';
import FolioControls from './folio/FolioControls.vue';
import PaperHeading from './folio/PaperHeading.vue';
import FolioCard from '../char_info_viewer/folio/FolioCard.vue';
import { formats, type Format } from '../char_info_viewer/folio/documents';
import { samples, applySampleTier } from './folio/samples';
import irisLoop from './iris_9x16_loop.webm?url';
import venusPalace from './venus-palace.jpeg?url';
import sirenPortrait from './siren.webp?url';
import sirenLoop from './siren_9x16_loop.webm?url';
import venusLoop from './venus_9x16_loop.webm?url';
import irisStill from './iris-still.webp?url';
import lumiHarbour from './lumi-harbour.webp?url';
import lumiLoop from './lumi_9x16_loop.webm?url';
import lumiStill from './lumi-still.webp?url';
import venusStill from './venus-still.webp?url';
import sirenStill from './siren-still.webp?url';
import anastasiaStill from './anastasia-still.webp?url';
import anastasiaNavy from './anastasia-navy.webm?url';
import { normalizePortraitMediaUrlForBrowser } from '@/char_info_viewer/services/imageUrl';
import {
  ATTRIBUTE_KEYS,
  buildAttributeWarningMap,
  getAttributeRawValue,
  splitAttributeFormula,
} from '@/char_info_viewer/services/attributeWarning';
import { buildCharacterViewModel, pickField } from '@/char_info_viewer/services/characterViewModel';
import { resolveCharacterVisualPreview } from '@/char_info_viewer/services/themeService';
import {
  REMOTE_GALLERY_REVALIDATE_MS,
  resolveRemoteGalleryConfig,
} from '@/char_info_viewer/services/remoteGalleryService';
import type { AttributeView } from '@/char_info_viewer/components/illustrated/types';

type ViewportId = 'desktop' | 'narrow' | 'mobile';

const VIEWPORTS: { id: ViewportId; label: string; width: number; height: number; card: number }[] = [
  // Usable browser area in the reference capture, excluding the browser and OS bars.
  { id: 'desktop', label: 'Desktop', width: 2540, height: 1262, card: 1200 },
  { id: 'narrow', label: 'Narrow', width: 1920, height: 1080, card: 1000 },
  { id: 'mobile', label: 'Mobile', width: 390, height: 844, card: 390 },
];

/**
 * 与 App.vue 一致的属性短名表；Lab 走同一条展示链路。
 * 用函数而不是 const 对象，避免 eslint no-import-assign 对冻结对象的误判。
 */
function attributeLabel(key: string): string {
  switch (key) {
    case 'strength':
      return '力量';
    case 'agility':
      return '敏捷';
    case 'constitution':
      return '体质';
    case 'intelligence':
      return '智力';
    case 'spirit':
      return '精神';
    default:
      return key;
  }
}

const previewAstra =
  location.hash === '#astra-01-auto' ? 'astra-01-auto' : location.hash === '#astra-01' ? 'astra-01' : null;
const theme = ref<LabTheme>(
  location.hash === '#folio-02' ? 'folio-02' : location.hash === '#folio-01' ? 'folio-01' : (previewAstra ?? 'iris'),
);
const isFolio = computed(() => theme.value === 'folio-01' || theme.value === 'folio-02');
const illustratedTheme = computed(() => {
  const id = theme.value;
  return id === 'folio-01' || id === 'folio-02' || id === 'astra-01' || id === 'astra-01-auto' ? 'default' : id;
});
const folioData = ref(structuredClone(samples[0]));
const previewOptions = new URLSearchParams(location.search);
const initialAppearance = previewOptions.get('appearance');
const appearance = ref(initialAppearance === 'system' || initialAppearance === 'light' ? initialAppearance : 'dark');
const lightQuery = window.matchMedia('(prefers-color-scheme: light)');
const systemLight = ref(lightQuery.matches);
const light = computed(() => (appearance.value === 'system' ? systemLight.value : appearance.value === 'light'));
function syncSystemLight() {
  systemLight.value = lightQuery.matches;
}
onMounted(() => lightQuery.addEventListener('change', syncSystemLight));
onBeforeUnmount(() => lightQuery.removeEventListener('change', syncSystemLight));
const folioFormat = ref<Format>('auto');
if (isFolio.value) {
  const format = previewOptions.get('format');
  const tier = Number(previewOptions.get('tier'));
  if (format && Object.hasOwn(formats, format)) folioFormat.value = format as Format;
  if (Number.isInteger(tier) && tier >= 1 && tier <= 7) applySampleTier(folioData.value, 0, tier - 1);
}
const widgets = ['旗幟', '星徽'];
const widget = ref(widgets[0]);
const artwork = shallowRef<Artwork>(null);
provide(astraFrame, canvas => {
  artwork.value = canvas && theme.value === 'astra-01-auto' ? sampleArtwork(canvas) : null;
});
const viewport = ref<ViewportId>(window.innerWidth < 640 || previewOptions.has('mobile') ? 'mobile' : 'desktop');
const hostMode = ref<'tavern' | 'single' | 'share'>(isFolio.value && previewOptions.has('share') ? 'share' : 'tavern');
const sharing = computed(() => hostMode.value === 'share' && isFolio.value);
const tavern = computed(() => hostMode.value === 'tavern');
const showStory = ref(true);
const chatWidth = ref(50);
const phoneWidth = ref(Math.max(320, Math.min(390, window.innerWidth)));
const contentWidth = ref(0);
const layoutLabel = computed(() => {
  if (isFolio.value) return contentWidth.value >= 600 ? '桌面排版' : '手機排版';
  if (contentWidth.value > 900) return '桌面排版';
  return theme.value.startsWith('astra-01') && contentWidth.value >= 680 ? '中寬排版' : '手機排版';
});
const host = ref<InstanceType<typeof TavernPreview>>();
const showImportMenu = ref(false);
function simulateImport() {
  showImportMenu.value = false;
  host.value?.previewSave();
}
const savePreviewEvents = {
  toggleImportMenu: () => {
    showImportMenu.value = !showImportMenu.value;
  },
  importMvu: simulateImport,
  importWorldbook: simulateImport,
};
const fixtureId = ref(previewAstra ? 'lumi-full' : 'iris-full');
const fallbackActive = ref(false);
const performanceMode = ref(localStorage.getItem('dx-lab-performance') === 'on');
watch(performanceMode, enabled => localStorage.setItem('dx-lab-performance', enabled ? 'on' : 'off'));
const stills: Record<string, string> = {
  'iris-full': irisStill,
  'lumi-full': lumiStill,
  'venus-full': venusStill,
  'siren-full': sirenStill,
  'anastasia-full': anastasiaStill,
};

const themes = dxLabThemes;
const fixtures = dxLabFixtures;
const viewports = VIEWPORTS;

const current = computed(() => fixtures.find(f => f.id === (isFolio.value ? 'plain' : fixtureId.value)) ?? fixtures[0]);
const viewportSize = computed(() => VIEWPORTS.find(v => v.id === viewport.value) ?? VIEWPORTS[0]);
const hostWidth = computed(() => {
  const size = viewportSize.value;
  if (!tavern.value) return size.card;
  return viewport.value === 'mobile' ? phoneWidth.value : Math.round((size.width * chatWidth.value) / 100);
});

const canonical: Partial<Record<LabTheme, string>> = {
  iris: 'iris-full',
  anastasia: 'anastasia-full',
  venus: 'venus-full',
  seren: 'siren-full',
  lumi: 'lumi-full',
};
const sampleIndex = ref(0);
const library = ref<InstanceType<typeof LabLibrary>>();
const media = window.matchMedia('(max-width: 760px)');
const compact = ref(media.matches),
  sidebar = ref(!media.matches);
function resizeLayout() {
  compact.value = media.matches;
  sidebar.value = !compact.value;
}
const stage = ref<HTMLElement>(),
  available = ref(0),
  scale = ref(0);
const zoom = computed(() => scale.value || Math.min(1, (available.value || hostWidth.value) / hostWidth.value));
const observer = new ResizeObserver(([entry]) => {
  available.value = entry.contentRect.width;
});
onMounted(() => {
  observer.observe(stage.value!);
  media.addEventListener('change', resizeLayout);
});
onBeforeUnmount(() => {
  observer.disconnect();
  media.removeEventListener('change', resizeLayout);
});
const closePanel = ref<HTMLButtonElement>(),
  showPanel = ref<HTMLButtonElement>();
watch(
  sidebar,
  opened => {
    if (compact.value) (opened ? closePanel : showPanel).value?.focus();
  },
  { flush: 'post' },
);
watch([theme, viewport, hostMode, fixtureId, sampleIndex], () => stage.value?.scrollTo(0, 0));

function browse(tab: number) {
  sidebar.value = true;
  library.value?.open(tab);
}
function pickCharacter(id: string) {
  if (isFolio.value) {
    sampleIndex.value = Number(id);
    folioData.value = structuredClone(samples[sampleIndex.value]);
  } else fixtureId.value = id;
  if (compact.value) sidebar.value = false;
}
function selectTheme(nextTheme: LabTheme) {
  if (nextTheme !== 'folio-01' && nextTheme !== 'folio-02' && hostMode.value === 'share') hostMode.value = 'tavern';
  theme.value = nextTheme;
  fixtureId.value = canonical[nextTheme] ?? fixtureId.value;
  if (compact.value) sidebar.value = false;
}

/**
 * 角色真名。
 *
 * `fixture.name` 是 Lab UI 标签（"艾璃丝（完整 specialNpc）"），而
 * `resolveCharacterVisualPreview` 要求 `resolveCharacterName(data) === characterName`。
 * 这里直接从 data 的 `姓名` 取，避免维护第二份名字。
 */
const characterName = computed(() => String(pickField(current.value.data, '姓名') ?? '').trim());

const visualConfig = shallowRef<unknown>();

watch(
  current,
  (fixture, _previous, onCleanup) => {
    const config = fixture.visualConfig;
    visualConfig.value = config;
    if (!config?.gallery_pack_url) return;

    let active = true;
    let refreshTimer: ReturnType<typeof setTimeout> | undefined;
    onCleanup(() => {
      active = false;
      if (refreshTimer !== undefined) clearTimeout(refreshTimer);
    });

    async function syncGallery(): Promise<void> {
      const synced = await resolveRemoteGalleryConfig(config);
      // 切换角色或卸载后，旧请求不能覆盖当前预览，也不再安排刷新。
      if (!active) return;
      visualConfig.value = synced;
      refreshTimer = setTimeout(() => void syncGallery(), REMOTE_GALLERY_REVALIDATE_MS);
    }

    void syncGallery();
  },
  { immediate: true },
);

/**
 * 走**正式** preview chain。
 *
 * specialNpc brand 是 themeService 内部 Symbol，只有
 * `resolveCharacterVisualPreview` 在「姓名匹配 + config 含 viewer image」时才会打上。
 * Lab 不伪造 Symbol、不导出 brand、不改产品逻辑 —— 只提供一份能被正式 resolver
 * 识别的 Lab-only visualConfig（见 fixtures.ts）。
 */
const resolvedData = computed(() =>
  visualConfig.value
    ? resolveCharacterVisualPreview(current.value.data as never, characterName.value, visualConfig.value)
    : (current.value.data as never),
);

/**
 * Lab-only portrait source adapter。
 *
 * 产品的 `buildCharacterViewModel` / `normalizePortraitMediaUrlForBrowser` 故意只接受
 * 正式媒体 URL（https / 本地 gallery），**不要**为了 Lab 允许 data: URL 而放宽产品规则。
 *
 * 保留正式预览链路解析的全部图库和镜像来源，只在每组末尾追加 Lab 的内嵌图。
 * 完全断网 / 图床失败时，现有 portrait controller 仍可自动切换到内嵌图。
 *
 * 这不是业务逻辑，也不复制 fallback 状态机 —— 它只是把 Lab 的 source group 接到
 * 真实 renderer 已经消费的字段上。
 */
const vm = computed(() => {
  const base = buildCharacterViewModel(resolvedData.value, ['local', 'remote']);
  if (base.imageSourceGroups.length === 0) return base;
  const offlineSources = current.value.portraitSources.filter(source => source.startsWith('data:'));
  const id = current.value.id;
  const imageSourceGroups = base.imageSourceGroups
    .map(sources =>
      performanceMode.value
        ? sources.filter(url => normalizePortraitMediaUrlForBrowser(url)?.kind === 'image')
        : sources,
    )
    .filter(sources => sources.length)
    .map(sources => [...sources, ...offlineSources]);
  if (id === 'siren-full') imageSourceGroups[0].unshift(sirenPortrait);
  if (id === 'venus-full') imageSourceGroups.unshift([venusPalace]);
  if (id === 'lumi-full') imageSourceGroups[0].unshift(lumiHarbour);
  if (performanceMode.value) {
    imageSourceGroups.unshift([stills[id]]);
  } else {
    // The first gallery clip is the deck scene. Keep the other gallery entries selectable.
    if (id === 'anastasia-full') imageSourceGroups[0] = [anastasiaNavy, anastasiaStill];
    if (id === 'iris-full') imageSourceGroups.unshift([irisLoop, ...imageSourceGroups[0]]);
    if (id === 'lumi-full') imageSourceGroups.unshift([lumiLoop, lumiStill]);
    if (id === 'venus-full') imageSourceGroups.unshift([venusLoop, venusPalace]);
    if (id === 'siren-full') imageSourceGroups.unshift([sirenLoop, sirenPortrait]);
  }
  const imageUrls = imageSourceGroups.map(sources => sources[0]);

  return {
    ...base,
    imageUrl: imageUrls[0],
    imageUrls,
    imageSourceGroups,
    randomizeInitialImage: false,
  };
});

const formulaVisible = ref<Record<string, boolean>>({});
function toggleAttributeFormula(key: string) {
  formulaVisible.value[key] = !formulaVisible.value[key];
}

const attributes = computed<AttributeView[]>(() => {
  const source = resolvedData.value;
  const attrObj = (pickField(source, '属性', '属性') || {}) as Record<string, unknown>;
  const warningMap = buildAttributeWarningMap(attrObj, pickField(source, '等级'));
  return ATTRIBUTE_KEYS.map(key => {
    const parsed = splitAttributeFormula(getAttributeRawValue(attrObj, key));
    const warning = warningMap[key as keyof typeof warningMap];
    return {
      key,
      short: attributeLabel(key),
      total: parsed.total,
      formula: parsed.formula,
      formulaParts: warning?.formulaPartWarnings || [],
      isTotalAbnormal: !!warning?.isTotalAbnormal,
      hasFormulaWarning: !!warning?.hasFormulaWarning,
      showFormula: !!parsed.formula && !!formulaVisible.value[key],
    };
  });
});

const renderKey = computed(() => `${theme.value}-${viewport.value}-${fixtureId.value}-${fallbackActive.value}`);
watch(renderKey, () => {
  artwork.value = null;
  formulaVisible.value = {};
});

const sheetProps = computed(() => ({
  vm: vm.value,
  attributes: attributes.value,
  savePhase: 'idle' as const,
  showImportMenu: showImportMenu.value,
  readOnly: !tavern.value,
  debugEnabled: false,
  forceMobileLayout: !tavern.value && viewport.value === 'mobile',
  // 由正式 VM 派生，而不是读 fixture 自己的 boolean —— 这样 Lab scenario
  // 与真实 Viewer 不会分叉。
  specialNpc: vm.value.layoutKind === 'special_npc',
}));

const autoStyle = computed(() =>
  theme.value === 'astra-01-auto' && sheetProps.value.specialNpc
    ? artworkStyle(artwork.value, resolvedData.value)
    : undefined,
);

function onFallbackToDefault(): void {
  fallbackActive.value = true;
}

/**
 * 把 editable decoration DOM 注入到**当前生效的** DX surface。
 *
 * 刻意不改 IllustratedV2Sheet 的 public API：Lab 在 mount 之后自行找到
 * `.illustrated-v2-surface` 并挂一个 Lab-only host。theme / viewport / fixture
 * 变化导致 remount 后重新注入。
 */
function injectEditableDecoration(): void {
  const template = document.getElementById('dx-lab-editable-decoration-dom');
  const surface = document.querySelector('.dx-lab-user-design :is(.illustrated-v2-surface, .astra-01)');
  if (!template || !surface) return;

  let host = surface.querySelector<HTMLElement>('.dx-lab-user-decoration-layer');
  if (!host) {
    host = document.createElement('div');
    host.className = 'dx-lab-user-decoration-layer';
    // 装饰层压在 sheet 之上，但不吃交互。
    host.style.position = 'absolute';
    host.style.inset = '0';
    host.style.zIndex = '20';
    host.style.pointerEvents = 'none';
    surface.appendChild(host);
  }
  host.innerHTML = (template as HTMLTemplateElement).innerHTML;
}

onMounted(() => {
  void nextTick(injectEditableDecoration);
});

watch([renderKey, theme, viewport, fixtureId], () => {
  void nextTick(() => {
    // remount 后旧的 host 已随 DOM 丢弃，重新挂一个。
    void nextTick(injectEditableDecoration);
  });
});
</script>

<style>
html,
body {
  margin: 0;
  padding: 0;
  background: #0b0d12;
  color: #e6eaf0;
  font-family: 'Noto Sans SC', 'Microsoft YaHei', system-ui, sans-serif;
}

/*
 * Lab 必须提供与真实 Viewer 相同的 named container。
 *
 * Illustrated 的 desktop / mobile 分支使用
 * `@container char-info-viewer (...)`，如果这里只在 mobile 才声明 container-name，
 * Desktop / Narrow 会永远命不中 desktop side-rail 规则，导航就会错误保持横向。
 */
.dx-lab-user-design {
  container-type: inline-size;
  container-name: char-info-viewer;
  width: 100%;
}
</style>

<style lang="scss" src="./workspace.scss"></style>

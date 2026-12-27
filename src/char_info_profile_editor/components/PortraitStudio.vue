<template>
  <section class="studio" aria-label="角色档案画布" :style="{ '--preview': `${split}fr`, '--tools': `${100 - split}fr` }">
    <div v-if="$slots.welcome" class="welcome-area"><slot name="welcome" /></div>
    <header v-show="!$slots.welcome">
      <div class="data-source">
        <span>{{ sourceLabel }}</span>
        <button type="button" :aria-expanded="inputOpen" title="粘贴 &lt;char_info&gt;，仅用于预览" @click="emit('toggleInput')">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5H6a2 2 0 0 0-2 2v13h16V7a2 2 0 0 0-2-2h-3M9 3h6v4H9zM8 12h8m-8 4h6" /></svg>
          {{ inputOpen ? '收起预览资料' : sourceLabel === '粘贴资料' ? '编辑预览资料' : '粘贴预览资料' }}
        </button>
      </div>
      <div class="devices" role="group" aria-label="预览画幅">
        <button type="button" :aria-pressed="!mobile" @click="mobile = false">
          <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="2" y="4" width="20" height="13" rx="2" /><path d="M12 17v4m-5 0h10"/></svg>电脑
        </button>
        <button type="button" :aria-pressed="mobile" @click="mobile = true">
          <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="6" y="2" width="12" height="20" rx="2" /><path d="M11 18h2"/></svg>手机
        </button>
      </div>
      <span class="size-label">{{ Math.round(scale * 100) }}%</span>
    </header>
    <nav v-show="!$slots.welcome" aria-label="选择立绘">
      <button class="add-art" type="button" aria-label="添加立绘，管理图库" title="打开图库，添加或管理立绘" @click="panel = 'gallery'">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 16l5-5 7 7m-3-3 3-3 6 6M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h7M18 2v8m-4-4h8"/><circle cx="8" cy="7" r="1"/></svg>
        <b>添加立绘</b>
      </button>
      <button
        v-for="(image, index) in images"
        :key="image.sources[0] + ':' + index"
        type="button"
        :aria-pressed="index === selected"
        :title="image.title || `立绘 ${index + 1}`"
        @click="selectImage(index)"
      >
        <img
          v-if="image.thumbnail || preferredStaticImageUrl(image)"
          :src="image.thumbnail || preferredStaticImageUrl(image)"
          loading="lazy"
          alt=""
          referrerpolicy="no-referrer"
          draggable="false"
        />
        <template v-else>
          <video
            v-if="localMediaKind(image.sources[0]) === 'video'"
            :src="image.sources[0]"
            muted
            playsinline
            preload="metadata"
            aria-hidden="true"
          ></video>
          <span class="video-icon">▶</span>
        </template>
        <span>{{ index + 1 }}</span>
      </button>
    </nav>
    <div v-show="!$slots.welcome" ref="stage" class="artboard">
      <div class="canvas-frame" :style="{ width: designWidth * scale + 'px', height: naturalHeight * scale + 'px' }">
        <div
          ref="canvas"
          class="canvas"
          :style="{ width: `${designWidth}px`, transform: `scale(${scale})` }"
          @load.capture="readDefaultPosition"
          @loadeddata.capture="readDefaultPosition"
          @pointerdown.capture="startDrag"
          @pointermove="moveDrag"
          @pointerup="endDrag"
          @pointercancel="cancelDrag"
          @lostpointercapture="cancelDrag"
          @click.capture="editText"
          @dragstart.prevent
        >
          <ViewerApp
            v-if="active"
            :key="selectedImage?.sources[0] || 'empty'"
            :yaml-text="yamlText"
            :preview-data="data"
            :visual-config-override="visual"
            :message-id="-1"
            :force-mobile-layout="mobile"
            :light="light"
            :font-size-adjustment="fontSizeAdjustment"
            embedded
            read-only
            preview-mode
            immediate-preview
          />
        </div>
      </div>
    </div>
    <div
      class="splitter" role="separator" aria-label="调整画布高度" aria-orientation="horizontal" tabindex="0"
      :aria-valuenow="split" :aria-valuemin="23" :aria-valuemax="67"
      @pointerdown="beginSplit" @pointermove="moveSplit" @dblclick="split = 43"
      @keydown.up.prevent="resize(split - 5)" @keydown.down.prevent="resize(split + 5)"
    ></div>
    <aside class="inspector">
      <div class="panel-tabs" role="group" aria-label="编辑工具">
        <button
          v-for="tool in tools"
          :key="tool.id"
          type="button"
          :data-panel="tool.id"
          :aria-pressed="panel === tool.id"
          @click="panel = tool.id"
        >
          <svg viewBox="0 0 24 24" aria-hidden="true"><path :d="tool.icon" /></svg>{{ tool.label }}
        </button>
      </div>
      <div ref="scrollArea" class="properties">
        <slot />
        <section v-show="panel === 'framing'" aria-label="立绘构图">
          <div v-if="!selectedImage" class="empty-art">
            <strong>先添加一张立绘</strong>
            <small>在图库中选择图片或填入图片链接，再回来调整位置和缩放。</small>
            <button class="finish" type="button" @click="panel = 'gallery'">打开图库</button>
          </div>
          <template v-else>
            <div class="heading">
              <strong>立绘构图</strong><button type="button" @click="reset">{{ mobile ? '跟随电脑' : '重置' }}</button>
            </div>
            <small>{{
              mobile ? (settings?.mobile ? '正在调整手机版，电脑构图不受影响。' : '目前跟随电脑。拖动立绘或调整滑块，即可单独设置手机版。') : '直接拖动预览中的立绘，或用下方滑块微调。切换到手机可单独设置构图。'
            }}</small>
            <div class="fit-options" role="group" aria-label="图片显示方式">
              <button type="button" :aria-pressed="!frame.fit" @click="setFrame({ x: 50, y: 50, zoom: 1 })">
                <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 3H3v6m12-6h6v6M3 15v6h6m6 0h6v-6M3 3l6 6m12-6-6 6M3 21l6-6m12 6-6-6"/></svg>填满画面
              </button>
              <button type="button" :aria-pressed="!!frame.fit" @click="setFrame({ x: 50, y: 50, zoom: 1, fit: true })">
                <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="2" y="4" width="20" height="16" rx="2"/><rect x="8" y="7" width="8" height="10" rx="1"/></svg>完整显示
              </button>
            </div>
            <label v-for="axis in axes" :key="axis.key">
              <span>{{ axis.label }}</span
              ><output>{{ Math.round(frame[axis.key] * axis.factor) }}%</output>
              <input
                type="range"
                :aria-label="axis.label"
                :min="axis.min"
                :max="axis.max"
                :step="axis.step"
                :value="frame[axis.key]"
                @input="updateAxis(axis.key, $event)"
              />
            </label>
          </template>
        </section>
      </div>
      <slot name="footer" />
    </aside>
  </section>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import type { CharacterProfile, GalleryImage } from '../../char_info_shared/characterProfile';
import type { PortraitFrame, PortraitFraming } from '../../char_info_shared/portraitFraming';
import { localMediaKind } from '../../char_info_shared/localMedia';
import ViewerApp from '../../char_info_viewer/App.vue';
import type { CharacterData } from '../../char_info_viewer/types';
import { preferredStaticImageUrl } from '../galleryEditor';
import { buildProfileEditorViewerVisualOverride } from '../viewerPreview';

const props = defineProps<{
  active: boolean;
  forceMobile?: boolean;
  sourceLabel: string;
  inputOpen: boolean;
  yamlText: string;
  images: GalleryImage[];
  profile: CharacterProfile;
  data?: CharacterData;
  light: boolean;
  fontSizeAdjustment?: number;
}>();
const emit = defineEmits<{ toggleInput: []; editText: [field: 'name' | 'quote'] }>();
const tools = [
  { id: 'profile', label: '资料', icon: 'M16 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0ZM4 21v-2a5 5 0 0 1 5-5h6a5 5 0 0 1 5 5v2' },
  { id: 'gallery', label: '图库', icon: 'M5 3h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Zm-2 14 5-5 4 4 4-5 5 6M10 8a1.5 1.5 0 1 1-3 0 1.5 1.5 0 1 1 3 0Z' },
  { id: 'framing', label: '构图', icon: 'M6 2v14a2 2 0 0 0 2 2h14M2 6h14a2 2 0 0 1 2 2v14' },
  { id: 'appearance', label: '装扮', icon: 'm10 4 2.4 6.6L19 13l-6.6 2.4L10 22l-2.4-6.6L1 13l6.6-2.4ZM19 2v6m-3-3h6' },
  { id: 'more', label: '更多', icon: 'M5.5 12a1.5 1.5 0 1 1-3 0 1.5 1.5 0 1 1 3 0Zm8 0a1.5 1.5 0 1 1-3 0 1.5 1.5 0 1 1 3 0Zm8 0a1.5 1.5 0 1 1-3 0 1.5 1.5 0 1 1 3 0Z' },
] as const;
const panel = defineModel<(typeof tools)[number]['id']>('panel', { required: true });
const scrollArea = ref<HTMLElement>();
watch(panel, () => {
  if (scrollArea.value) scrollArea.value.scrollTop = 0;
});
const framing = defineModel<PortraitFraming>('framing');
const selectedUrl = ref('');
watch(
  () => props.images.map(image => image.sources[0]),
  (urls, previous) => {
    if (!selectedUrl.value || urls.includes(selectedUrl.value)) return;
    // A successful upload replaces the local URL at the same position.
    const index = previous.indexOf(selectedUrl.value);
    selectedUrl.value = urls[Math.min(index, urls.length - 1)] ?? '';
  },
);
const selected = computed(() =>
  Math.max(
    0,
    props.images.findIndex(item => item.sources[0] === selectedUrl.value),
  ),
);
function selectImage(index: number) {
  selectedUrl.value = props.images[index].sources[0];
  panel.value = 'framing';
}
watch(
  () => props.active,
  active => {
    if (active) fitCanvas();
  },
  { flush: 'post' },
);
const mobile = ref(false);
const split = ref(43);
function resize(value: number) { split.value = Math.max(23, Math.min(67, Math.round(value))); }
let splitStart = 0;
let splitY = 0;
function beginSplit(event: PointerEvent) {
  if (!event.isPrimary || event.button !== 0) return;
  (event.currentTarget as HTMLElement).setPointerCapture(event.pointerId);
  splitStart = split.value;
  splitY = event.clientY;
}
function moveSplit(event: PointerEvent) {
  const handle = event.currentTarget as HTMLElement;
  if (!handle.hasPointerCapture(event.pointerId)) return;
  const height = handle.parentElement!.clientHeight - handle.offsetHeight - handle.parentElement!.querySelector('header')!.offsetHeight;
  resize(splitStart + (event.clientY - splitY) * 100 / height);
}
const stage = ref<HTMLElement>();
const canvas = ref<HTMLElement>();
const designWidth = computed(() => (mobile.value ? 390 : 1200));
const scale = ref(1);
const naturalHeight = ref(0);
const selectedImage = computed(() => props.images[selected.value]);
const source = computed(() => selectedImage.value?.sources[0]?.trim() ?? '');
const settings = computed(() => framing.value?.[source.value]);
const fallback = ref<PortraitFrame>({ x: 50, y: 0, zoom: 1 });
const frame = computed(
  () => (mobile.value ? settings.value?.mobile : undefined) ?? settings.value?.base ?? fallback.value,
);
const visual = computed(() =>
  buildProfileEditorViewerVisualOverride({
    ...props.profile,
    portraitFraming: framing.value,
    remoteGalleryUrl: selectedImage.value ? undefined : props.profile.remoteGalleryUrl,
    gallery: selectedImage.value ? [selectedImage.value] : [],
  }),
);
const axes = [
  { key: 'zoom', label: '缩放', factor: 100, min: 1, max: 3, step: 0.01 },
  { key: 'x', label: '水平位置', factor: 1, min: 0, max: 100, step: 1 },
  { key: 'y', label: '垂直位置', factor: 1, min: 0, max: 100, step: 1 },
] as const;

function setFrame(value?: PortraitFrame) {
  if (!source.value) return;
  const all = { ...framing.value };
  const entry = { ...settings.value };
  const key = mobile.value ? 'mobile' : 'base';
  if (value) entry[key] = value;
  else delete entry[key];
  if (entry.base || entry.mobile) all[source.value] = entry;
  else delete all[source.value];
  framing.value = Object.keys(all).length ? all : undefined;
}
function reset() {
  setFrame();
  requestAnimationFrame(readDefaultPosition);
}
function updateAxis(axis: keyof PortraitFrame, event: Event) {
  setFrame({ ...frame.value, [axis]: (event.target as HTMLInputElement).valueAsNumber });
}
function editText(event: MouseEvent) {
  const target = event.target as Element;
  const field = target.closest('h1, .nameplate')
    ? 'name'
    : target.closest('.illustrated-entrance-quote, .illustrated-mobile-entrance-quote, .pf-quote, .quote')
      ? 'quote'
      : null;
  if (!field) return;
  event.preventDefault();
  event.stopPropagation();
  emit('editText', field);
}
function fitCanvas() {
  if (!stage.value || !canvas.value) return;
  const { clientWidth, clientHeight } = stage.value;
  if (!clientWidth || !clientHeight) return;
  const byWidth = Math.min(clientWidth / designWidth.value, 1);
  const readable = !selectedImage.value && (mobile.value || clientWidth < 600);
  // CSS zoom changes line rounding and can retrigger ResizeObserver on every frame.
  naturalHeight.value = Math.max(1, canvas.value.offsetHeight);
  scale.value = readable ? byWidth : Math.min(byWidth, clientHeight / naturalHeight.value);
}
function readDefaultPosition() {
  if (settings.value?.base || (mobile.value && settings.value?.mobile)) return;
  const media = canvas.value?.querySelector<Media>('[data-portrait-media]');
  if (!media) return;
  const style = media.ownerDocument.defaultView!.getComputedStyle(media);
  const [x, y] = style.objectPosition.split(' ').map(parseFloat);
  if (Number.isFinite(x) && Number.isFinite(y))
    fallback.value = { x, y, zoom: 1, ...(style.objectFit === 'contain' ? { fit: true } : {}) };
}
const observer = new ResizeObserver(() => {
  fitCanvas();
  readDefaultPosition();
});
onMounted(() => {
  mobile.value = props.forceMobile || stage.value!.ownerDocument.defaultView!.matchMedia('(max-width: 900px)').matches;
  observer.observe(stage.value!);
  observer.observe(canvas.value!);
  fitCanvas();
});
onBeforeUnmount(() => observer.disconnect());
watch(() => props.forceMobile, value => { mobile.value = !!value; });
watch([mobile, selected], fitCanvas, { flush: 'post' });

type Media = HTMLImageElement | HTMLVideoElement;
let drag:
  | {
      pointer: number;
      media: Media;
      x: number;
      y: number;
      dx: number;
      dy: number;
      start: PortraitFrame;
      next: PortraitFrame;
    }
  | undefined;
function startDrag(event: PointerEvent) {
  if ((event.target as Element).closest('.nameplate')) {
    editText(event);
    return;
  }
  const media = (event.target as Element).closest<Media>('[data-portrait-media]');
  if (!media || !event.isPrimary || event.button !== 0 || !canvas.value) return;
  if (!selectedImage.value) return;
  panel.value = 'framing';
  const width = 'videoWidth' in media ? media.videoWidth : media.naturalWidth;
  const height = 'videoHeight' in media ? media.videoHeight : media.naturalHeight;
  if (!width || !height) return;
  const box = media.getBoundingClientRect();
  const start = frame.value;
  // Signed travel also accounts for empty space when the whole image fits.
  const ratio = (start.fit ? Math.min : Math.max)(box.width / width, box.height / height);
  drag = {
    media,
    pointer: event.pointerId,
    x: event.clientX,
    y: event.clientY,
    start,
    next: start,
    dx: width * ratio - box.width / start.zoom,
    dy: height * ratio - box.height / start.zoom,
  };
  event.preventDefault();
  canvas.value.setPointerCapture(event.pointerId);
}
function moveDrag(event: PointerEvent) {
  if (!drag || drag.pointer !== event.pointerId) return;
  const { start, dx, dy, x, y, media } = drag;
  const move = (origin: number, delta: number, travel: number) =>
    Math.abs(travel) < 1 ? origin : Math.max(0, Math.min(100, Math.round(origin - (delta * 100) / travel)));
  drag.next = { ...start, x: move(start.x, event.clientX - x, dx), y: move(start.y, event.clientY - y, dy) };
  media.style.objectPosition = media.style.transformOrigin = `${drag.next.x}% ${drag.next.y}%`;
}
function endDrag(event: PointerEvent) {
  if (!drag || drag.pointer !== event.pointerId) return;
  const { next, start } = drag;
  cancelDrag();
  if (next.x !== start.x || next.y !== start.y) setFrame(next);
}
function cancelDrag() {
  if (!drag) return;
  const { media } = drag;
  media.style.removeProperty('object-position');
  media.style.removeProperty('transform-origin');
  drag = undefined;
}
</script>

<style scoped lang="scss">
.studio {
  min-height: 0;
  min-width: 0;
  display: grid;
  grid-template-columns: 92px minmax(0, 1fr) clamp(400px, 31%, 510px);
  grid-template-rows: auto minmax(0, 1fr);
  background: var(--bg);
  color: var(--text);
  outline: none;
  font-size: 16px;
}
.welcome-area {
  grid-area: 1 / 1 / 3 / 3;
  min-width: 0;
  min-height: 0;
  overflow: auto;
  overscroll-behavior: contain;
}
svg {
  width: 18px;
  height: 18px;
  flex-shrink: 0;
  fill: none;
  stroke: currentColor;
  stroke-width: 1.8;
  stroke-linecap: round;
  stroke-linejoin: round;
}
.fit-options {
  display: flex;
  gap: 6px;
  margin-top: 14px;
}
.fit-options button {
  flex: 1;
  padding: 6px 3px;
  font-size: 14px;
}
.fit-options button,
.panel-tabs button,
header button {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
}
.fit-options button[aria-pressed='true'] {
  border-color: var(--primary);
  box-shadow: inset 0 0 0 1px var(--primary);
}
.heading button {
  min-height: 34px;
  padding: 4px 10px;
  color: var(--primary);
  font-size: 14px;
  background: transparent;
  border-color: transparent;
}
header,
.heading,
.devices {
  display: flex;
  gap: 8px;
  align-items: center;
  justify-content: space-between;
}
header {
  grid-column: 2;
  padding: 7px 14px;
  border-bottom: 1px solid var(--border);
}
.devices {
  gap: 2px;
  padding: 3px;
  border-radius: 9px;
  background: var(--surface);
}
.devices button {
  min-height: 34px;
  border: 0;
  border-radius: 6px;
  color: var(--text-secondary);
  padding: 4px 12px;
  font-size: 14px;
}
.devices button:not([aria-pressed='true']):not(:hover) { background: transparent; }
.devices button[aria-pressed='true'] {
  background: var(--primary-soft);
  color: var(--primary);
  font-weight: 700;
}
nav {
  grid-row: 1 / 3;
  grid-column: 1;
  overflow: auto;
  padding: 14px 12px;
  background: var(--surface);
  border-right: 1px solid var(--border);
}
button,
input,
textarea {
  font: inherit;
  color: inherit;
  border: 1px solid var(--border-strong);
  border-radius: 8px;
  background: var(--surface-raised);
  padding: 8px 12px;
  min-height: 40px;
}
button {
  cursor: pointer;
}
button:hover,
button[aria-pressed='true'] {
  border-color: var(--primary);
  color: var(--primary);
  background: var(--primary-soft);
}
button.finish {
  background: var(--primary);
  color: var(--ci-on-primary);
  font-weight: bold;
}
nav button {
  display: block;
  position: relative;
  width: 100%;
  aspect-ratio: 3/4;
  margin-bottom: 12px;
  padding: 0;
  overflow: hidden;
}
nav button[aria-pressed='true'] {
  outline: 2px solid var(--primary);
  outline-offset: 2px;
}
nav img,
nav video {
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: top;
  display: block;
}
nav span {
  position: absolute;
  left: 4px;
  bottom: 4px;
  border-radius: 4px;
  background: #000b;
  color: white;
  padding: 2px 6px;
  font-size: 13px;
}
.artboard {
  grid-column: 2;
  grid-row: 2;
  min-width: 0;
  min-height: 0;
  margin: 14px;
  display: grid;
  place-items: center;
  background: radial-gradient(var(--border) 1px, transparent 1px) center / 18px 18px;
  overflow: auto;
  align-items: safe center;
  overscroll-behavior: contain;
  scrollbar-width: thin;
}
.canvas-frame {
  grid-area: 1 / 1;
  overflow: clip;
}
.canvas {
  display: flow-root;
  transform-origin: top left;
}
.canvas :deep([data-portrait-media]) {
  cursor: grab;
  touch-action: none;
  user-select: none;
}
.canvas :deep([data-portrait-media]:active) {
  cursor: grabbing;
}
.canvas
  :deep(:is(h1, .nameplate, .illustrated-entrance-quote, .illustrated-mobile-entrance-quote, .pf-quote, .quote):hover) {
  cursor: text;
  outline: 2px dashed var(--primary);
}
label {
  display: grid;
  grid-template-columns: 1fr auto;
  margin-top: 18px;
  align-items: center;
  gap: 6px;
}
input,
textarea {
  width: 100%;
  min-width: 0;
  grid-column: 1 / -1;
  background: var(--ci-input);
}
textarea {
  resize: vertical;
}
input[type='range'] {
  margin: 0;
  padding: 0;
  min-height: 28px;
  accent-color: var(--primary);
  cursor: pointer;
}
output {
  color: var(--primary);
  font-variant-numeric: tabular-nums;
}
small {
  display: block;
  margin-top: 8px;
  line-height: 1.55;
  font-size: 14px;
  color: var(--text-secondary);
}

.inspector {
  grid-column: 3;
  grid-row: 1 / 3;
  display: grid;
  grid-template-rows: auto minmax(0, 1fr) auto;
  min-height: 0;
  min-width: 0;
  border-left: 1px solid var(--border);
  background: var(--surface);
}
.properties {
  overflow: auto;
  overscroll-behavior: contain;
  min-width: 0;
  padding: 16px;
  scrollbar-gutter: stable;
}
.panel-tabs {
  display: grid;
  grid-template-columns: repeat(5, minmax(0, 1fr));
  padding: 0 6px;
  gap: 2px;
  border-bottom: 1px solid var(--border);
}
.panel-tabs button {
  background: transparent;
  color: var(--text-muted);
  border: 0;
  border-radius: 0;
  padding: 6px 2px;
  min-height: 54px;
  font-size: 15px;
  font-weight: 600;
}
.panel-tabs button:hover { color: var(--text); background: var(--surface-raised); }
.panel-tabs button[aria-pressed='true'] {
  box-shadow: inset 0 -3px var(--primary);
  color: var(--primary);
}
.data-source {
  display: flex;
  align-items: center;
  gap: 10px;
}
.data-source button {
  padding: 4px 6px;
  min-height: 34px;
  border-color: transparent;
  color: var(--text-secondary);
  background: transparent;
}
.data-source button:is(:hover, [aria-expanded='true']) { color: var(--primary); background: var(--primary-soft); }
@media (min-width: 901px) and (max-width: 1100px), (max-width: 540px) {
  .data-source span, .size-label { display: none; }
  .data-source button { padding-inline: 5px; font-size: 13px; }
  .devices { gap: 4px; }
}
.data-source,
.size-label {
  color: var(--text-secondary);
  font-size: 14px;
}
nav .add-art {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 6px;
  font-size: 13px;
  aspect-ratio: auto;
  height: 74px;
  background: transparent;
  border: 1px dashed var(--border-strong);
  color: var(--primary);
}
nav .add-art svg { width: 23px; height: 23px; }
nav .add-art:hover { border-color: var(--primary); background: var(--primary-soft); }
.video-icon {
  inset: 0;
  display: grid;
  place-items: center;
}
.empty-art {
  display: grid;
  gap: 8px;
  justify-items: start;
}
.empty-art small { margin: 0 0 8px; }
@media (max-width: 370px) {
  .devices button svg, .panel-tabs button svg { display: none; }
  .data-source button svg { display: none; }
}
.splitter { display: none; }
@media (max-width: 900px) {
  .splitter {
    display: grid;
    place-items: center;
    height: 23px;
    grid-row: 3;
    grid-column: 1 / -1;
    background: var(--surface);
    cursor: ns-resize;
    touch-action: none;
  }
  .splitter::before { content: ''; width: 44px; height: 4px; border-radius: 6px; background: var(--text-muted); }
  .splitter:focus-visible { outline: 2px solid var(--primary); outline-offset: -2px; }
  .studio {
    grid-template-columns: 58px minmax(0, 1fr);
    grid-template-rows: auto minmax(0, var(--preview)) auto minmax(0, var(--tools));
  }
  header {
    grid-column: 1 / -1;
    padding: 4px 12px;
    font-size: 14px;
  }
  .devices button {
    min-height: 34px;
    padding: 4px 8px;
  }
  nav {
    grid-row: 2;
    padding: 7px;
  }
  nav button {
    margin-bottom: 8px;
  }
  nav .add-art { font-size: 12px; height: 76px; gap: 3px; }
  nav .add-art b { width: 2em; line-height: 1.25; }
  nav .add-art svg { width: 18px; height: 18px; }
  .artboard {
    margin: 7px;
  }
  .inspector {
    grid-column: 1 / -1;
    grid-row: 4;
    border: 0;
    border-top: 1px solid var(--border);
  }
  .properties {
    padding: 12px;
    scrollbar-gutter: auto;
  }
  .panel-tabs {
    padding: 0 4px;
  }
  .panel-tabs button {
    min-height: 44px;
    gap: 4px;
    font-size: 14px;
  }
  label {
    margin-top: 10px;
  }
}
@media (max-width: 600px) and (max-height: 520px) {
  .studio { grid-template-rows: auto 0 0 minmax(0, 1fr); }
  .artboard, nav, .splitter { display: none; }
  .studio:has(.welcome-area) .inspector { display:none; }
  .welcome-area { grid-area:1 / 1 / -1 / -1; }
}
@media (min-width: 601px) and (max-height: 520px) and (orientation: landscape) {
  .splitter { display: none; }
  .studio {
    grid-template-columns: 52px minmax(0, 1fr) minmax(320px, 44%);
    grid-template-rows: auto minmax(0, 1fr);
  }
  .inspector {
    grid-column: 3;
    grid-row: 1 / 3;
  }
  header {
    grid-column: 1 / 3;
  }
  .devices button svg, .data-source button svg { display: none; }
  .devices button { padding-inline: 5px; }
  .data-source,
  .size-label {
    font-size: 12px;
  }
}
</style>

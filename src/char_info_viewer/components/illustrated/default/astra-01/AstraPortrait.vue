<template>
  <aside
    class="astra-art"
    :class="{ 'is-wide': ratio >= 1.22, 'is-square': ratio >= 0.84 && ratio < 1.22, 'is-expanded': expanded }"
    :style="{ '--art-ratio': ratio }"
    :data-force-mobile="forceMobileLayout || undefined"
    @keydown.esc="expanded = false"
  >
    <canvas ref="backdrop" width="40" height="40" aria-hidden="true" />
    <div v-if="portrait.portraitLoadFailed.value" class="failure" role="status">
      <strong>立绘无法加载</strong>
      <button type="button" @click="portrait.retryPortraitLoad">重试</button>
      <button type="button" @click="$emit('fallbackToDefault')">切换到默认版</button>
    </div>
    <template v-else>
      <span v-if="!portrait.portraitLoaded.value" role="status">立绘载入中</span>
      <video
        v-if="portrait.isVideoPortrait.value"
        ref="media"
        :key="url + (sampleRemote ? '-cors' : '')"
        :crossorigin="sampleRemote ? 'anonymous' : undefined"
        :src="url"
        data-portrait-media
        v-bind="framing"
        :aria-label="vm.nameText"
        muted
        autoplay
        loop
        playsinline
        @loadeddata="loaded"
        @error="mediaFailed"
      />
      <img
        v-else
        ref="media"
        :key="url + (sampleRemote ? '-cors' : '')"
        :crossorigin="sampleRemote ? 'anonymous' : undefined"
        :src="url"
        data-portrait-media
        v-bind="framing"
        :alt="vm.nameText"
        decoding="async"
        referrerpolicy="no-referrer"
        @load="loaded"
        @error="mediaFailed"
      />
    </template>
    <div v-if="isOverviewTab" class="tools">
      <div v-if="portrait.hasMultiplePortraits.value" class="pages">
        <button type="button" aria-label="上一张立绘" @click="portrait.switchPortrait(-1)">
          <svg viewBox="0 0 24 24"><path d="m15 5-7 7 7 7" /></svg>
        </button>
        <span aria-live="polite"
          >{{ String(portrait.activePortraitIndex.value + 1).padStart(2, '0') }} <i>/</i>
          {{ String(vm.imageUrls.length).padStart(2, '0') }}</span
        >
        <button type="button" aria-label="下一张立绘" @click="portrait.switchPortrait(1)">
          <svg viewBox="0 0 24 24"><path d="m9 5 7 7-7 7" /></svg>
        </button>
      </div>
      <button
        type="button"
        :aria-label="expanded ? '收起立绘' : '查看完整立绘'"
        :aria-pressed="expanded"
        @click="expanded = !expanded"
      >
        <svg viewBox="0 0 24 24">
          <path :d="expanded ? 'M9 3v6H3m12-6v6h6M3 15h6v6m6 0v-6h6' : 'M3 9V3h6m6 0h6v6M3 15v6h6m6 0h6v-6'" />
        </svg>
      </button>
    </div>
  </aside>
</template>
<script setup lang="ts">
import { computed, inject, ref, watch, type Component } from 'vue';
import { portraitFrameStyle } from '../portraitFrameStyle';
import { astraFrame, astraSampling } from './autoPalette';
import type { CharacterViewModel } from '../../../../services/characterViewModel';
import type { IllustratedPortraitController } from '../../core/useIllustratedPortrait';
const props = defineProps<{
  vm: CharacterViewModel;
  portrait: IllustratedPortraitController;
  isOverviewTab: boolean;
  forceMobileLayout: boolean;
  headerModule: Component;
}>();
defineEmits<{ fallbackToDefault: []; openEntranceQuote: [event: Event] }>();
const media = ref<HTMLImageElement | HTMLVideoElement>();
const backdrop = ref<HTMLCanvasElement>();
const url = computed(() => props.portrait.portraitMediaUrl.value);
const onFrame = inject(astraFrame, null);
const sampling = inject(astraSampling, null);
const displayOnly = ref(false);
const sampleRemote = computed(() => sampling?.value && !displayOnly.value && /^https?:/i.test(url.value));
watch(url, () => {
  displayOnly.value = false;
  onFrame?.(null);
});
function mediaFailed() {
  // An image server may permit display without allowing canvas reads.
  if (sampleRemote.value) displayOnly.value = true;
  else props.portrait.onPortraitLoadError();
}
const expanded = ref(false);
const framing = computed(() => expanded.value ? undefined : portraitFrameStyle(props.vm.portraitFrames?.[props.portrait.activePortraitIndex.value]));
const ratio = ref(0.66);
function captureCurrentFrame() {
  const source = media.value;
  if (!source) return null;
  const [width, height] =
    'videoWidth' in source
      ? [source.videoWidth, source.videoHeight]
      : [source.naturalWidth, source.naturalHeight];
  return width && height ? { source, width, height } : null;
}
function loaded() {
  props.portrait.onPortraitLoaded();
  const frame = captureCurrentFrame();
  if (!frame) return;
  ratio.value = frame.width / frame.height;
  // One tiny, static colour wash fills spare space without a second playing video.
  const canvas = backdrop.value;
  if (!canvas) return;
  // Reset origin cleanliness when switching back from a cross-origin image.
  canvas.width = 40;
  canvas.getContext('2d')?.drawImage(frame.source, 0, 0, 40, 40);
  onFrame?.(canvas);
}
defineExpose({ captureCurrentFrame });
</script>
<style scoped lang="scss">
@use '../portraitFrame';
.astra-art {
  position: relative;
  isolation: isolate;
  overflow: hidden;
  display: grid;
  place-items: center;
  min-height: 0;
  background: #0a1022;
  color: #fff3cf;
}
canvas,
img,
video {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: 50% 28%;
}
canvas {
  filter: blur(22px);
  transform: scale(1.22);
  opacity: 0.55;
  z-index: -1;
}
.is-wide,
.is-square,
.is-expanded {
  img,
  video {
    object-fit: contain;
    object-position: center;
  }
}
.astra-art:after {
  content: '';
  position: absolute;
  inset: 10px;
  pointer-events: none;
  border: 1px solid #ffe4a759;
  outline: 1px solid #15173326;
  outline-offset: 1px;
  background:
    linear-gradient(90deg, #f8d89a 24px, transparent 24px calc(100% - 24px), #f8d89a 0) top/100% 1px no-repeat,
    linear-gradient(90deg, #f8d89a 24px, transparent 24px calc(100% - 24px), #f8d89a 0) bottom/100% 1px no-repeat;
}
.tools {
  position: absolute;
  bottom: 21px;
  right: 21px;
  left: 21px;
  display: flex;
  justify-content: flex-end;
  align-items: center;
  gap: 8px;
}
.pages,
.tools > button,
.failure button {
  background: #0b1228d9;
  border: 1px solid #ebd4a371;
  border-radius: 5px;
}
.pages,
.failure {
  display: flex;
  align-items: center;
  gap: 4px;
}
@container char-info-viewer (max-width: 900px) {
  .astra-art:not(.is-expanded, .is-wide, .is-square) :is(img, video) {
    object-position: 50% 19%;
  }
  .tools {
    bottom: 13px;
    left: 13px;
    right: 13px;
  }
  .pages {
    font-size: 13px;
    gap: 0;
  }
  .pages,
  .tools > button {
    background: #0b1227a6;
  }
  button {
    min-height: 35px;
    min-width: 36px;
  }
  .astra-art:after {
    inset: 6px;
  }
}
button {
  display: grid;
  place-items: center;
  cursor: pointer;
  min-width: 39px;
  min-height: 39px;
  color: inherit;
  background: none;
  border: none;
}
button:hover {
  color: white;
  background: #414a67;
}
svg {
  width: 19px;
  fill: none;
  stroke: currentColor;
  stroke-width: 1.6;
}
.pages {
  margin-right: auto;
  font:
    16px Georgia,
    serif;
  letter-spacing: 0.05em;
}
i {
  color: #d2b783;
  margin: 0 4px;
}
.failure {
  flex-direction: column;
  gap: 12px;
}
@container char-info-viewer (width < 680px) {
  .astra-art:not(.is-expanded) {
    &.is-wide,
    &.is-square {
      canvas {
        opacity: 1;
        filter: blur(14px);
      }
      img,
      video {
        height: 89cqw;
        object-fit: cover;
        object-position: center top;
        mask-image: linear-gradient(#000 62%, transparent 100%);
      }
    }
    &.is-square :is(img, video) {
      height: 125cqw;
    }
    &::after {
      display: none;
    }
    .tools,
    .pages {
      position: absolute;
      inset: 0;
      pointer-events: none;
      background: none;
      border: 0;
    }
    .pages {
      justify-content: space-between;
      bottom: auto;
      height: 84cqw;
    }
    &.is-wide .pages {
      height: 55cqw;
    }
    .pages span,
    .tools > button {
      position: absolute;
      top: 9px;
      color: #fff5dc;
      background: #09122573;
      border: 1px solid #ffefcc44;
      border-radius: 50px;
    }
    .pages span {
      left: 10px;
      font:
        13px/24px Georgia,
        serif;
      padding: 0 9px;
    }
    .tools > button {
      right: 9px;
      min-width: 34px;
      min-height: 34px;
    }
    button {
      pointer-events: auto;
      background: none;
      color: white;
      filter: drop-shadow(0 1px 3px #060817);
    }
    .pages button {
      min-height: 48px;
      padding: 0;
      background: radial-gradient(ellipse closest-side, #070d244d, transparent);
    }
    .pages svg {
      width: 24px;
    }
  }
}
.astra-art:not(.is-expanded) {
  @include portraitFrame.apply(base);
  @container char-info-viewer (max-width: 900px) {
    @include portraitFrame.apply(mobile);
  }
  &[data-force-mobile] {
    @include portraitFrame.apply(mobile);
  }
}
</style>

<script setup lang="ts">
import { computed, ref, onBeforeUnmount } from 'vue';
import { portraitFrameStyle } from './portraitFrameStyle';
import type { CharacterViewModel } from '../../../services/characterViewModel';
import { useIllustratedPortrait } from '../core/useIllustratedPortrait';

const props = defineProps<{ vm: CharacterViewModel; debugEnabled: boolean }>();
defineEmits<{ fallbackToDefault: [] }>();
const {
  activePortraitIndex,
  portraitMediaUrl,
  isVideoPortrait,
  portraitLoadFailed,
  portraitLoaded,
  hasMultiplePortraits,
  switchPortrait,
  onPortraitLoadError,
  onPortraitLoaded,
  retryPortraitLoad,
} = useIllustratedPortrait({
  vm: () => props.vm,
  debugEnabled: () => props.debugEnabled,
});
const framing = computed(() => portraitFrameStyle(props.vm.portraitFrames?.[activePortraitIndex.value]));
const full = ref<HTMLDialogElement>();
const enlarged = ref(false);
function enlarge() {
  if (!portraitLoaded.value) return;
  enlarged.value = true;
  full.value?.showModal();
}
onBeforeUnmount(() => full.value?.close());
</script>
<template>
  <aside class="pf-art">
    <div v-if="portraitLoadFailed" class="pf-error" role="status">
      <strong>立绘无法加载</strong>
      <button type="button" @click="retryPortraitLoad">重试</button>
      <button type="button" @click="$emit('fallbackToDefault')">切换到普通卡</button>
    </div>
    <button v-else type="button" class="pf-photo" aria-haspopup="dialog" :aria-label="`查看${vm.nameText}的完整立绘`" @click="enlarge">
      <span v-if="!portraitLoaded" role="status">立绘载入中…</span>
      <video
        v-if="isVideoPortrait"
        :key="portraitMediaUrl"
        data-portrait-media
        v-bind="framing"
        :src="portraitMediaUrl"
        autoplay
        muted
        loop
        playsinline
        @loadeddata="onPortraitLoaded"
        @error="onPortraitLoadError"
      />
      <img
        v-else
        :key="portraitMediaUrl"
        data-portrait-media
        v-bind="framing"
        :src="portraitMediaUrl"
        :alt="vm.nameText"
        referrerpolicy="no-referrer"
        decoding="async"
        @load="onPortraitLoaded"
        @error="onPortraitLoadError"
      />
    </button>
    <div v-if="hasMultiplePortraits" class="pf-carousel">
      <button type="button" aria-label="上一张立绘" @click="switchPortrait(-1)">‹</button>
      <span aria-live="polite">{{ activePortraitIndex + 1 }} / {{ vm.imageUrls.length }}</span>
      <button type="button" aria-label="下一张立绘" @click="switchPortrait(1)">›</button>
    </div>
    <dialog ref="full" :aria-label="vm.nameText + '的完整立绘'" @close="enlarged = false" @click.self="full?.close()">
      <template v-if="enlarged">
        <video v-if="isVideoPortrait" :src="portraitMediaUrl" autoplay muted loop playsinline controls />
        <img v-else :src="portraitMediaUrl" :alt="vm.nameText" referrerpolicy="no-referrer" @click="full?.close()" />
        <button type="button" autofocus aria-label="关闭完整立绘" @click="full?.close()">×</button>
      </template>
    </dialog>
  </aside>
</template>
<style scoped lang="scss">
.pf-art {
  position: relative;
  min-width: 0;
  min-height: 0;
  isolation: isolate;
  overflow: hidden;
  background: #11151d;
  color: white;
}
.pf-photo,
.pf-error {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  display: grid;
  place-content: center;
  padding: 0;
  border: 0;
  background: transparent;
  color: inherit;
  cursor: zoom-in;
}
.pf-photo:focus-visible::after {
  content: '';
  position: absolute;
  inset: 5px;
  z-index: 2;
  border: 3px solid white;
  outline: 2px solid #11151d;
  box-shadow: inset 0 0 0 2px #11151d;
  pointer-events: none;
}
.pf-photo :is(img, video) {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: 50% 5%;
}
.pf-art::after {
  content: '';
  position: absolute;
  inset: 0;
  pointer-events: none;
  background: linear-gradient(90deg, transparent 88%, var(--paper)), linear-gradient(transparent 76%, #080f2038);
}
.pf-error {
  gap: 12px;
  cursor: auto;
}
.pf-carousel,
dialog button,
.pf-error button {
  background: #10151edb;
  color: #fff8e6;
  border: 1px solid #fff6da73;
  border-radius: 30px;
}
.pf-carousel {
  position: absolute;
  z-index: 1;
  bottom: 20px;
  left: 50%;
  transform: translateX(-50%);
  display: flex;
  align-items: center;
  white-space: nowrap;
  letter-spacing: 0.1em;
  font:
    16px Georgia,
    serif;
}
button {
  cursor: pointer;
  font: inherit;
}
.pf-carousel button,
dialog button,
.pf-error button {
  min-width: 44px;
  min-height: 44px;
}
.pf-carousel button {
  border: 0;
  background: transparent;
  color: inherit;
  font: 26px Georgia;
}
.pf-carousel button:hover {
  color: #ffe097;
}
dialog {
  padding: 0;
  border: 0;
  background: transparent;
  margin: auto;
  max-width: 96dvw;
  max-height: 94dvh;
  overflow: hidden;
}
dialog::backdrop {
  background: #05070beb;
}
dialog :is(img, video) {
  display: block;
  max-width: 96dvw;
  max-height: 94dvh;
  object-fit: contain;
  cursor: zoom-out;
}
dialog button {
  position: absolute;
  top: 8px;
  right: 8px;
  font-size: 25px;
}
</style>

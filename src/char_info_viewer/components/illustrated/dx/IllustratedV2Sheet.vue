<template>
  <div
    ref="surface"
    class="illustrated-v2-surface"
    :class="[`illustrated-v2-theme-${theme}`, { 'dx-static': performanceMode, 'dx-paused': !visible }]"
    :style="theme === 'venus' ? venusPortraitCssVars : undefined"
    @loadstart.capture="observePortrait"
  >
    <IllustratedCharacterSheet v-bind="$attrs" :overrides="rendererOverrides" />
    <IrisDxDecoration v-if="theme === 'iris'" :performance-mode="performanceMode" />
    <AnastasiaDxDecoration v-else-if="theme === 'anastasia'" />
    <VenusDxDecoration v-else-if="theme === 'venus'" />
    <SirenDxDecoration v-else-if="theme === 'seren'" :performance-mode="performanceMode" />
  </div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch, watchEffect } from 'vue';
import sirenFontUrl from './themes/fonts/siren-serif.woff2?url';
import IllustratedCharacterSheet from '../IllustratedCharacterSheet.vue';
import type { IllustratedRendererOverrides } from '../types';
import AnastasiaDxDecoration from './AnastasiaDxDecoration.vue';
import AnastasiaDxOverview from './AnastasiaDxOverview.vue';
import DxItemCard from './DxItemCard.vue';
import LumiDxHeader from './LumiDxHeader.vue';
import LumiDxDivinity from './LumiDxDivinity.vue';
import LumiDxOverview from './LumiDxOverview.vue';
import LumiDxNavigation from './LumiDxNavigation.vue';
import './themes/lumi.css';
import AnastasiaDxHeader from './AnastasiaDxHeader.vue';
import AnastasiaDxNavigation from './AnastasiaDxNavigation.vue';
import IrisDxDecoration from './IrisDxDecoration.vue';
import IrisDxDivinity from './IrisDxDivinity.vue';
import IrisDxHeader from './IrisDxHeader.vue';
import IrisDxNavigation from './IrisDxNavigation.vue';
import IrisDxOverview from './IrisDxOverview.vue';
import SirenDxHeader from './SirenDxHeader.vue';
import SirenDxDecoration from './SirenDxDecoration.vue';
import SirenDxOverview from './SirenDxOverview.vue';
import SirenDxDivinity from './SirenDxDivinity.vue';
import SirenDxNavigation from './SirenDxNavigation.vue';
import './themes/siren.css';
import VenusDxDecoration from './VenusDxDecoration.vue';
import VenusDxHeader from './VenusDxHeader.vue';
import VenusDxNavigation from './VenusDxNavigation.vue';
import VenusDxOverview from './VenusDxOverview.vue';
import VenusDivinityStage from './VenusDivinityStage.vue';
import { venusPortraitCssVars } from './venusAssets';
import './decoration.css';
import './themes/iris.css';
import './themes/anastasia.css';
import './themes/venus.css';

export type IllustratedV2Theme = 'default' | 'iris' | 'anastasia' | 'venus' | 'seren' | 'lumi';

const props = withDefaults(
  defineProps<{ theme?: IllustratedV2Theme; overrides?: IllustratedRendererOverrides; performanceMode?: boolean }>(),
  {
    theme: 'default',
    overrides: undefined,
  },
);
const surface = ref<HTMLElement>();
const visible = ref(false);
let inView = false;
let portraitVisible = false;
let video: HTMLVideoElement | undefined;
function syncPlayback() {
  visible.value = inView && !surface.value?.ownerDocument.hidden;
  if (!video?.isConnected) return;
  if (props.performanceMode || !visible.value || !portraitVisible) video.pause();
  else if (video.paused)
    void video.play().catch(error => {
      if (error.name !== 'AbortError' && error.name !== 'NotAllowedError') throw error;
    });
}
let observer: IntersectionObserver | undefined;
function observePortrait(event: Event) {
  const target = event.target as HTMLElement | null;
  if (target?.tagName !== 'VIDEO') return;
  if (video) observer?.unobserve(video);
  video = target as HTMLVideoElement;
  video.autoplay = false;
  portraitVisible = false;
  observer?.observe(video);
}
onMounted(() => {
  const root = surface.value!;
  const doc = root.ownerDocument;
  observer = new doc.defaultView!.IntersectionObserver(entries => {
    for (const entry of entries) {
      if (entry.target === root) inView = entry.isIntersecting;
      if (entry.target === video) portraitVisible = entry.isIntersecting;
    }
    syncPlayback();
  });
  observer.observe(root);
  if (video) observer.observe(video);
  doc.addEventListener('visibilitychange', syncPlayback);
});
onBeforeUnmount(() => {
  observer?.disconnect();
  surface.value?.ownerDocument.removeEventListener('visibilitychange', syncPlayback);
  video?.pause();
});
watch(() => props.performanceMode, syncPlayback);
watchEffect(onCleanup => {
  const doc = surface.value?.ownerDocument;
  if (props.theme !== 'seren' || !doc?.defaultView) return;
  const serif = new doc.defaultView.FontFace('Siren Serif', `url("${sirenFontUrl}")`, {
    weight: '200 900',
    display: 'swap',
  });
  doc.fonts.add(serif);
  onCleanup(() => doc.fonts.delete(serif));
});
const rendererOverrides = computed<IllustratedRendererOverrides | undefined>(() => {
  const itemCard = props.overrides?.itemCard ?? DxItemCard;
  if (props.theme === 'lumi') {
    return {
      header: LumiDxHeader,
      divinity: LumiDxDivinity,
      overview: LumiDxOverview,
      navigation: LumiDxNavigation,
      ...props.overrides,
      itemCard,
    };
  }
  if (props.theme === 'seren') {
    return {
      ...props.overrides,
      itemCard,
      header: props.overrides?.header ?? SirenDxHeader,
      overview: props.overrides?.overview ?? SirenDxOverview,
      divinity: props.overrides?.divinity ?? SirenDxDivinity,
      navigation: props.overrides?.navigation ?? SirenDxNavigation,
    };
  }
  if (props.theme === 'venus') {
    return {
      ...props.overrides,
      itemCard,
      header: props.overrides?.header ?? VenusDxHeader,
      navigation: props.overrides?.navigation ?? VenusDxNavigation,
      overview: props.overrides?.overview ?? VenusDxOverview,
      divinity: props.overrides?.divinity ?? VenusDivinityStage,
    };
  }

  if (props.theme === 'anastasia') {
    return {
      ...props.overrides,
      itemCard,
      header: props.overrides?.header ?? AnastasiaDxHeader,
      navigation: props.overrides?.navigation ?? AnastasiaDxNavigation,
      overview: props.overrides?.overview ?? AnastasiaDxOverview,
    };
  }

  if (props.theme === 'iris') {
    return {
      ...props.overrides,
      itemCard,
      header: props.overrides?.header ?? IrisDxHeader,
      overview: props.overrides?.overview ?? IrisDxOverview,
      navigation: props.overrides?.navigation ?? IrisDxNavigation,
      divinity: props.overrides?.divinity ?? IrisDxDivinity,
    };
  }

  return props.overrides;
});
defineOptions({ inheritAttrs: false });
</script>

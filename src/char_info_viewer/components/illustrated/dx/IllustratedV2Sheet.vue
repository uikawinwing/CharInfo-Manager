<template>
  <div
    class="illustrated-v2-surface"
    :class="`illustrated-v2-theme-${theme}`"
    :style="theme === 'venus' ? venusPortraitCssVars : undefined"
  >
    <IllustratedCharacterSheet v-bind="$attrs" :overrides="rendererOverrides" />
    <IrisDxDecoration v-if="theme === 'iris'" />
    <AnastasiaDxDecoration v-else-if="theme === 'anastasia'" />
    <VenusDxDecoration v-else-if="theme === 'venus'" />
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import IllustratedCharacterSheet from '../IllustratedCharacterSheet.vue';
import type { IllustratedRendererOverrides } from '../types';
import AnastasiaDxDecoration from './AnastasiaDxDecoration.vue';
import AnastasiaDxOverview from './AnastasiaDxOverview.vue';
import IllustratedDxHeader from './IllustratedDxHeader.vue';
import IrisDxDecoration from './IrisDxDecoration.vue';
import VenusDxDecoration from './VenusDxDecoration.vue';
import VenusDxHeader from './VenusDxHeader.vue';
import VenusDivinityStage from './VenusDivinityStage.vue';
import { venusPortraitCssVars } from './venusAssets';
import './decoration.css';
import './themes/iris.css';
import './themes/anastasia.css';
import './themes/venus.css';

export type IllustratedV2Theme = 'default' | 'iris' | 'anastasia' | 'venus' | 'seren';

const props = withDefaults(defineProps<{ theme?: IllustratedV2Theme; overrides?: IllustratedRendererOverrides }>(), {
  theme: 'default',
  overrides: undefined,
});
const rendererOverrides = computed<IllustratedRendererOverrides | undefined>(() => {
  if (props.theme === 'venus') {
    return {
      ...props.overrides,
      header: props.overrides?.header ?? VenusDxHeader,
      divinity: props.overrides?.divinity ?? VenusDivinityStage,
    };
  }

  if (props.theme === 'anastasia') {
    return {
      ...props.overrides,
      header: props.overrides?.header ?? IllustratedDxHeader,
      overview: props.overrides?.overview ?? AnastasiaDxOverview,
    };
  }

  if (props.theme === 'iris') {
    return { ...props.overrides, header: props.overrides?.header ?? IllustratedDxHeader };
  }

  return props.overrides;
});
defineOptions({ inheritAttrs: false });
</script>

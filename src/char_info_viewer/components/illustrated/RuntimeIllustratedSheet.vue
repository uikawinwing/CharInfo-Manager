<template>
  <IllustratedV2Sheet v-if="dx" :key="dx" v-bind="$attrs" :theme="dx" :performance-mode="!effectsEnabled" />
  <PortraitFolio v-else v-bind="$attrs" :data="data" :effects-enabled="effectsEnabled" :light="light" />
</template>

<script setup lang="ts">
import { computed } from 'vue';
import type { CharacterData } from '../../types';
import PortraitFolio from './default/PortraitFolio.vue';
import IllustratedV2Sheet from './dx/IllustratedV2Sheet.vue';
import { personalTheme } from './personalTheme';

defineOptions({ inheritAttrs: false });
const props = defineProps<{ data: CharacterData; effectsEnabled: boolean; light: boolean }>();
const dx = computed(() => personalTheme(props.data.姓名));
</script>

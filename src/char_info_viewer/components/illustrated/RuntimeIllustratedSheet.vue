<template>
  <IllustratedV2Sheet v-if="dx" :key="dx" v-bind="$attrs" :theme="dx" :performance-mode="!effectsEnabled" />
  <IllustratedCharacterSheet v-else v-bind="$attrs" />
</template>

<script setup lang="ts">
import { computed } from 'vue';
import type { IllustratedCardStyle } from '../../../char_info_shared/viewerUiDefaults';
import type { CharacterData } from '../../types';
import IllustratedCharacterSheet from './IllustratedCharacterSheet.vue';
import IllustratedV2Sheet from './dx/IllustratedV2Sheet.vue';
import { personalTheme } from './personalTheme';

defineOptions({ inheritAttrs: false });
const props = defineProps<{ styleId: IllustratedCardStyle; data: CharacterData; effectsEnabled: boolean }>();
const dx = computed(() => (props.styleId === 'auto' ? personalTheme(props.data.姓名) : undefined));
</script>

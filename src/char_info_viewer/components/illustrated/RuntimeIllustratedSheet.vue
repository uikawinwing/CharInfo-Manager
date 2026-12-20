<template>
  <IllustratedV2Sheet v-if="dx" :key="dx" v-bind="$attrs" :theme="dx" :performance-mode="!effectsEnabled" />
  <IllustratedCharacterSheet
    v-else
    :key="styleId"
    v-bind="$attrs"
    :class="{ 'astra-01': astra, 'astra-auto': auto, 'astra-day': auto && artwork?.bright, 'astra-flags': auto }"
    :style="auto ? artworkStyle(artwork, data) : undefined"
    :overrides="astra ? astra01 : undefined"
  />
</template>

<script setup lang="ts">
import { computed, provide, shallowRef } from 'vue';
import type { IllustratedCardStyle } from '../../../char_info_shared/viewerUiDefaults';
import type { CharacterData } from '../../types';
import IllustratedCharacterSheet from './IllustratedCharacterSheet.vue';
import IllustratedV2Sheet from './dx/IllustratedV2Sheet.vue';
import { personalTheme } from './personalTheme';
import { astra01 } from './default/astra-01';
import { artworkStyle, astraFrame, astraSampling, sampleArtwork, type Artwork } from './default/astra-01/autoPalette';

defineOptions({ inheritAttrs: false });
const props = defineProps<{ styleId: IllustratedCardStyle; data: CharacterData; effectsEnabled: boolean }>();
const dx = computed(() => (props.styleId === 'auto' ? personalTheme(props.data.姓名) : undefined));
const auto = computed(() => props.styleId === 'astra-01-auto');
const astra = computed(() => auto.value || props.styleId === 'astra-01');
const artwork = shallowRef<Artwork>(null);
provide(astraSampling, auto);
provide(astraFrame, canvas => {
  artwork.value = canvas && auto.value ? sampleArtwork(canvas) : null;
});
</script>

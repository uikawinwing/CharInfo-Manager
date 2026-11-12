<template>
  <div class="venus-dx-header" :class="{ compact }" :style="venusNameFrameCssVars">
    <div v-if="!compact" class="venus-name-rail top" aria-hidden="true">
      <span class="rail-flourish left"></span><span class="rail-line"></span> <span class="rail-center"></span
      ><span class="rail-line"></span><span class="rail-flourish right"></span>
    </div>
    <IllustratedDxHeader
      class="venus-header-content"
      :vm="vm"
      :compact="compact"
      v-bind="$attrs"
      @layout-change="$emit('layoutChange')"
    />
    <div v-if="!compact" class="venus-name-rail bottom" aria-hidden="true">
      <span class="rail-line"></span><span class="rail-center"></span><span class="rail-line"></span>
    </div>
  </div>
</template>

<script setup lang="ts">
import type { CharacterViewModel } from '../../../services/characterViewModel';
import IllustratedDxHeader from './IllustratedDxHeader.vue';
import { venusNameFrameCssVars } from './venusAssets';

withDefaults(defineProps<{ vm: CharacterViewModel; compact?: boolean }>(), { compact: false });
defineEmits<{ layoutChange: [] }>();
defineOptions({ inheritAttrs: false });
</script>

<style scoped>
.venus-dx-header {
  position: relative;
  container-type: inline-size;
  display: flex;
  flex-shrink: 0;
  flex-direction: column;
  align-items: center;
  gap: 5px;
  margin-bottom: 20px;
  text-align: center;
}

.venus-header-content {
  width: 100%;
  gap: 5px;
  margin-bottom: 0;
}

.venus-name-rail {
  display: grid;
  width: min(100%, 560px);
  align-items: center;
  pointer-events: none;
}
.venus-name-rail.top {
  height: 26px;
  grid-template-columns: minmax(42px, 0.28fr) minmax(34px, 1fr) auto minmax(34px, 1fr) minmax(42px, 0.28fr);
  column-gap: 8px;
  margin-bottom: -4px;
}
.venus-name-rail.bottom {
  width: min(86%, 520px);
  height: 24px;
  grid-template-columns: minmax(42px, 1fr) auto minmax(42px, 1fr);
  column-gap: 8px;
  margin-top: -4px;
}
.rail-line {
  height: 1px;
  background: linear-gradient(
    90deg,
    transparent,
    rgba(246, 217, 130, 0.88),
    rgba(255, 255, 240, 0.44),
    rgba(246, 217, 130, 0.72),
    transparent
  );
  filter: drop-shadow(0 0 6px rgba(246, 217, 130, 0.2)) drop-shadow(0 2px 8px rgba(0, 0, 0, 0.3));
  opacity: 0.78;
}
.rail-flourish,
.rail-center {
  background-position: center;
  background-repeat: no-repeat;
  background-size: contain;
  filter: drop-shadow(0 0 7px rgba(246, 217, 130, 0.24)) drop-shadow(0 2px 8px rgba(0, 0, 0, 0.3));
  opacity: 0.78;
}
.rail-flourish {
  height: 18px;
}
.rail-flourish.left {
  background-image: var(--venus-name-left-flourish-url);
}
.rail-flourish.right {
  background-image: var(--venus-name-right-flourish-url);
}
.venus-name-rail.top .rail-center {
  width: clamp(118px, 26cqw, 164px);
  height: 26px;
  background-image: var(--venus-name-center-crest-url);
}
.venus-name-rail.bottom .rail-center {
  width: clamp(108px, 24cqw, 152px);
  height: 22px;
  background-image: var(--venus-name-bottom-crest-url);
  opacity: 0.66;
}
.venus-dx-header.compact {
  margin-bottom: 0;
  gap: 3px;
}
.venus-dx-header.compact .venus-name-rail {
  width: min(100%, 360px);
}
</style>

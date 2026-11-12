<template>
  <div class="anastasia-dx-overview">
    <div class="anastasia-compass-backdrop" aria-hidden="true">
      <svg class="anastasia-dx-astrolabe" viewBox="0 0 400 400" fill="none" aria-hidden="true">
        <circle cx="200" cy="200" r="186" stroke="#0f385c" stroke-width="1.2" stroke-dasharray="4 6" />
        <circle cx="200" cy="200" r="170" stroke="#c59b43" stroke-width="1.5" />
        <circle cx="200" cy="200" r="142" stroke="#0f385c" stroke-width="1" stroke-opacity=".6" />
        <circle cx="200" cy="200" r="110" stroke="#c59b43" stroke-width="1.2" stroke-dasharray="8 4" />
        <circle cx="200" cy="200" r="68" stroke="#0f385c" stroke-width="1" />
        <line x1="200" y1="6" x2="200" y2="394" stroke="#0f385c" stroke-width="1" stroke-opacity=".45" />
        <line x1="6" y1="200" x2="394" y2="200" stroke="#0f385c" stroke-width="1" stroke-opacity=".45" />
        <line x1="63" y1="63" x2="337" y2="337" stroke="#c59b43" stroke-width=".9" stroke-opacity=".5" />
        <line x1="337" y1="63" x2="63" y2="337" stroke="#c59b43" stroke-width=".9" stroke-opacity=".5" />
        <polygon points="200,22 212,188 200,172 188,188" fill="#c59b43" fill-opacity=".45" />
        <polygon points="200,378 212,212 200,228 188,212" fill="#0f385c" fill-opacity=".35" />
        <polygon points="378,200 212,212 228,200 212,188" fill="#c59b43" fill-opacity=".45" />
        <polygon points="22,200 188,212 172,200 188,188" fill="#0f385c" fill-opacity=".35" />
        <circle cx="200" cy="200" r="10" stroke="#c59b43" stroke-width="2" fill="#f4f7f9" />
      </svg>
    </div>
    <IllustratedOverviewPanel
      class="anastasia-overview-content"
      :attributes="attributes"
      :resource-boxes="resourceBoxes"
      :entrance-quote-text="entranceQuoteText"
      v-bind="$attrs"
      @toggle-attribute-formula="$emit('toggleAttributeFormula', $event)"
      @open-entrance-quote="$emit('openEntranceQuote')"
    />
  </div>
</template>

<script setup lang="ts">
import type { ResourceBox } from '../../../services/characterViewModel';
import type { AttributeView } from '../types';
import IllustratedOverviewPanel from '../default/IllustratedOverviewPanel.vue';

withDefaults(defineProps<{ attributes: AttributeView[]; resourceBoxes: ResourceBox[]; entranceQuoteText?: string }>(), {
  entranceQuoteText: '',
});
defineEmits<{ toggleAttributeFormula: [key: string]; openEntranceQuote: [] }>();
defineOptions({ inheritAttrs: false });
</script>

<style scoped>
.anastasia-dx-overview {
  position: relative;
  isolation: isolate;
  display: grid;
  min-height: 100%;
  overflow: hidden;
}

.anastasia-overview-content {
  position: relative;
  z-index: 1;
  width: 100%;
}

.anastasia-compass-backdrop {
  position: absolute;
  inset: 0;
  z-index: 0;
  pointer-events: none;
  mask-image: radial-gradient(ellipse 58% 16% at 50% 84%, rgba(0, 0, 0, 0.08) 0% 70%, #000 100%);
}

.anastasia-dx-astrolabe {
  position: absolute;
  top: calc(var(--illustrated-flag-height) * 2 + var(--illustrated-flag-gap) + 30px);
  left: 65%;
  width: 560px;
  height: 560px;
  opacity: 0.32;
  transform: translate(-50%, -50%);
  animation: anastasia-astrolabe-spin 90s linear infinite;
}

:global(.illustrated-v2-surface:has([data-illustrated-force-mobile]) .anastasia-compass-backdrop) {
  display: none;
}

@container char-info-viewer (max-width: 900px) {
  .anastasia-compass-backdrop {
    display: none;
  }
}

@media (prefers-reduced-motion: reduce) {
  .anastasia-dx-astrolabe {
    animation: none;
  }
}

@keyframes anastasia-astrolabe-spin {
  from {
    transform: translate(-50%, -50%) rotate(0deg);
  }
  to {
    transform: translate(-50%, -50%) rotate(360deg);
  }
}
</style>

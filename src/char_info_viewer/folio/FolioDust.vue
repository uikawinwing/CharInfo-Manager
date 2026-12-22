<template>
  <span ref="layer" class="folio-dust" aria-hidden="true">
    <template v-if="visible">
      <i
        v-for="n in count"
        :key="n"
        :class="{ glint: rank >= 5 && n % 7 === 0 }"
        :style="{
          left: `${((n * 37) % 97) + 1}%`,
          top: `${((n * 61) % 91) + 7}%`,
          animationDelay: `-${(n * 3.7) % 11}s`,
          animationDuration: `${10 + (n % 6)}s`,
          '--drift': `${(n % 2 ? 1 : -1) * (rank >= 6 ? 24 : 9)}px`,
        }"
      />
      <span v-if="rank === 7" class="veil" />
    </template>
  </span>
</template>
<script setup lang="ts">
import { computed, onMounted, onBeforeUnmount, ref } from 'vue';
const props = defineProps<{ rank: number }>();
const count = computed(() => [0, 0, 0, 10, 13, 17, 21, 24][props.rank] ?? 0);
const layer = ref<HTMLElement>();
const visible = ref(false);
let observer: IntersectionObserver | undefined;
onMounted(() => {
  const el = layer.value;
  const Observer = el?.ownerDocument.defaultView?.IntersectionObserver;
  if (!el || !Observer) return;
  observer = new Observer(([entry]) => {
    visible.value = entry.isIntersecting;
  });
  observer.observe(el);
});
onBeforeUnmount(() => observer?.disconnect());
</script>
<style scoped lang="scss">
.folio-dust {
  position: absolute;
  inset: 0;
  overflow: hidden;
  pointer-events: none;
  z-index: -1;
  color: var(--tint);
  mask-image: linear-gradient(90deg, black, #0005 40% 60%, black);
}
i {
  position: absolute;
  width: 2px;
  height: 2px;
  border-radius: 50%;
  background: currentColor;
  opacity: 0;
  animation: ascend linear infinite;
}
i:nth-child(3n) {
  color: #fff5db;
  box-shadow: 0 0 4px currentColor;
}
i:nth-child(4n) {
  width: 1px;
  height: 1px;
}
i.glint {
  width: 7px;
  height: 9px;
  clip-path: polygon(50% 0, 62% 39%, 100% 50%, 62% 61%, 50% 100%, 38% 61%, 0 50%, 38% 39%);
}
.veil {
  position: absolute;
  inset: -50%;
  background: linear-gradient(113deg, transparent 30%, #fff6cf17 39%, transparent 46%, #c3efff10 49%, transparent 55%);
  animation: veil 16s ease-in-out infinite alternate;
}
@keyframes ascend {
  0% {
    transform: translate(0, 32px);
    opacity: 0;
  }
  35% {
    opacity: 0.69;
  }
  75% {
    opacity: 0.32;
  }
  100% {
    transform: translate(var(--drift), -65px);
    opacity: 0;
  }
}
@keyframes veil {
  from {
    transform: translateX(-22%);
  }
  to {
    transform: translateX(25%);
  }
}
@media (prefers-reduced-motion: reduce) {
  .folio-dust {
    display: none;
  }
}
</style>

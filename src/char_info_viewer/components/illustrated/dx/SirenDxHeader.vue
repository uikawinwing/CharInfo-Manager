<template>
  <header :class="{ compact }">
    <button
      v-if="masked"
      type="button"
      class="rank"
      :class="{ veiled: !revealed }"
      :aria-pressed="revealed"
      @click.stop="revealed = !revealed"
    >
      <span
        >LV. <em>{{ revealed ? vm.levelText : '24' }}</em></span
      >
      <i aria-hidden="true"></i>
      <span v-if="revealed">{{ vm.tierText }}</span>
      <span v-else>第<em>六</em>层级</span>
    </button>
    <div v-else class="rank">
      <span>LV. {{ vm.levelText }}</span
      ><i aria-hidden="true"></i>{{ vm.tierText }}
    </div>
    <h1>{{ vm.nameText }}</h1>
    <p v-if="masked && revealed" class="whisper">……别惊动孩子们。让我靠一会儿就好。</p>
    <p v-else>{{ [vm.raceText, vm.identityText, vm.classText].filter(t => t && t !== '-').join(' · ') }}</p>
  </header>
</template>
<script setup lang="ts">
import type { CharacterViewModel } from '../../../services/characterViewModel';
import { computed, ref } from 'vue';
const props = defineProps<{ vm: CharacterViewModel; compact?: boolean }>();
const masked = computed(() => props.vm.nameText === '瑟涟·赛瑞利亚' && props.vm.tierText === '第四层级');
const revealed = ref(false);
defineEmits<{ layoutChange: [] }>();
</script>
<style scoped>
header {
  flex: none;
  text-align: center;
  container-type: inline-size;
  color: #fff6f4;
  font-family: var(--siren-serif);
}
.rank {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 16px;
  width: 100%;
  font: inherit;
  background: none;
  border: none;
  padding: 4px 0;
  line-height: 1.6;
  font-size: 16px;
  letter-spacing: 0.19em;
  color: #f6dbb7;
}
button.rank {
  cursor: pointer;
  pointer-events: auto;
  touch-action: manipulation;
}
button.rank:hover,
button.rank:focus-visible {
  color: #fff5e8;
}
em {
  font-style: normal;
  position: relative;
}
.veiled em {
  font-family: Arial, 'Microsoft YaHei', 'PingFang SC', sans-serif;
  font-weight: 600;
  color: #e5e6de;
  top: 1px;
}
.veiled span:first-child em {
  font-family: Consolas, 'Courier New', monospace;
  font-size: 1.12em;
  line-height: 1;
  letter-spacing: 0.025em;
  margin-right: 0.15em;
  top: -1px;
}
@media (prefers-reduced-motion: no-preference) {
  .veiled em {
    --drift-delay: 0.32s;
    display: inline-block;
    animation: siren-refraction 7s steps(1) var(--drift-delay) infinite;
  }
  .veiled span:first-child em {
    --drift-delay: 0s;
  }
  .veiled em::after {
    content: '';
    position: absolute;
    pointer-events: none;
    left: 50%;
    top: 50%;
    width: 0.88em;
    aspect-ratio: 1;
    border-radius: 50%;
    border: 1px solid #b7f4ffb3;
    background: radial-gradient(circle at 28% 22%, #fff 3%, #cdfaff55 13%, transparent 42%);
    box-shadow:
      inset -2px -2px 3px #89dbff75,
      0 0 6px #96e6ff44;
    opacity: 0;
    animation: siren-bubble 7s ease-in-out var(--drift-delay) infinite;
  }
  @keyframes siren-bubble {
    16% {
      opacity: 0;
      transform: translate(-80%, 45%) scale(0.35);
    }
    23% {
      opacity: 0.9;
      transform: translate(-40%, -50%) scale(1);
    }
    33%,
    100% {
      opacity: 0;
      transform: translate(-65%, -185%) scale(0.6);
    }
  }
  @keyframes siren-refraction {
    21% {
      transform: translateX(1px);
      text-shadow:
        -3px 0 #95ecffa6,
        2px 1px #f5a6b180;
    }
    22.5% {
      transform: translateX(-1px);
      text-shadow: 2px -1px #95ecff99;
    }
    25%,
    100% {
      transform: none;
      text-shadow: none;
    }
  }
}
.rank::before,
.rank::after {
  content: '';
  width: 17%;
  height: 1px;
  background: linear-gradient(90deg, transparent, #edc2cb);
}
.rank::after {
  transform: rotate(180deg);
}
i {
  width: 6px;
  height: 6px;
  background: currentColor;
  transform: rotate(45deg);
  box-shadow: 0 0 9px #ffcec9;
}
h1 {
  margin: 14px 0 10px;
  font-size: calc(clamp(24px, 8.7cqw, 42px) + var(--ci-font-size-adjust, 0px));
  font-weight: 600;
  letter-spacing: 0.12em;
  line-height: 1.35;
  text-shadow: 0 0 22px #95c9ff77;
}
p {
  font-size: calc(clamp(12px, 3.45cqw, 16px) + var(--ci-font-size-adjust, 0px));
  color: #c5dbe3;
  margin: 0;
  letter-spacing: 0.04em;
}
.whisper {
  color: #f1c7c2;
}
.compact {
  width: 100%;
}
.compact h1 {
  margin: 4px 0;
}
.compact .rank {
  font-size: 14px;
  padding: 6px 0;
}
</style>

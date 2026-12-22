<template>
  <header class="astra-title">
    <svg viewBox="0 0 480 108" aria-hidden="true" fill="none" stroke="currentColor">
      <g opacity=".56" stroke-width=".8">
        <path d="M5 54H187M293 54H475M62 49H154M326 49H418" />
        <circle cx="240" cy="54" r="42" />
        <circle cx="240" cy="54" r="35" stroke-dasharray="1 4" />
        <ellipse cx="240" cy="54" rx="78" ry="22" transform="rotate(-12 240 54)" />
      </g>
      <g fill="currentColor" stroke="none">
        <path d="M240 0 246 46 284 54 246 61 240 108 234 61 196 54 234 46Z" />
        <path d="m216 30 24 16 24-16-16 24 16 24-24-16-24 16 16-24Z" />
        <circle cx="49" cy="54" r="2" />
        <circle cx="431" cy="54" r="2" />
        <circle cx="174" cy="76" r="3" />
        <circle cx="306" cy="32" r="3" />
        <path
          d="M113 44a10 10 0 1 0 0 20 12 12 0 0 1 0-20M367 44a10 10 0 1 1 0 20 12 12 0 0 0 0-20M145 46a8 8 0 0 1 0 16ZM335 46a8 8 0 0 0 0 16Z"
        />
      </g>
      <path d="m240 35 6 19-6 19-6-19Z" fill="#192445" />
      <circle cx="240" cy="54" r="2" fill="currentColor" />
    </svg>
    <div class="tier">
      <span>LV. {{ vm.levelText }}</span
      ><i /><span>{{ vm.tierText }}</span>
    </div>
    <h1 :class="{ long: vm.nameText.length > 13 }">{{ vm.nameText }}</h1>
    <div v-if="meta.length" class="meta">
      <span v-for="(item, i) in meta" :key="i">{{ item }}</span>
    </div>
  </header>
</template>
<script setup lang="ts">
import { computed } from 'vue';
import type { CharacterViewModel } from '../../../../services/characterViewModel';
const props = defineProps<{ vm: CharacterViewModel; compact?: boolean }>();
defineEmits<{ layoutChange: [] }>();
const meta = computed(() => [props.vm.raceText, props.vm.identityText, props.vm.classText].filter(v => v && v !== '-'));
</script>
<style scoped>
.astra-title {
  text-align: center;
  font-family: var(--astra-serif);
  text-wrap: balance;
  overflow-wrap: anywhere;
}
svg {
  display: block;
  width: 87%;
  max-height: var(--crest-height, 110px);
  margin: 0 auto var(--crest-gap, 22px);
  color: var(--gold);
  filter: drop-shadow(0 0 8px #ffc87555);
}
.tier,
.meta {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  justify-content: center;
  line-height: 1.65;
}
.tier {
  letter-spacing: 0.16em;
  gap: 16px;
  font-size: calc(var(--astra-small, 15px) + var(--ci-font-size-adjust, 0px));
  font-weight: 600;
  color: var(--gold);
}
.tier i {
  width: 5px;
  height: 5px;
  transform: rotate(45deg);
  background: currentColor;
}
h1 {
  font: 600 calc(var(--astra-name, 36px) + var(--ci-font-size-adjust, 0px))/1.35 var(--astra-serif);
  letter-spacing: 0.055em;
  color: #fff7e6;
  margin: var(--name-gap, 14px) 0;
  text-shadow: 0 1px 16px #c3daff44;
}
.meta {
  gap: 2px 12px;
  color: #c7d5f1;
  font-size: calc(var(--astra-small, 15px) + var(--ci-font-size-adjust, 0px));
  letter-spacing: 0.035em;
}
.meta span + span:before {
  content: '✧';
  color: var(--gold);
  margin-right: 12px;
}
h1.long {
  font-size: calc(var(--long-name, 30px) + var(--ci-font-size-adjust, 0px));
}
@container char-info-viewer (max-width: 900px) {
  .astra-title {
    position: relative;
    --long-name: 19px;
    --astra-name: clamp(19px, 6.8cqw, 23px);
  }
  svg {
    position: absolute;
    top: 0;
    left: 50%;
    transform: translateX(-50%);
    width: 124px;
    height: 34px;
  }
  .tier {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 122px;
    min-height: 34px;
    letter-spacing: 0.05em;
  }
  .tier i {
    display: none;
  }
  .meta {
    gap: 0 7px;
    line-height: 1.45;
  }
  .meta span + span:before {
    margin-right: 7px;
  }
}
@container char-info-viewer (width < 680px) {
  .meta {
    color: #f5ede4;
  }
  h1 {
    font-size: clamp(20px, 7.6cqw, 30px);
    text-shadow: 0 2px 7px #060919;
  }
  .tier {
    font-size: clamp(12px, 4.1cqw, 14px);
    gap: min(122px, 33cqw);
  }
  svg {
    width: min(124px, 33cqw);
  }
  h1.long {
    letter-spacing: 0.01em;
    font-size: clamp(17px, 5.45cqw, 22px);
  }
}
</style>

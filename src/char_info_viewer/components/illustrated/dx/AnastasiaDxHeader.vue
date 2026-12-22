<template>
  <header class="anna" :class="{ compact }">
    <div class="rank">
      <span>LV. {{ vm.levelText }}</span>
      <svg viewBox="0 0 124 36" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
        <path
          d="M49 10H3L14 15H46M48 19H17L28 23H49M50 27H33L44 30H53M75 10H121L110 15H78M76 19H107L96 23H75M74 27H91L80 30H71"
        />
        <circle cx="62" cy="6" r="4" />
        <path
          stroke-width="3"
          d="M62 10V32M54 14H70M50 21Q52 29 62 32Q72 29 74 21M48 26L50 20L56 24M68 24L74 20L76 26"
        /></svg
      ><span>{{ vm.tierText }}</span>
    </div>
    <h1>{{ compact ? vm.nameText.split('·')[0] : vm.nameText }}</h1>
    <div v-if="vm.identityText.includes('元帅之女')" class="identity">
      <span>{{ compact ? '极限试航员' : '海军学院极限试航员' }}</span
      ><b
        >元帅之女
        <svg aria-hidden="true" viewBox="0 0 105 28"><path pathLength="1" d="M4 20Q44 8 101 7L8 15Q64 14 96 11" /></svg
      ></b>
      <svg class="ink" role="img" aria-label="操舵手！" viewBox="0 0 162 62">
        <path
          d="M4 22L19 18M13 6L11 48L6 44M3 35L18 25 M25 8L26 15L39 13L41 5L25 8 M19 20L21 27L30 25L31 18L19 20 M35 19L36 25L46 23L47 16L35 19 M18 35L47 30 M33 27L31 49 M30 33Q25 40 15 46M34 33L47 43"
        />
        <path
          d="M65 5L59 14M54 49Q60 39 58 15L73 11L69 47L65 43 M53 31L75 25 M64 20L66 23M63 34L65 37 M84 6L88 11M78 14L76 22M78 15L99 11L96 18 M94 23L81 32M82 21Q78 46 83 46Q100 48 100 36"
        />
        <path
          d="M136 6Q126 12 108 13M108 24L137 18M103 35L143 28M122 12Q127 51 119 50L113 45 M157 7L150 34M148 44L149 42"
        />
        <path class="underline" d="M8 58Q84 48 151 54L104 58" />
      </svg>
    </div>
    <div v-else>{{ vm.identityText }} · {{ vm.classText }}</div>
    <AnastasiaJack v-if="compact" class="mobile-jack" />
  </header>
</template>
<script setup lang="ts">
import type { CharacterViewModel } from '../../../services/characterViewModel';
import AnastasiaJack from './AnastasiaJack.vue';
defineProps<{ vm: CharacterViewModel; compact?: boolean }>();
defineEmits<{ layoutChange: [] }>();
</script>
<style scoped>
.anna {
  color: #102f48;
  text-align: center;
  container-type: inline-size;
  position: relative;
  flex: none;
}
.rank,
.identity {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 3cqw;
}
.rank {
  font:
    bold 14px Georgia,
    serif;
  letter-spacing: 0.08em;
  color: #264861;
}
.rank:before,
.rank:after {
  content: '';
  flex: 1;
  height: 3px;
  border-block: 1px solid #ae8c51;
}
.rank svg {
  width: 24%;
  color: #a27b38;
}
h1 {
  font:
    900 5.25cqw/1.45 'STZhongsong',
    'SimSun',
    serif;
  margin: 2.3cqw 0 1.7cqw;
  letter-spacing: 0.02em;
}
.identity {
  font-size: 3.5cqw;
  font-weight: 600;
  letter-spacing: 0.06em;
}
b {
  position: relative;
  color: #5b6670;
  border-left: 1px solid #b59b6d;
  padding-left: 3cqw;
}
.identity svg {
  fill: none;
  stroke: #b3282b;
  stroke-width: 3.5;
  stroke-linecap: round;
  stroke-linejoin: round;
}
b svg {
  position: absolute;
  inset: -20% -13% auto auto;
  width: 110%;
  height: 145%;
}
.ink {
  width: 26%;
  transform: rotate(-7deg) skewX(-8deg);
}
.ink .underline {
  stroke-width: 1.8;
}
.compact {
  padding: 6px 16% 8px 3%;
  background: linear-gradient(115deg, #fffdf3f7, #f1ecdcf5);
  border: 1px solid #b4995b;
  box-shadow:
    inset 0 0 0 3px #fff9,
    inset 0 0 0 4px #b4995b77;
}
.compact h1 {
  font-size: 7.4cqw;
  margin: 0;
}
.compact .rank {
  font-size: 11px;
}
.compact .identity {
  font-size: 4.5cqw;
}
.mobile-jack :deep([role='status']) {
  top: auto;
  bottom: calc(100% + 96px);
  right: 0;
}
.mobile-jack {
  position: absolute;
  width: 19%;
  right: 0;
  bottom: 8%;
}
@media (prefers-reduced-motion: no-preference) {
  b path {
    stroke-dasharray: 1;
    animation: cross 0.45s 0.24s both;
  }
  .ink {
    animation: write 0.5s 0.72s both;
  }
  @keyframes cross {
    from {
      stroke-dashoffset: 1;
    }
    to {
      stroke-dashoffset: 0;
    }
  }
  @keyframes write {
    from {
      clip-path: inset(0 100% 0 0);
    }
    to {
      clip-path: inset(0);
    }
  }
}
</style>

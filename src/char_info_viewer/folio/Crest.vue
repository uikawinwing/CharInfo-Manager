<template>
  <svg
    class="folio-crest"
    :style="mark.colors"
    viewBox="-124 -110 248 220"
    role="img"
    :aria-label="mark.label"
    stroke-linejoin="round"
    stroke-linecap="round"
    fill="none"
  >
    <defs>
      <linearGradient :id="id" x1=".1" y1="0" x2=".35" y2="1">
        <stop stop-color="#fff6da" />
        <stop offset=".28" stop-color="var(--bright)" />
        <stop offset=".54" stop-color="var(--mid)" />
        <stop offset=".74" stop-color="var(--bright)" />
        <stop offset="1" stop-color="var(--shade)" />
      </linearGradient>
      <radialGradient :id="id + '-field'" cx=".5" cy=".25" r=".73">
        <stop stop-color="var(--field)" />
        <stop offset="1" stop-color="#080f1b" />
      </radialGradient>
    </defs>
    <g v-if="mark.faction" :stroke="metal" stroke-width="1.8">
      <path
        v-for="s in [-1, 1]"
        :key="s"
        :transform="`scale(${s} 1)`"
        d="M11 49Q59 75 100 44L88 69 105 78Q58 94 13 68Z"
        :fill="mark.faction.color"
      />
    </g>
    <g v-if="!small" class="engravings" :stroke="metal" stroke-width=".9">
      <circle r="71" opacity=".54" />
      <g v-if="tier >= 2" :transform="`rotate(${mark.seed % 90})`" opacity=".72">
        <circle r="79" stroke-dasharray="1 5" />
        <path v-for="n in 12" :key="n" :transform="`rotate(${n * 30})`" d="M0-76v6m-3-4 3-5 3 5" />
      </g>
      <g v-if="tier >= 3" opacity=".62">
        <circle r="86" />
        <path :d="ticks" />
        <path d="M-106 0H106M0-99V99M-71-71 71 71M-71 71 71-71" opacity=".5" />
      </g>
      <g v-if="tier >= 4" :transform="`rotate(${mark.seed % 30})`" opacity=".7">
        <path
          v-for="n in 8"
          :key="n"
          :transform="`rotate(${n * 45})`"
          d="M-25-76 Q0-108 25-76 M-7-85 0-98 7-85 0-73Z"
        />
      </g>
      <g v-if="tier >= 5" :fill="metal" stroke="none">
        <path v-for="n in 8" :key="n" :transform="`rotate(${n * 45})`" d="M0-110 2-98 7-95 2-93 0-84-2-93-7-95-2-98Z" />
        <circle v-if="tier >= 6" r="95" :stroke="metal" stroke-dasharray="2 3 11 3" fill="none" />
      </g>
      <path v-if="tier === 7" d="M-116 0Q0-21 0-110 0-21 116 0 0 21 0 110 0 21-116 0Z" stroke-width="2" />
    </g>
    <g>
      <path v-if="frame === 'iron'" :d="cog" :fill="metal" stroke="#0b1522" stroke-width="2" />
      <g
        v-for="side in [1, -1]"
        :key="side"
        :transform="`scale(${side} 1)`"
        :fill="metal"
        stroke="#0b1726"
        stroke-width="1.8"
      >
        <g v-if="frame === 'wing'">
          <path d="M28-11Q50-45 118-65Q106-39 77-31L45-3Z" />
          <path d="M31 5Q53-27 107-41Q94-18 70-14L39 14Z" />
          <path d="M35 19Q60-10 94-20 85 1 62 4L43 24ZM43 24 83 0Q77 17 45 32Z" />
          <path d="M60-30 105-56M54-10 92-32M51 8 81-12" opacity=".48" stroke-width="1" />
        </g>
        <g v-else-if="frame === 'bough'">
          <path
            d="M31 45Q81 26 80-7 71-17 58-18L54-44Q66-24 79-26L70-60 87-40Q92-57 83-92 108-62 96-31L113-52Q113-26 93-14 96 29 38 60Z"
          />
          <path d="M45 48Q83 31 86-6M88-23Q95-39 91-57" stroke-width="1" />
          <path d="M86 13Q89-2 111-7 104 12 86 13M77 33Q91 14 110 19 95 37 77 33M54 52Q73 34 91 45 75 57 54 52Z" />
        </g>
        <g v-else-if="frame === 'thorn'">
          <path d="M29 19Q46-65 106-86L94-62 117-68Q85-35 110 6 85-9 81 26 66 11 59 44Z" />
          <path d="M48 13Q63-41 97-73 78-42 79-3 68-9 61 19ZM84-15Q80-31 99-54L98-9Z" fill="var(--field)" />
          <path d="M38 58Q69 44 75 10L80 35 96 20 86 43 104 39Q77 61 38 58Z" />
        </g>
        <g v-else-if="frame === 'dragon'">
          <path d="M36-6 49-64 70-49 112-84 103-53 120-49 91-22 105-18Q67-8 54 44Z" />
          <path d="M45 15 70-43 102-72 91-48 103-47 78-30 87-29Z" fill="var(--field)" />
          <path d="M42 33Q69-15 110-31L87 3 109-2Q76 11 56 51L37 65Z" />
          <path d="M68 38 102 14 90 36 96 36 60 57Z" />
        </g>
        <g v-else-if="frame === 'fin'">
          <path d="M22 38Q72 9 53-68 75-51 76-29L111-65Q90-16 115-4 94-5 83 20L89 26Q70 24 57 47Z" />
          <path d="M48 37Q71 6 62-48M55 34Q85 2 99-44M60 33Q72 11 101-6" fill="none" />
          <path d="M17 65Q42 72 70 45C102 14 116 53 99 58Q85 60 90 48 79 56 90 67 65 60 45 72Z" />
        </g>
        <g v-else-if="frame === 'iron'">
          <path d="M48-42 97-42 108-31 91-13H56M57-7H95L88 8H49M41 15H81L64 37H36Z" />
          <path d="M66-28H94M65 0H84M56 22H69" />
        </g>
        <g v-if="['wing', 'laurel'].includes(frame)">
          <path d="M0 75Q72 64 77 12Q77 72 0 79Z" />
          <path
            v-for="n in frame === 'laurel' ? 14 : 6"
            :key="n"
            :transform="`rotate(${n * 10 - 7}) translate(0 75)`"
            d="M0 0Q7-16 19-15 16-6 0 0M2 0Q14-4 22 7 9 10 2 0Z"
          />
        </g>
      </g>
      <path :d="field" :fill="`url(#${id}-field)`" :stroke="metal" stroke-width="3" />
      <path
        v-if="!small"
        class="engravings"
        :d="field"
        transform="scale(.91)"
        :stroke="metal"
        opacity=".64"
        :stroke-dasharray="['1 4', '12 3 2 3', '3 3'][mark.seed % 3]"
      />
      <g :fill="metal" stroke="#111a27" stroke-width="1.6" :transform="small ? 'scale(1.1)' : ''">
        <g v-if="device === 'book'">
          <path
            v-for="s in [1, -1]"
            :key="s"
            :transform="`scale(${s} 1)`"
            d="M0 40Q16 27 46 31V-10Q20-14 0 1ZM5 27V6Q16-5 39-4V24Q17 20 5 27Z"
            fill-rule="evenodd"
          />
          <path
            v-for="s in [1, -1]"
            :key="s"
            :transform="`scale(${s} 1)`"
            d="M8 9Q19 1 35 1M8 15Q19 7 35 7M8 21Q19 13 32 13M2 43Q20 32 43 35"
            :stroke="metal"
            stroke-width="2"
            fill="none"
          />
          <path d="M0-52 6-30 19-38 12-25 33-20 10-16 15-7 0-12-15-7-10-16-33-20-12-25-19-38-6-30Z" />
        </g>
        <g v-else-if="device === 'bow'">
          <path d="M-39-27 0 38 39-27" fill="none" :stroke="metal" stroke-width="2" />
          <path d="M0-15Q-45 11-44-42-32-12-10-26L0-34 10-26Q32-12 44-42 45 11 0-15Z" />
          <path d="M0-57 15-30 4-35V21L13 12V35L0 49-13 35V12L-4 21V-35L-15-30Z" />
        </g>
        <g v-else-if="device === 'hammer'" transform="rotate(34)">
          <path d="M-7-12H7V40L0 48-7 40ZM-42-35H28L48-12 23-6H-42Z" />
          <path d="M-33-39H-25V-2H-33ZM-10-41H10V-1H-10ZM-10 17H10V36H-10Z" />
          <path d="M-8 23H8M-8 30H8" />
        </g>
        <g v-else-if="device === 'lyre'">
          <path
            d="M-33-30Q0-20 33-30M0-25V35M-10-24V33M10-24V33M-20-24V26M20-24V26"
            :stroke="metal"
            stroke-width="2.6"
          />
          <path
            v-for="s in [1, -1]"
            :key="s"
            :transform="`scale(${s} 1)`"
            d="M0 25C49 19 12-29 27-39 42-52 51-28 37-27 45-1 53 25 0 40Z"
          />
          <path d="M-15 33H15L24 44H-24Z" />
        </g>
        <path
          v-else-if="device === 'shield'"
          fill-rule="evenodd"
          d="M0-48 43-32Q43 25 0 49-43 25-43-32ZM0-35-32-24Q-30 13 0 36 30 13 32-24ZM0-26 22-19 15 4 0 27-15 4-22-19Z"
        />
        <g v-else-if="device === 'sword'">
          <path d="M0-63 12-41 7 12H-7L-12-41Z M-6 15H6V43L0 52-6 43Z" />
          <path d="M0-51V8M-6 25 6 22M-6 32 6 29M-6 39 6 36" />
          <path d="M-45-1-27 6H27L45-1 32 19 13 15 0 23-13 15-32 19Z" />
        </g>
        <path
          v-else-if="device === 'lily'"
          d="M0-52Q23-25 9-1C31-39 62-17 38 10Q37-14 13 10 5 29 27 24 14 39 6 28L0 47-6 28Q-14 39-27 24-5 29-13 10-37-14-38 10C-62-17-31-39-9-1Q-23-25 0-52Z"
        />
        <path v-else d="M0-55 9-13 33-33 15-8 51 0 15 8 33 33 9 13 0 55-9 13-33 33-15 8-51 0-15-8-33-33-9-13Z" />
        <g :transform="gemPosition[device]" stroke-width="2.5">
          <path :d="cuts[mark.personality?.traits[5].index ?? 0]" fill="var(--jewel)" />
          <path d="M0-10 0 9-6 0Z" fill="white" stroke="none" opacity=".65" />
        </g>
      </g>
      <g :fill="metal" stroke="#101b26" stroke-width="1.5">
        <path v-if="!mark.personality && !mark.faction" :d="star" transform="translate(0 62) scale(.87)" />
        <path v-if="tier >= 3" :d="star" transform="translate(0 -64)" />
        <path v-if="tier >= 5" d="M-28-60-37-85-13-72 0-97 13-72 37-85 28-60 0-70Z" />
      </g>
    </g>
    <g v-if="mark.faction" transform="translate(0 84)">
      <path d="M-22-25L0-19 22-25 19 11 0 24-19 11Z" :fill="mark.faction.color" :stroke="metal" stroke-width="2" />
      <path :d="mark.faction.path" fill="#ffedbd" fill-rule="evenodd" />
    </g>
    <g v-if="mark.personality && !small">
      <g
        v-for="(trait, i) in mark.personality.traits.slice(0, 5)"
        :key="trait.code"
        :transform="`rotate(${(2 - i) * 26}) translate(0 61)`"
      >
        <circle r="8" fill="#0e1828" :stroke="metal" stroke-width="1.5" />
        <path :d="inlays[trait.index]" fill="var(--jewel)" />
      </g>
    </g>
  </svg>
</template>
<script setup lang="ts">
import { computed, useId } from 'vue';
import type { heraldry } from './heraldry';
const props = defineProps<{ mark: ReturnType<typeof heraldry>; small?: boolean }>();
const id = useId();
const metal = `url(#${id})`;
const cuts = ['M0-13 9 0 0 13-9 0Z', 'M0-12 11-5 8 8 0 12-8 8-11-5Z', 'M0-14Q21 10 0 12Q-21 10 0-14Z'];
const inlays = [
  'M0-6 2-2 6 0 2 2 0 6-2 2-6 0-2-2Z',
  'M0-6 4 0 0 6-4 0Z',
  'M-5-3 0 0 5-3 5 1 0 5-5 1Z',
  'M2-5A5 5 0 1 0 5 2Q-3 4 2-5',
];
const frame = computed(() => props.mark.frame);
const tier = computed(() => props.mark.theme.tier);
const device = computed(() => props.mark.device);
// Each inset fits the same central engraving, even when the profession changes.
const fields = [
  'M0-63 44-49 61-15 53 32 0 68-53 32-61-15-44-49Z',
  'M0-65Q22-47 58-47V2Q58 46 0 67-58 46-58 2V-47Q-22-47 0-65Z',
  'M0-59A59 59 0 1 1 0 59A59 59 0 1 1 0-59Z',
  'M-29-57H29L57-29V29L29 57H-29L-57 29V-29Z',
];
const field = computed(() => fields[props.mark.seed % fields.length]);
const star = 'M0-15 4-4 12 0 4 4 0 15-4 4-12 0-4-4Z';
const gemPosition = {
  book: 'translate(0 -21)',
  hammer: 'rotate(34) translate(0 -21)',
  sword: 'translate(0 12)',
  bow: 'translate(0 -18)',
  shield: 'translate(0 -3)',
  lyre: 'translate(0 29)',
  lily: 'translate(0 6)',
  compass: 'scale(1.4)',
};
function point(i: number, n: number, r: number) {
  const angle = (2 * Math.PI * i) / n;
  return `${(r * Math.sin(angle)).toFixed(1)} ${(r * Math.cos(angle)).toFixed(1)}`;
}
const ticks = Array.from({ length: 72 }, (_, i) => `M${point(i, 72, 86)}L${point(i, 72, i % 6 ? 83 : 76)}`).join('');
const cog = Array.from({ length: 48 }, (_, i) => `${i ? 'L' : 'M'}${point(i, 48, i % 4 < 2 ? 84 : 69)}`).join('') + 'Z';
</script>
<style scoped>
@container char-info-viewer (width < 380px) {
  .engravings {
    display: none;
  }
}
.folio-crest {
  --bright: color-mix(in srgb, var(--metal) 35%, #ffe5b0);
  --mid: color-mix(in srgb, var(--metal) 48%, #d79e58);
  --shade: color-mix(in srgb, var(--metal) 35%, #76462a);
  --field: color-mix(in srgb, var(--enamel) 45%, #12243c);
  display: block;
  width: 100%;
  height: auto;
  filter: drop-shadow(0 3px 4px #050a1459);
  pointer-events: none;
}
</style>

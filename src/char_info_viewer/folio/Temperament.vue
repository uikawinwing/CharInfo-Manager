<template>
  <details class="temperament" :class="{ focused: active >= 0 }" @toggle="active = -1">
    <summary :aria-disabled="sharing" :tabindex="sharing ? -1 : 0" @click="sharing && $event.preventDefault()">
      <svg
        viewBox="-50 -42 100 110"
        fill="none"
        stroke="currentColor"
        stroke-linecap="round"
        stroke-linejoin="round"
        stroke-width="1.9"
        aria-hidden="true"
      >
        <g v-for="(trait, i) in traits" :key="trait.code" :class="{ faint: active >= 0 && active !== i }">
          <template v-if="i === 1">
            <path v-for="n in 8" :key="n" :d="patterns[trait.code][1]" :transform="`rotate(${n * 45})`" />
          </template>
          <template v-else-if="i === 3">
            <path v-for="s in [-1, 1]" :key="s" :d="patterns[trait.code][1]" :transform="`scale(${s} 1)`" />
          </template>
          <path v-else :d="patterns[trait.code][1]" />
        </g>
      </svg>
      <span
        ><b>性格</b
        ><span class="plain" aria-live="polite">{{
          active < 0 ? phrases.join(' · ') : parts[active] + ' · ' + patterns[traits[active].code][2]
        }}</span></span
      ><span v-if="!sharing" class="expand">⌄</span>
    </summary>
    <div class="key">
      <button
        v-for="(t, i) in traits"
        :key="t.code"
        type="button"
        :aria-pressed="active === i"
        @click="active = active === i ? -1 : i"
      >
        <b>{{ parts[i] }} · {{ patterns[t.code][0] }}</b
        ><span>{{ t.code }} {{ t.name }} · {{ t.label }}</span
        >{{ t.meaning }}
      </button>
    </div>
    <p>
      {{
        traits
          .slice(0, 5)
          .map(t => t.code)
          .join('')
      }}-{{ traits[5].code }} 记录这个阶段的倾向。点选一项可查看对应的花纹。
    </p>
  </details>
</template>
<script setup lang="ts">
import { computed, ref } from 'vue';
import type { personality } from './insignia';
const props = defineProps<{ sharing: boolean; traits: NonNullable<ReturnType<typeof personality>>['traits'] }>();
const active = ref(-1);
const parts = ['花心', '花瓣', '花茎', '护叶', '根系', '基座'];
// Each glyph has a stable semantic role across every issuer.
const patterns: Record<string, [string, string, string]> = {
  Rc: ['向心', 'M-9-2Q0 14 9-2M-6-7L0 0 6-7M0-9V0', '从关系中获得力量'],
  Rr: ['双环', 'M-2-5a5 5 0 1 1 0 10a5 5 0 1 1 0-10M2-5a5 5 0 1 1 0 10a5 5 0 1 1 0-10', '在意他人回应'],
  Rh: ['抱蕊', 'M-8 3Q-9-3 0-9Q9-3 8 3L0 8ZM0-2V3', '寻求安全感'],
  Rf: ['散光', 'M0-9V9M-9 0H9M-5-5L5 5M5-5L-5 5', '习惯照顾别人'],
  Eu: ['浪瓣', 'M-4-11Q-14-27 3-37Q-1-26 5-22Q9-15 4-11', '情绪自然流露'],
  Ed: ['灯芒', 'M-4-11L0-39 4-11M0-25V-13', '表达感受寻求回应'],
  Et: ['折扇', 'M-4-11L-9-28Q0-35 9-28L4-11M0-28V-13', '看场合表达情绪'],
  Ep: ['含苞', 'M0-10Q-14-19 0-25Q14-19 0-10Z', '安心时才敞开心扉'],
  Ap: ['闪电', 'M0 28L-4 40H4L0 49', '停滞时容易不安'],
  Ac: ['应枝', 'M0 28V49M-8 36L0 42 8 36', '遇事就行动'],
  Ai: ['新芽', 'M0 28Q10 39 0 49M4 38Q13 38 13 31Q5 31 4 38', '兴趣驱动'],
  Aw: ['蓄节', 'M0 28V49M-4 38H4M-4 42H4', '先观察再行动'],
  Cp: ['直刃', 'M0 48L35 20 25 38Z', '坚守原则'],
  Cr: ['相连', 'M0 48C50 44 30 23 16 37Q13 45 33 41Z', '维护关系'],
  Ct: ['卷叶', 'M0 48Q37 47 32 19Q13 26 19 36Q24 41 27 29', '先保护自己'],
  Cm: ['平衡', 'M0 48Q18 29 43 34Q28 48 0 48M6 46L34 37', '稳住局面'],
  Pf: ['锚', 'M0 48V60M-12 51Q0 67 12 51L12 56M-12 51V56', '认准一个目标'],
  Pw: ['交织', 'M0 48L-13 58 0 54 13 58 0 48ZM-6 50L5 59M6 50L-5 59', '追求多种目标'],
  Pv: ['行舟', 'M0 48Q10 59 20 52M-14 53L-8 58H12L17 54', '目标随阶段改变'],
  Ps: ['散籽', 'M0 48V52M-7 50L-10 54M7 50L10 54M-16 54L-19 57M16 54L19 57M0 56V58', '重视过程体验'],
  Sk: ['整石', 'M-21 63H21M-13 66H13', '内核稳定'],
  Sm: ['层岩', 'M-24 64H-6L0 61 6 64H24M-7 66H7', '深刻经历会改变内核'],
  Sf: ['水纹', 'M-24 64Q-18 60-12 64T0 64T12 64T24 64', '随长期环境变化'],
};
const phrases = computed(() => props.traits.slice(0, 3).map(t => patterns[t.code][2]));
</script>
<style scoped>
.temperament {
  background: transparent;
  color: var(--ink);
  font: 14px/1.65 var(--ci-normal-text);
}
summary {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 0 0 6px;
  cursor: pointer;
  list-style: none;
}
summary::-webkit-details-marker {
  display: none;
}
svg {
  width: 55px;
  flex: none;
  color: var(--print);
}
.faint {
  opacity: 0.24;
}
details[open] svg {
  width: min(27%, 120px);
}
details[open] summary {
  position: sticky;
  top: 0;
  background: var(--paper);
  z-index: 1;
}
.focused g:not(.faint) {
  stroke-width: 3.5;
}
b {
  display: block;
  font-size: 18px;
  color: var(--print);
  letter-spacing: 0.09em;
}
.plain {
  color: var(--print);
  font-size: 15px;
  font-weight: 600;
}
.expand {
  margin-left: auto;
  font-size: 20px;
}
details[open] .expand {
  transform: rotate(180deg);
}
.key {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(205px, 100%), 1fr));
  margin: 0;
  border-block: 1px solid var(--line);
}
button {
  background: none;
  font: inherit;
  color: inherit;
  border: none;
  text-align: left;
  padding: 10px;
  cursor: pointer;
}
button[aria-pressed='true'],
button:hover {
  background: color-mix(in srgb, currentColor 8%, transparent);
}
button span {
  display: block;
  font-size: 13px;
}
p {
  padding: 8px 4%;
  margin: 0;
  font-size: 13px;
}
@container char-info-viewer (width < 460px) {
  svg {
    width: 38px;
  }
  summary {
    gap: 7px;
  }
  .plain {
    font-size: 13px;
  }
}
</style>

<template>
  <dl v-if="resources.length" class="vitals">
    <div v-for="r in resources" :key="r.key" :class="[r.key, { long: r.value.length > 7 }]">
      <dt>
        <svg viewBox="0 0 48 48" aria-hidden="true" fill="currentColor" stroke-linejoin="round">
          <g v-if="r.key === 'HP'">
            <path d="M24 41C22 36 6 29 6 17C6 7 18 4 24 15C30 4 42 7 42 17C42 29 26 36 24 41Z" />
            <path d="M10 18Q12 9 19 14M4 22H16L20 17L24 29L29 20L32 22H44" class="cut" />
            <path d="M22 6L24 1L26 6L24 10ZM4 25Q6 33 17 38Q7 37 4 25M44 25Q42 33 31 38Q41 37 44 25" />
          </g>
          <g v-else-if="r.key === 'SP'">
            <path d="M27 3L12 25H22L16 45L37 19H26L35 3Z" />
            <path d="M2 9Q9 12 18 12L14 18Q6 17 2 9ZM6 19L13 20L10 25Q8 24 6 19ZM30 34L40 21L46 18Q43 29 30 34Z" />
          </g>
          <g v-else>
            <path fill-rule="evenodd" d="M24 2L39 22L24 45L9 22ZM24 8L13 22L24 38L35 22Z" />
            <path
              d="M24 11L27 20L34 22L27 24L24 35L21 24L14 22L21 20Z M8 10L9 14L13 15L9 16L8 20L7 16L3 15L7 14Z M38 26L39 31L44 32L39 33L38 38L37 33L32 32L37 31Z"
            />
            <path d="M5 20Q2 36 18 40Q8 35 5 20M43 26Q46 11 30 7Q40 12 43 26" />
          </g>
        </svg>
        <span
          >{{ compact ? '' : names[r.key] }} <small>{{ r.label }}</small></span
        >
      </dt>
      <dd>{{ r.value }}</dd>
    </div>
  </dl>
</template>
<script setup lang="ts">
import type { ResourceBox } from '../services/characterViewModel';
defineProps<{ resources: ResourceBox[]; compact?: boolean }>();
const names = { HP: '生命', SP: '体力', MP: '法力' };
</script>
<style scoped lang="scss">
.vitals {
  display: flex;
  margin: 0 var(--gutter);
  padding: 14px 0 17px;
  align-items: stretch;
  font-family: var(--serif);
}
.guild .vitals {
  padding-top: 5px;
}
.HP {
  --accent: #9a302f;
}
.SP {
  --accent: #316952;
}
.MP {
  --accent: #345d98;
}
.vitals > div {
  flex: 1 1 0;
  min-width: 0;
  display: grid;
  grid-template-columns: auto minmax(0, max-content);
  align-content: center;
  justify-content: center;
  column-gap: 9px;
  position: relative;
  padding: 0 5px;
  & + div::before {
    content: '';
    position: absolute;
    left: 0;
    top: 10%;
    height: 80%;
    width: 1px;
    background: linear-gradient(transparent, var(--line) 24% 76%, transparent);
  }
}
dt {
  display: contents;
  color: var(--accent);
}
svg {
  grid-row: 1/3;
  width: clamp(35px, 6.3cqw, 48px);
  align-self: center;
}
.cut {
  stroke: var(--paper);
  stroke-width: 2.2;
  fill: none;
  stroke-linecap: round;
}
span {
  font-size: 14px;
  letter-spacing: 0.07em;
  font-weight: 700;
  line-height: 1.3;
}
small {
  font: 600 12px var(--ci-normal-number);
  letter-spacing: 0.06em;
}
dd {
  margin: 0;
  font: 600 clamp(22px, 3.9cqw, 29px)/1.12 var(--ci-normal-number);
  letter-spacing: 0.025em;
  overflow-wrap: anywhere;
  font-variant-numeric: lining-nums tabular-nums;
}
.long dd {
  font-size: 18px;
}
@container char-info-viewer (width < 530px) {
  .vitals {
    padding-block: 10px 12px;
  }
  .vitals > div {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 2px;
    padding-inline: 2px;
  }
  dt {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 3px;
  }
  svg {
    width: clamp(17px, 5.6cqw, 25px);
  }
  span,
  small {
    font-size: clamp(11px, 3.3cqw, 14px);
    letter-spacing: 0;
  }
  dd {
    text-align: center;
    font-size: clamp(18px, 6.3cqw, 25px);
  }
  .long dd {
    font-size: 15px;
  }
}
</style>

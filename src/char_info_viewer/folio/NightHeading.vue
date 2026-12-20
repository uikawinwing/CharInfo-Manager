<template>
  <button
    class="night-head"
    type="button"
    :disabled="!collapsible"
    :aria-expanded="collapsible ? !folded : undefined"
    :aria-label="collapsible ? (folded ? '展开' : '收起') + vm.nameText + '角色卡' : undefined"
  >
    <FolioDust v-if="effectsEnabled && !folded && frame.rank >= 3" :rank="frame.rank" />
    <span v-if="folded && frame.rank >= 3" class="seal-watermark" aria-hidden="true">
      <Crest v-if="doc.kind === 'classic' || (doc.kind === 'register' && !mark.faction)" :mark="mark" small />
      <OfficeSeal v-else :kind="doc.kind" :symbol="mark.faction?.path" />
    </span>
    <span class="night-copy">
      <span v-if="frame.rank >= 3 && !folded" class="nameplate"
        ><NameFrame :rank="frame.rank"
          ><Crest
            v-if="doc.kind === 'classic' || (doc.kind === 'register' && !mark.faction)"
            :mark="mark"
            small /><OfficeSeal v-else :kind="doc.kind" :symbol="mark.faction?.path" /></NameFrame
        ><strong>{{ vm.nameText }}</strong
        ><NameFrame :rank="frame.rank" lower /></span
      ><strong v-else>{{ vm.nameText }}</strong>
      <span class="calling">{{ vm.raceText }}&ensp;·&ensp;{{ vm.classText }}</span>
      <span v-if="!folded" class="lineage"
        ><span v-for="(part, i) in vm.identityText.split(' / ')" :key="i">{{ part }}</span></span
      >
      <span v-if="folded" class="compact-rank">
        <b>Lv. {{ vm.levelText }}</b
        ><span>{{ vm.tierText }}</span>
      </span>
      <span v-else class="standing"
        ><span class="rank">Lv. {{ vm.levelText }}&ensp;{{ vm.tierText }} · {{ frame.title }}</span
        ><span class="notches" aria-hidden="true"><i v-for="n in frame.rank" :key="n" /></span
      ></span>
    </span>
    <svg v-if="collapsible" class="fold-arrow" viewBox="0 0 20 20" aria-hidden="true">
      <path d="M4 13 10 7 16 13" stroke="currentColor" stroke-width="1.5" fill="none" />
    </svg>
  </button>
</template>
<script setup lang="ts">
import type { CharacterViewModel } from '../services/characterViewModel';
import type { frameFor } from './rankFrame';
import FolioDust from './FolioDust.vue';
import NameFrame from './NameFrame.vue';
import OfficeSeal from './OfficeSeal.vue';
import Crest from './Crest.vue';
import type { documentFor } from './documents';
import type { heraldry } from './heraldry';
defineProps<{
  doc: ReturnType<typeof documentFor>;
  mark: ReturnType<typeof heraldry>;
  vm: CharacterViewModel;
  frame: ReturnType<typeof frameFor>;
  effectsEnabled?: boolean;
  folded: boolean;
  collapsible: boolean;
}>();
</script>

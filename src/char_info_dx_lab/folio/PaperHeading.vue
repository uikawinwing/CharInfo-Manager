<template>
  <button
    type="button"
    class="folio-heading"
    :disabled="sharing"
    :aria-expanded="!folded"
    :aria-label="(folded ? '展开' : '收起') + vm.nameText + '角色卡'"
    @click="emit('toggle')"
  >
    <TierFrame v-if="!folded && frame.rank >= 3 && (doc.kind !== 'army' || frame.rank === 5)" :rank="frame.rank" />
    <span v-if="doc.kind === 'army' && frame.rank !== 5 && !folded" class="imperial-band" aria-hidden="true">
      <svg
        v-if="frame.rank >= 6"
        class="imperial-wings"
        viewBox="-200 -48 400 96"
        fill="none"
        stroke="currentColor"
        stroke-width=".9"
      >
        <g v-for="side in [-1, 1]" :key="side" :transform="'scale(' + side + ' 1)'">
          <path
            d="M57-23C110-23 120-2 184-30Q172-14 160-11C135-2 93-17 57-16ZM57-10Q108-7 163-9C138 10 99-1 57-4ZM57 2Q96 2 139 4Q119 15 57 9ZM57 14H117Q104 26 57 20Z"
          />
          <path d="M58-20Q126-5 171-21M58-7L150-6M58 6L124 7M58 17H107" />
          <g v-if="frame.rank === 7">
            <path d="M58-32H188V32H58 M62 27H160L180 8V-11" stroke-dasharray="2 2" />
            <path d="M164-12Q164 4 151 4Q164 4 164 19Q164 4 177 4Q164 4 164-12Z" fill="currentColor" />
          </g>
        </g></svg
      ><i v-else /><OfficeSeal v-if="frame.rank >= 3" kind="army" band /><i v-if="frame.rank < 6" />
    </span>
    <span class="rank"
      >Lv. {{ vm.levelText }} <i /> {{ vm.tierText
      }}<span v-if="mark.theme.tier >= 1 && mark.theme.tier <= 7" class="rank-title">{{ frame.title }}</span></span
    >
    <span v-if="!folded && doc.title" class="bureau">{{ doc.title }}</span>
    <template v-if="frame.rank >= 3 && (doc.kind !== 'army' || frame.rank === 5 || folded)">
      <Crest v-if="doc.kind === 'classic'" class="office-seal" :mark="mark" :small="folded || frame.rank === 3" />
      <OfficeSeal v-else :kind="doc.kind" :symbol="doc.kind === 'register' ? mark.faction?.path : undefined" />
    </template>
    <strong class="name">{{ vm.nameText }}</strong>
    <span v-if="!folded" class="role">{{ vm.raceText }} ✧ {{ vm.classText }}</span>
    <span v-if="!folded" class="identity"
      ><span v-for="(part, i) in vm.identityText.split(' / ')" :key="i">{{ part }}</span></span
    >
    <svg v-if="!sharing" class="chevron" viewBox="0 0 20 20">
      <path d="M4 13 10 7 16 13" stroke="currentColor" stroke-width="1.6" fill="none" />
    </svg>
  </button>
</template>
<script setup lang="ts">
import Crest from '../../char_info_viewer/folio/Crest.vue';
import OfficeSeal from '../../char_info_viewer/folio/OfficeSeal.vue';
import TierFrame from '../../char_info_viewer/folio/TierFrame.vue';
import type { documentFor } from '../../char_info_viewer/folio/documents';
import type { frameFor } from '../../char_info_viewer/folio/rankFrame';
import type { heraldry } from '../../char_info_viewer/folio/heraldry';
import type { CharacterViewModel } from '../../char_info_viewer/services/characterViewModel';

defineProps<{
  doc: ReturnType<typeof documentFor>;
  frame: ReturnType<typeof frameFor>;
  mark: ReturnType<typeof heraldry>;
  vm: CharacterViewModel;
  folded: boolean;
  sharing: boolean;
}>();
const emit = defineEmits<{ toggle: [] }>();
</script>
<style lang="scss" src="../../char_info_viewer/folio/papers.scss"></style>

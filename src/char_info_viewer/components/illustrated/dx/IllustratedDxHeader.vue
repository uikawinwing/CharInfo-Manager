<template>
  <IllustratedHeader
    class="dx-header"
    :vm="vm"
    :compact="compact"
    :display-name="displayName"
    v-bind="$attrs"
    @layout-change="$emit('layoutChange')"
  />
</template>

<script setup lang="ts">
import { computed } from 'vue';

import type { CharacterViewModel } from '../../../services/characterViewModel';
import IllustratedHeader from '../default/IllustratedHeader.vue';

const props = withDefaults(defineProps<{ vm: CharacterViewModel; compact?: boolean }>(), { compact: false });
defineEmits<{ layoutChange: [] }>();
defineOptions({ inheritAttrs: false });

const displayName = computed(() => (props.compact ? props.vm.nameText.split('·', 1)[0].trim() : undefined));
</script>

<style scoped>
.dx-header.compact {
  width: 100%;
  align-items: center;
  text-align: center;
}
</style>

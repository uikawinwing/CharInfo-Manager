<script setup lang="ts">
import { computed } from 'vue';
import { flagStyles, type FlagStyle } from '../../char_info_shared/flagStyles';
import { flagFor } from '../../char_info_viewer/folio/rankFrame';
const choice = defineModel<FlagStyle>();
const props = defineProps<{ thread: string }>();
const options = computed(() => {
  const thread = /^#[0-9a-f]{6}$/i.test(props.thread) ? props.thread : '#54739a';
  return (Object.keys(flagStyles) as FlagStyle[]).map(id => ({
    id,
    name: flagStyles[id].name,
    image: flagFor(3, 'laurel', thread, id),
  }));
});
</script>
<template>
  <section class="flag-picker">
    <h3>五维挂旗</h3>
    <div role="group" aria-label="五维挂旗样式">
      <button type="button" :aria-pressed="!choice" @click="choice = undefined">跟随种族</button>
      <button
        v-for="option in options"
        :key="option.id"
        type="button"
        :aria-pressed="choice === option.id"
        @click="choice = option.id"
      >
        <span :style="{ backgroundImage: option.image }" aria-hidden="true"></span>{{ option.name }}
      </button>
    </div>
  </section>
</template>
<style scoped>
.flag-picker {
  margin: 22px 0;
  container: flags / inline-size;
}
h3 {
  font-size: 16px;
  margin: 0 0 10px;
}
div {
  display: grid;
  grid-template-columns: repeat(6, minmax(0, 1fr));
  gap: 7px;
}
button {
  display: flex;
  flex-direction: column;
  gap: 4px;
  align-items: center;
  justify-content: center;
  padding: 8px 3px;
  font-size: 14px;
  color: var(--text);
  border: 1px solid var(--border);
  background: var(--surface);
  border-radius: 9px;
  cursor: pointer;
}
button:is([aria-pressed='true'], :hover, :focus-visible) {
  background: var(--primary-soft);
  border-color: var(--primary);
  color: var(--primary);
}
span {
  width: 44px;
  height: 58px;
  background-size: contain;
  background-repeat: no-repeat;
}
@container flags (max-width:490px) {
  div {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
}
</style>

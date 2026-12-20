<template>
  <span class="cost-line">
    <template v-if="parts.length">
      <span class="label">消耗</span>
      <span v-for="(part, i) in parts" :key="i" class="payment">
        <span v-if="i" class="plus">+</span>
        <svg
          v-if="part.icon"
          :class="part.icon"
          aria-hidden="true"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="1.8"
          stroke-linecap="round"
          stroke-linejoin="round"
        >
          <path v-if="part.icon === 'attack'" d="M8 14 18 3l4-1-1 5-11 10M5 11l8 8M8 16l-5 5m-1-2 3 3M12 12l6-6" />
          <path
            v-else-if="part.icon === 'action'"
            fill="currentColor"
            stroke="none"
            d="M5 14C4 11 1 8 3 4 5 0 9 2 10 6c1 3-1 5 0 7zM5.5 16l4.7-1 .4 1.8c.3 3-4.1 3.9-4.8 1zM14 16c1-3-1-5 0-8 1-4 5-5 7-1 2 4-1 7-2 10zM14 18l4.7 1-.4 1.7c-.8 3-5.2 2-4.7-1z"
          />
          <path
            v-else-if="part.icon === 'MP'"
            fill="currentColor"
            stroke="none"
            fill-rule="evenodd"
            d="M12 1C10 5 4 10 4 14a8 8 0 1 0 16 0C20 10 14 5 12 1ZM7 14a5 5 0 0 0 5 5v-2a3 3 0 0 1-3-3Z"
          />
          <path v-else-if="part.icon === 'SP'" fill="currentColor" d="M14 2 4 14h7l-2 8L20 9h-8Z" />
          <path v-else fill="currentColor" d="M12 21 3 12C-2 5 7 0 12 7 17 0 26 5 21 12Z" /></svg
        >{{ part.text }}
      </span>
    </template>
    <template v-else>{{ text }}</template>
  </span>
</template>
<script setup lang="ts">
import { computed } from 'vue';
const props = defineProps<{ text: string }>();
const parts = computed(() => {
  if (!/^消耗 (?:\d+ 次(?:攻[击擊]|[动動]作)|\d+(?:\.\d+)?\s*[HMS]P)(?: \+ \d+(?:\.\d+)?\s*[HMS]P)*$/i.test(props.text))
    return [];
  return props.text
    .slice(3)
    .split(' + ')
    .map(text => ({
      text,
      icon: text.includes('攻') ? 'attack' : text.includes('作') ? 'action' : text.slice(-2).toUpperCase(),
    }));
});
</script>
<style scoped lang="scss">
.cost-line {
  display: flex;
  flex-wrap: wrap;
  gap: 2px 0.5em;
  align-items: center;
}
.payment {
  display: inline-flex;
  align-items: center;
  gap: 0.24em;
}
.label,
.plus {
  color: var(--muted);
}
.plus {
  margin-right: 0.24em;
}
svg {
  width: 1.1em;
  height: 1.1em;
  flex: none;
  color: var(--section);
}
.MP {
  color: #76c5ff;
}
.SP {
  color: #ffd071;
}
.HP {
  color: #ffa092;
}
.day {
  .MP {
    color: #1269ac;
  }
  .SP {
    color: #a56900;
  }
  .HP {
    color: #ac3541;
  }
}
</style>

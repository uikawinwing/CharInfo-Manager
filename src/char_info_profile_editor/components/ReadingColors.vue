<script setup lang="ts">
import { computed } from 'vue';
import { readingColors } from '../../char_info_shared/readingColors';
import { normalizeHex } from '../../char_info_shared/characterProfile';
const tone = defineModel<string>();
const props = defineProps<{ background: string; trim: string }>();
function hex(value?:string) {
  const color = normalizeHex(value ?? '');
  return /^#[0-9A-F]{6}$/.test(color) ? color : undefined;
}
const palette = computed(() => {
  const bg = hex(props.background);
  if (!bg || (tone.value && !hex(tone.value))) return;
  return readingColors(bg, hex(tone.value), hex(props.trim));
});
</script>
<template>
  <div class="ink-choice">
    <label><input type="checkbox" :checked="tone !== undefined" @change="tone = tone === undefined ? (palette?.ink ?? '#202433') : undefined"/>指定文字色调</label>
    <div v-if="tone !== undefined" class="ink-input">
      <input type="color" :value="hex(tone) ?? '#202433'" aria-label="选择文字色调" @input="tone = ($event.target as HTMLInputElement).value.toUpperCase()"/>
      <input v-model="tone" type="text" maxlength="7" aria-label="文字色调十六进制" spellcheck="false"/>
    </div>
    <div v-if="palette" class="ink-sample" :style="{background:hex(background),color:palette.ink}">
      <strong :style="{color:palette.style['--pf-accent']}">角色档案</strong>
      <span>{{!tone ? '自动配色' : hex(tone) === palette.ink ? '原色显示' : '已调整明暗'}} · 正文 {{palette.ink}} · 对比度 {{palette.ratio.toFixed(2)}}:1</span>
    </div>
    <small v-else>请输入六位十六进制颜色。</small>
  </div>
</template>
<style scoped>
.ink-choice{display:grid;gap:10px;margin:16px 0;}
label {display:flex;align-items:center;gap:8px;cursor:pointer;font-size:14px;}
input[type=checkbox]{width:18px;height:18px;min-height:18px;accent-color:var(--primary);}
.ink-input{display:grid;grid-template-columns:48px minmax(0,1fr);gap:9px;}
.ink-input input{width:100%;min-width:0;}
.ink-sample {display:flex;flex-wrap:wrap;align-items:center;gap:8px 16px;padding:14px 16px;border-radius:10px;border:1px solid var(--border);font-size:14px;line-height:1.6;}
</style>

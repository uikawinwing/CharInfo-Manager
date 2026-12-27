<template>
  <div class="start">
    <div class="start-body">
      <svg class="illustration" aria-hidden="true" viewBox="0 0 300 154" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round">
        <ellipse cx="150" cy="138" rx="98" ry="6" fill="currentColor" opacity=".09" stroke="none" />
        <g opacity=".55" stroke-dasharray="2 5"><path d="M40 93C14 31 269 0 268 84S23 123 40 93Z" /><path d="M70 20 111 39 160 12 225 49"/></g>
        <g fill="currentColor" stroke="none"><circle cx="70" cy="20" r="3"/><circle cx="160" cy="12" r="3"/><circle cx="258" cy="106" r="3"/><path d="m235 12 3 9 9 3-9 3-3 9-3-9-9-3 9-3zM48 66l2 7 7 2-7 2-2 7-2-7-7-2 7-2z"/></g>
        <g transform="rotate(-12 125 91)">
          <rect x="76" y="30" width="83" height="98" rx="7" fill="var(--surface)" />
          <path d="M89 30v98M99 51h43m-43 9h34m-34 9h28m-28 24h33m-33 9h39" opacity=".65" />
        </g>
        <g transform="rotate(10 179 78)">
          <rect x="135" y="21" width="84" height="108" rx="8" fill="var(--surface)" />
          <path d="M143 29h68v92h-68z" fill="var(--primary-soft)" opacity=".8" />
          <path d="M152 105V70a25 25 0 0 1 50 0v35Z" opacity=".6"/>
          <path d="M154 105q1-13 13-17l4-5c-7-3-8-10-7-17q2-11 12-12 16 0 15 17l3 13q-5 2-10 0l4 4q11 4 12 17Z" stroke="none" fill="currentColor" opacity=".8"/>
          <path d="m177 32 2 5 5 2-5 2-2 5-2-5-5-2 5-2zM170 113h14" />
        </g>
        <path d="m114 88 5 14 14 5-14 5-5 14-5-14-14-5 14-5z" fill="var(--surface)" />
      </svg>
      <h2>开始编辑角色档案</h2>
      <p>打开世界书或角色档案 JSON，也可以从空白角色开始。</p>
      <div class="choices">
        <button type="button" @click="emit('open')"><ToolIcon name="folder" />{{ writable ? '打开世界书 / 档案' : '导入世界书 / 档案' }}</button>
        <button type="button" @click="emit('create')"><ToolIcon name="plus" />新建角色</button>
      </div>
      <div v-if="names.length" class="saved">
        <button type="button" @click="emit('browse')">本机档案 · {{ names.length }}<ToolIcon name="arrow" /></button>
        <button v-for="name in names.slice(0,3)" :key="name" type="button" @click="emit('create', name)"><ToolIcon name="file"/><span>{{ name }}</span></button>
      </div>
      <small v-else>JSON 在本机处理，不会上传到网站</small>
    </div>
  </div>
</template>
<script setup lang="ts">
import ToolIcon from './ToolIcon.vue';
defineProps<{ names: string[]; writable: boolean }>();
const emit = defineEmits<{ open: []; create: [name?: string]; browse: [] }>();
</script>
<style scoped>
.start { min-height:100%; display:grid; place-items:center; padding:28px; background:radial-gradient(ellipse at 50% 44%,rgb(var(--ci-primary-rgb) / 8%),transparent 64%),radial-gradient(var(--border) .75px,transparent .9px) center/22px 22px,var(--bg); }
.start-body { text-align:center; width:min(100%,490px); }
.illustration { width:min(62%,300px); color:var(--primary); }
h2 { margin:18px 0 0; font-size:clamp(24px,2.3vw,34px); letter-spacing:.02em; }
p { margin:10px 0 26px; color:var(--text-secondary); font-size:15px; line-height:1.6; }
.choices { display:flex; justify-content:center; gap:12px; }
button { cursor:pointer; display:inline-flex; align-items:center; justify-content:center; gap:9px; border:1px solid var(--border-strong); background:var(--surface); color:var(--text); border-radius:9px; min-height:48px; padding:0 20px; font-weight:650; font-size:16px; }
.choices button:first-child { background:var(--primary); color:var(--ci-on-primary); border-color:transparent; }
button:hover { border-color:var(--primary); background:var(--surface-soft); }
.choices button:first-child:hover { background:var(--primary-strong); }
small { display:block; margin-top:18px; color:var(--text-muted); font-size:13px; }
.saved { margin:28px auto 0; max-width:370px; padding-top:12px; border-top:1px solid var(--border); }
.saved button { justify-content:flex-start; width:100%; min-height:36px; border:none; padding:5px 10px; background:none; font-size:14px; }
.saved button:first-child { justify-content:space-between; color:var(--text-muted); font-weight:500; }
.saved button:hover { background:var(--surface-soft); }
.saved span { overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
@media(max-width:900px),(max-height:590px) {
  .start { padding:12px; }
  .illustration { width:124px; }
  h2 { font-size:20px; margin:3px 0; }
  p { font-size:13px; margin:4px auto 12px; }
  .choices {gap:8px; flex-wrap:wrap;}
  button { min-height:40px; font-size:14px; padding:0 10px; gap:6px; }
  small,.saved { margin-top:8px; padding:0; }
  .saved button:not(:first-child) {display:none;}
}
</style>

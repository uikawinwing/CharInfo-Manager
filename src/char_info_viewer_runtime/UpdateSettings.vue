<template>
  <div class="char-info-settings-rows">
    <label class="char-info-settings-switch">
      <span>
        <strong>自动更新</strong>
        <small>默认关闭。开启后，会在下次启动时安装已发现的新版本。</small>
      </span>
      <input
        type="checkbox"
        role="switch"
        :checked="autoUpdateEnabled"
        :disabled="state.installing"
        @change="emit('update:autoUpdateEnabled', ($event.target as HTMLInputElement).checked)"
      />
    </label>
  </div>

  <section class="char-info-settings-rows update-version-panel" aria-label="角色管理库版本">
    <dl class="update-version-list">
      <div>
        <dt>当前运行版本</dt>
        <dd>{{ state.currentVersion ?? '开发版' }}</dd>
      </div>
      <div>
        <dt>支持的档案格式</dt>
        <dd>{{ PROFILE_FORMAT_RANGE }}</dd>
      </div>
      <div>
        <dt>最新正式版</dt>
        <dd>{{ state.latestVersion ?? '尚未检查到' }}</dd>
      </div>
      <div>
        <dt>上次成功检查</dt>
        <dd>{{ lastCheckedLabel }}</dd>
      </div>
    </dl>
    <div class="update-check-area">
      <div class="update-actions">
        <button
          v-if="newVersion || state.installing"
          class="update-check-button update-install-button"
          type="button"
          :disabled="busy"
          :aria-busy="state.installing"
          aria-describedby="char-info-update-result"
          @click="emit('install')"
        >
          {{ state.installing ? '正在更新…' : `更新至 ${newVersion}` }}
        </button>
        <button
          class="update-check-button"
          type="button"
          :disabled="busy"
          :aria-busy="state.checking"
          aria-describedby="char-info-update-result"
          @click="emit('check')"
        >
          {{ state.checking ? '正在检查…' : '检查更新' }}
        </button>
      </div>
      <p
        id="char-info-update-result"
        class="update-result"
        :class="{ error: state.error || state.installError }"
        role="status"
        aria-live="polite"
        aria-atomic="true"
      >
        {{ resultLabel }}
      </p>
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed } from 'vue';

import { PROFILE_FORMAT_RANGE } from '../char_info_shared/characterProfile';
import { compareVersions, describeUpdate, isStableVersion, type UpdateView } from './selfUpdate';

const props = defineProps<{
  state: UpdateView;
  autoUpdateEnabled: boolean;
}>();

const emit = defineEmits<{
  'update:autoUpdateEnabled': [enabled: boolean];
  check: [];
  install: [];
}>();

const busy = computed(() => props.state.checking || props.state.installing);
const newVersion = computed(() => {
  const { currentVersion, latestVersion } = props.state;
  return isStableVersion(currentVersion) && isStableVersion(latestVersion) && compareVersions(latestVersion, currentVersion) > 0
    ? latestVersion : null;
});

const lastCheckedLabel = computed(() =>
  props.state.lastCheckedAt === null ? '尚未检查' : new Date(props.state.lastCheckedAt).toLocaleString('zh-CN'),
);

const resultLabel = computed(() => describeUpdate(props.state, props.autoUpdateEnabled));
</script>

<style scoped>
.update-version-panel {
  min-width: 0;
}

.update-version-list {
  display: grid;
  gap: 16px;
  margin: 0;
  padding: 18px 14px;
}

.update-version-list > div {
  display: grid;
  grid-template-columns: minmax(110px, 1fr) minmax(0, 1fr);
  align-items: baseline;
  gap: 12px;
}

.update-version-list dt {
  color: var(--ci-text-muted);
  font-size: 0.88rem;
  line-height: 1.5;
}

.update-version-list dd {
  min-width: 0;
  margin: 0;
  overflow-wrap: anywhere;
  color: var(--ci-text);
  font-size: 0.9rem;
  line-height: 1.5;
}

.update-check-area {
  display: grid;
  justify-items: start;
  gap: 12px;
  padding: 16px 14px;
  border-top: 1px solid var(--ci-border);
}

.update-check-button {
  min-width: 124px;
  min-height: 44px;
  cursor: pointer;
}

.update-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
}

.update-check-button:not(:disabled):hover {
  border-color: var(--ci-primary);
  background: var(--ci-primary-soft);
}

.update-check-button:not(:disabled):active {
  background: var(--ci-surface-soft);
}

.update-install-button {
  min-width: 180px;
  color: var(--ci-on-primary);
  background: var(--ci-primary);
  border-color: var(--ci-primary);
}

.update-install-button:not(:disabled):hover,
.update-install-button:not(:disabled):active {
  color: var(--ci-on-primary);
  background: var(--ci-primary-strong);
  border-color: var(--ci-primary-strong);
}

.update-check-button:disabled {
  cursor: wait;
  opacity: 0.65;
}

.update-check-button:focus-visible {
  outline: 2px solid var(--ci-primary);
  outline-offset: 3px;
}

.update-result {
  min-height: 3em;
  margin: 0;
  overflow-wrap: anywhere;
  color: var(--ci-text-secondary);
  font-size: 0.88rem;
  line-height: 1.5;
}

.update-result.error {
  color: var(--ci-danger);
}

@media (max-width: 480px) {
  .update-version-list > div {
    grid-template-columns: minmax(0, 1fr);
    gap: 4px;
  }
}
</style>

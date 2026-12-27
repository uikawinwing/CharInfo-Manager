<template>
  <div class="gallery-step" :class="{ 'flash-mode': props.flashMode }">
    <p v-if="props.flashMode" class="flash-mode-guidance">
      粘贴图片直链即可。第一张会作为主立绘；第一张可用静态图片会自动用于头像和角色库封面。
    </p>
    <section v-if="!props.flashMode" class="image-source-chooser">
      <h3 class="gallery-heading">添加立绘</h3>
      <div class="source-choice-grid" :class="{ 'website-choices': website }" role="group" aria-label="添加图片的方式">
        <button
          type="button"
          class="source-choice"
          :class="{ active: sourceMode === 'links' }"
          :aria-pressed="sourceMode === 'links'"
          @click="sourceMode = 'links'"
        >
          <svg aria-hidden="true" viewBox="0 0 24 24"><path d="m9 15 6-6M7 13l-2 2a4.2 4.2 0 0 0 6 6l4-4a4.2 4.2 0 0 0 0-6M17 11l2-2a4.2 4.2 0 0 0-6-6L9 7a4.2 4.2 0 0 0 0 6"/></svg>
          <strong>{{ website ? '粘贴链接' : '粘贴图片链接' }}</strong>
        </button>
        <button
          type="button"
          class="source-choice"
          :class="{ active: sourceMode === 'upload' }"
          :aria-pressed="sourceMode === 'upload'"
          @click="sourceMode = 'upload'"
        >
          <svg aria-hidden="true" viewBox="0 0 24 24"><path d="M12 16V3m-5 5 5-5 5 5M4 15v4a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-4"/></svg>
          <strong>{{ website ? '本地上传' : '上传本地图片' }}</strong>
        </button>
        <button
          v-if="website"
          type="button"
          class="source-choice"
          :class="{ active: sourceMode === 'albums' }"
          :aria-pressed="sourceMode === 'albums'"
          @click="sourceMode = 'albums'"
        >
          <svg aria-hidden="true" viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="9" r="1.5"/><path d="m4 18 5-5 3 3 4-5 5 6"/></svg>
          <strong>我的图库</strong>
        </button>
      </div>
      <div v-if="website && sourceMode !== 'links'" class="website-account">
        <template v-if="account.status === 'required'">
          <span>{{ sourceMode === 'albums' ? '登录后可直接选用已有图库中的图片。' : '保存并上传时需要登录。' }}</span>
          <a :class="sourceMode === 'albums' ? 'primary-button' : 'sign-in-link'" href="/api/auth/discord?returnTo=%2Feditor%2F%3Fsigned-in%3D1" target="_blank" rel="noopener noreferrer">用 Discord 登录</a>
          <button class="toolbar-button" type="button" @click="refreshAccount">已登录，刷新账号</button>
        </template>
        <template v-else-if="account.status === 'error'">
          <span role="alert">{{ account.message }}</span>
          <button type="button" class="toolbar-button" @click="refreshAccount">重试</button>
        </template>
        <span v-else-if="account.status === 'connected'">当前账号 · {{ account.accountName }}</span>
        <span v-else role="status">正在读取账号…</span>
      </div>
      <AccountGalleryPicker
        v-if="website && sourceMode === 'albums' && account.accountId"
        :account-id="account.accountId"
        @add="addAccountImages"
        @close="sourceMode = 'links'"
        @auth-expired="refreshAccount"
      />
      <p v-if="pickedMessage && sourceMode === 'links'" class="source-choice-notice" role="status">{{ pickedMessage }}</p>
      <p v-if="sourceMode === 'links' && remoteGalleryUrl.trim()" class="source-choice-notice">
        当前角色也使用远程图库。这里添加的图片会保存在角色档案中，不会改动原图库。
      </p>
      <p v-if="galleryBlock || (showMediaError && website && sourceMode !== 'links')" ref="galleryWarning" class="url-error" tabindex="-1" role="alert">{{ galleryBlock || '请先选择图片或视频。' }}</p>
    </section>

    <section
      v-if="!props.flashMode"
      :style="{ display: sourceMode === 'upload' ? '' : 'none' }"
      class="gallery-storage-panel"
    >
      <div class="imgbed-topline">
        <div class="imgbed-topline-copy">
          <strong v-if="imgbedAlbumId">ImgBed 图库</strong>
          <small v-if="uploadPanel?.hasUnsavedChanges">保存时同步图库</small>
          <small v-else-if="imgbedPreview && !galleryBlock">已同步 · {{ imgbedPreview.gallery.length }} 张图片或视频</small>
          <small v-else-if="imgbedAlbumId">已绑定图库</small>
          <small v-else>选择后可先预览和调整构图，保存时才会上传。</small>
        </div>
        <div v-if="imgbedAlbumId" class="imgbed-topline-actions">
          <button
            type="button"
            class="toolbar-button"
            :disabled="imgbedBusy || uploadPanel?.hasUnsavedChanges"
            @click="refreshImgbed"
          >
            {{ imgbedBusy ? '刷新中…' : '↻ 刷新图库' }}
          </button>
        </div>
      </div>
      <ImgbedUploadPanel
        v-if="uploadOpened"
        ref="uploadPanel"
        :bridge="props.imgbedUploadBridge"
        :remote-gallery-url="remoteGalleryUrl"
        :character-name="characterName"
        :gallery-preview="imgbedPreview"
        @update:remote-gallery-url="updateRemoteUrl"
      />
      <p v-if="imgbedStatus && !uploadPanel?.hasUnsavedChanges" class="gallery-storage-message" role="status">{{ imgbedStatus }}</p>
      <section v-if="imgbedPreview && imgbedAlbumId && !galleryBlock && !uploadPanel?.hasUnsavedChanges" class="role-panel imgbed-compact-roles">
        <div class="panel-heading"><h3>图片用途</h3></div>
        <div class="role-grid">
          <label class="field">
            <span class="field-label">主立绘</span>
            <span class="imgbed-main-portrait" :title="remoteMainPortraitLabel">{{ remoteMainPortraitLabel }}</span>
            <small>图库中第一张显示的图片，可在上方调整顺序</small>
          </label>
          <label class="field">
            <span class="field-label">状态栏头像</span>
            <select :value="currentRemoteAvatarChoice" aria-label="选择状态栏头像" @change="onRemoteAvatarChange">
              <option value="default">图库默认头像</option>
              <option v-for="option in remoteOptions" :key="option.index" :value="String(option.index)">
                {{ option.label }}
              </option>
              <option v-if="currentRemoteAvatarChoice === 'existing'" value="existing">保留现有头像</option>
            </select>
          </label>
          <label class="field">
            <span class="field-label">角色库封面</span>
            <select :value="currentRemoteCoverChoice" aria-label="选择角色库封面" @change="onRemoteCoverChange">
              <option value="default">图库默认封面</option>
              <option v-for="option in remoteOptions" :key="option.index" :value="String(option.index)">
                {{ option.label }}
              </option>
              <option v-if="currentRemoteCoverChoice === 'existing'" value="existing">保留现有封面</option>
            </select>
          </label>
        </div>
      </section>
      <div v-if="pendingImgbedSelection" class="imgbed-confirm">
        <p>此图库属于「{{ pendingImgbedSelection.payload.characterName }}」，确定用于当前角色？</p>
        <button type="button" class="toolbar-button" @click="confirmImgbedSelection">确认使用</button>
        <button type="button" class="toolbar-button" @click="cancelImgbedSelection">取消</button>
      </div>
      <div class="imgbed-website-link">
        <a :href="`${IMG_BED_ORIGIN}/account/?view=albums`" target="_blank" rel="noopener noreferrer">去网站管理全部图库 ↗</a>
      </div>
      <details class="imgbed-extra-settings">
        <summary>{{ website ? '手动设置图库链接' : (imgbedAlbumId ? '更换图库 / 手动设置' : '使用已有图库 / 手动设置') }}</summary>
        <div class="imgbed-actions">
          <button v-if="!website" type="button" class="toolbar-button" :disabled="imgbedBusy || uploadPanel?.hasUnsavedChanges" @click="selectImgbed()">
            {{ imgbedAlbumId ? '更换图库' : '选择已有图库' }}
          </button>
          <button
            v-if="imgbedAlbumId"
            type="button"
            class="toolbar-button"
            :disabled="imgbedBusy || uploadPanel?.hasUnsavedChanges"
            @click="disconnectImgbed"
          >
            解除图库绑定
          </button>
          <button v-if="imgbedBusy" type="button" class="toolbar-button" @click="cancelImgbedSelection">
            取消操作
          </button>
        </div>
        <label class="field">
          <span class="field-label">图库 URL</span>
          <input
            ref="remoteInput"
            :disabled="uploadPanel?.hasUnsavedChanges"
            :aria-invalid="showMediaError && sourceMode === 'upload'"
            :aria-describedby="showMediaError && sourceMode === 'upload' ? 'remote-url-error' : undefined"
            :value="remoteGalleryUrl"
            type="url"
            inputmode="url"
            autocomplete="off"
            spellcheck="false"
            placeholder="粘贴 ImgBed 公开图库链接"
            @input="onRemoteGalleryInput"
          />
        </label>
        <p v-if="showMediaError && sourceMode === 'upload'" id="remote-url-error" class="url-error" role="alert">
          请粘贴 ImgBed 公开图库链接，或选择本地图片或视频。
        </p>
      </details>
    </section>
    <div v-if="sourceMode === 'links' || props.flashMode" class="batch-toolbar" :class="{ active: batchMode }">
      <button type="button" class="add-image-button" @click="addImage">＋ 添加一张图片</button>
      <button
        v-if="!props.flashMode && (gallery.length > 1 || batchMode || mainViewerImageId === null)"
        type="button"
        class="toolbar-button"
        :aria-pressed="batchMode"
        @click="toggleBatchMode"
      >
        {{ batchMode ? '完成批量选择' : '批量选择' }}
      </button>
      <template v-if="batchMode">
        <span class="selection-count">已选择 {{ selectedIds.length }} 张</span>
        <button
          type="button"
          class="toolbar-button"
          :disabled="selectedIds.length === 0"
          @click="applyBatchVisibility(true)"
        >
          显示于角色卡
        </button>
        <button
          type="button"
          class="toolbar-button"
          :disabled="selectedIds.length === 0"
          @click="applyBatchVisibility(false)"
        >
          仅相册
        </button>
        <button type="button" class="toolbar-button quiet" @click="selectAll">全选</button>
        <button type="button" class="toolbar-button quiet" :disabled="selectedIds.length === 0" @click="clearSelection">
          清空
        </button>
      </template>
      <small v-if="batchMessage" class="batch-message">{{ batchMessage }}</small>
    </div>

    <div v-if="sourceMode === 'links' || props.flashMode" ref="galleryList" class="gallery-list">
      <article
        v-for="(image, index) in gallery"
        :key="image.id"
        v-bind="imageDrag.row(image.id, index)"
        class="gallery-card"
        :class="{ selected: selectedIds.includes(image.id) }"
      >
        <label v-if="batchMode" class="batch-check" :aria-label="`选择第 ${index + 1} 张图片`">
          <input :checked="selectedIds.includes(image.id)" type="checkbox" @change="toggleSelection(image.id)" />
        </label>

        <div class="image-preview" v-bind="imageDrag.handle(image.id)">
          <video
            v-if="galleryPreviewMediaKind(image) === 'video'"
            :key="`${image.id}:${image.previewSourceIndex}:${resolveGalleryPreviewUrl(image)}`"
            :ref="element => setGalleryPreviewElement(image, element)"
            :data-gallery-image-id="image.id"
            :src="resolveGalleryPreviewUrl(image)"
            :aria-label="`预览视频：${image.title || `第 ${index + 1} 张立绘`}；鼠标悬停播放，触屏点击播放或暂停`"
            muted
            loop
            playsinline
            preload="metadata"
            role="button"
            tabindex="0"
            title="鼠标悬停播放；触屏点击播放或暂停"
            @pointerenter="onGalleryVideoPointerEnter(image, $event)"
            @pointerleave="onGalleryVideoPointerLeave(image, $event)"
            @pointerup="onGalleryVideoPointerUp(image, $event)"
            @keydown.enter.prevent="toggleGalleryVideo(image)"
            @keydown.space.prevent="toggleGalleryVideo(image)"
            @loadeddata="onGalleryPreviewLoad(image)"
            @error="onGalleryPreviewError(image)"
          ></video>
          <img
            v-else-if="resolveGalleryPreviewUrl(image)"
            :key="`${image.id}:${image.previewSourceIndex}:${resolveGalleryPreviewUrl(image)}`"
            :ref="element => setGalleryPreviewElement(image, element)"
            :data-gallery-image-id="image.id"
            :src="resolveGalleryPreviewUrl(image)"
            draggable="false"
            :alt="image.title || `第 ${index + 1} 张立绘`"
            loading="lazy"
            referrerpolicy="no-referrer"
            @load="onGalleryPreviewLoad(image)"
            @error="onGalleryPreviewError(image)"
          />
          <svg v-else width="25" height="25" aria-hidden="true" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.5" fill="none"><rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="9" r="1.5"/><path d="m4 18 5-5 3 3 4-5 5 6"/></svg>
          <span v-if="galleryPreviewMediaKind(image) === 'video'" class="gallery-media-kind" aria-hidden="true">▶</span>
        </div>

        <div class="gallery-content">
          <div class="gallery-card-heading">
            <div class="usage-pills" aria-label="图片用途">
              <span v-if="mainViewerImageId === image.id" class="usage-pill primary">主立绘</span>
              <span v-if="mainViewerImageId !== image.id" class="usage-pill" :class="{ album: !isViewerVisible(image) }">
                {{ isViewerVisible(image) ? '显示于角色卡' : '仅相册' }}
              </span>
              <span v-if="avatarImageId === image.id" class="usage-pill">头像</span>
              <span v-if="coverImageId === image.id" class="usage-pill">封面</span>
              <span v-if="galleryPreviewMediaKind(image) === 'video'" class="usage-pill media">视频</span>
            </div>
            <div v-if="gallery.length > 1" class="gallery-actions" role="group" :aria-label="`第 ${index + 1} 张图片`">
              <span class="drag-grip" v-bind="imageDrag.handle(image.id)" title="拖动这张图片调整顺序">拖动排序</span>
              <button type="button" title="上移图片" aria-label="上移图片" :disabled="index === 0" @click="moveImage(index, -1)">↑</button>
              <button type="button" title="下移图片" aria-label="下移图片" :disabled="index === gallery.length - 1" @click="moveImage(index, 1)">↓</button>
              <button class="danger" type="button" aria-label="移除图片" @click="removeImage(index)">移除</button>
            </div>
          </div>

          <div class="gallery-fields">
            <div class="source-list">
              <div v-for="(_source, sourceIndex) in expandedSources.has(image.id) ? image.sources : image.sources.slice(0, 1)" :key="sourceIndex" class="field">
                <span v-if="expandedSources.has(image.id) || !props.flashMode" class="field-label">
                  {{ sourceIndex === 0 ? '图片地址' : `备用地址 ${sourceIndex}` }}
                  <small v-if="expandedSources.has(image.id)">{{ sourceIndex === 0 ? '首选' : '前一个地址加载失败时使用' }}</small>
                </span>
                <span class="source-input-row">
                  <input
                    :ref="el => { if (index === 0 && sourceIndex === 0) urlInput = el as HTMLInputElement | null; }"
                    v-model="image.sources[sourceIndex]"
                    :aria-label="sourceIndex === 0 ? `第 ${index + 1} 张图片地址` : `第 ${index + 1} 张图片的备用地址 ${sourceIndex}`"
                    :aria-invalid="showMediaError && index === 0 && sourceIndex === 0"
                    :aria-describedby="showMediaError && index === 0 && sourceIndex === 0 ? 'gallery-url-error' : undefined"
                    type="url"
                    inputmode="url"
                    autocomplete="off"
                    placeholder="粘贴直链 https://…"
                    @input="onGallerySourceInput(image)"
                  />
                  <span v-if="expandedSources.has(image.id) && image.sources.length > 1" class="source-order-actions">
                    <button
                      type="button"
                      class="source-order-button"
                      :disabled="sourceIndex === 0"
                      :aria-label="`上移第 ${sourceIndex + 1} 个图片地址`"
                      title="提高优先级"
                      @click="moveImageSource(image, sourceIndex, -1)"
                    >
                      ↑
                    </button>
                    <button
                      type="button"
                      class="source-order-button"
                      :disabled="sourceIndex === image.sources.length - 1"
                      :aria-label="`下移第 ${sourceIndex + 1} 个图片地址`"
                      title="降低优先级"
                      @click="moveImageSource(image, sourceIndex, 1)"
                    >
                      ↓
                    </button>
                    <button
                      type="button"
                      class="remove-source-button"
                      :disabled="image.sources.length === 1"
                      :aria-label="`删除第 ${sourceIndex + 1} 个图片地址`"
                      title="删除这个地址"
                      @click="removeImageSource(image, sourceIndex)"
                    >
                      ×
                    </button>
                  </span>
                </span>
                <span v-if="showMediaError && index === 0 && sourceIndex === 0" id="gallery-url-error" class="url-error" role="alert">
                  请填写能直接打开的图片网址，或切换到「{{ website ? '本地上传' : '上传本地图片' }}」。
                </span>
              </div>
              <div class="source-tools">
                <button type="button" class="source-toggle" :aria-expanded="expandedSources.has(image.id)" @click="toggleSources(image, $event)">
                  {{ expandedSources.has(image.id) ? '收起备用地址 ▴' : image.sources.length > 1 ? `备用地址 (${image.sources.length - 1}) ▾` : '＋ 添加备用地址' }}
                </button>
                <button v-if="expandedSources.has(image.id)" type="button" class="add-source-button" @click="addImageSource(image, $event)">
                  ＋ 再加一个地址
                </button>
              </div>
            </div>
            <label v-if="!props.flashMode" class="field">
              <span class="field-label">图片标题</span>
              <input v-model="image.title" type="text" :aria-label="`第 ${index + 1} 张图片标题`" placeholder="图片标题" autocomplete="off" />
            </label>
          </div>
        </div>
      </article>
    </div>

    <details v-if="!props.flashMode && sourceMode === 'links'" class="role-panel local-roles">
      <summary>
        <strong>图片用途</strong>
        <span>主立绘 {{ imagePosition(mainViewerImageId, '未设置') }}</span>
        <span>头像 {{ imagePosition(avatarImageId, linkedToGallery(avatarUrl) ? 'ImgBed' : avatarUrl ? '独立地址' : '未设置') }}</span>
        <span>封面 {{ imagePosition(coverImageId, linkedToGallery(coverUrl) ? 'ImgBed' : coverUrl ? '沿用现有' : '自动') }}</span>
      </summary>

      <div class="role-grid">
        <label class="field">
          <span class="field-label">主立绘</span>
          <select :value="mainViewerImageId ?? ''" @change="onMainPortraitChange">
            <option v-for="(image, index) in gallery" :key="image.id" :value="image.id">
              第 {{ index + 1 }} 张 · {{ image.title || `图片 ${index + 1}` }}
            </option>
          </select>
          <small>角色卡先显示这张图片或视频。</small>
        </label>

        <label class="field">
          <span class="field-label">状态栏头像</span>
          <select :value="linkedToGallery(avatarUrl) ? 'remote' : avatarSelection" @change="onAvatarSelectionChange">
            <option value="">不设置</option>
            <option v-for="image in staticImages" :key="image.id" :value="`gallery:${image.id}`">
              第 {{ indexForImage(image) + 1 }} 张 · {{ image.title || `图片 ${indexForImage(image) + 1}` }}
            </option>
            <option v-if="linkedToGallery(avatarUrl)" value="remote">沿用 ImgBed 头像</option>
            <option value="custom">使用独立 URL</option>
          </select>
          <small>只列出静态图片；视频不会写入状态栏头像。</small>
        </label>

        <label class="field">
          <span class="field-label">角色库封面</span>
          <select :value="coverSelection" @change="onCoverSelectionChange">
            <option value="">自动选择</option>
            <option v-for="image in staticImages" :key="image.id" :value="`gallery:${image.id}`">
              第 {{ indexForImage(image) + 1 }} 张 · {{ image.title || `图片 ${indexForImage(image) + 1}` }}
            </option>
          </select>
          <small>未指定时使用头像或第一张静态图。</small>
        </label>
      </div>

      <label v-if="avatarSelection === 'custom' && !linkedToGallery(avatarUrl)" class="field custom-avatar-field">
        <span class="field-label">独立头像 URL</span>
        <input
          :value="avatarUrl"
          type="url"
          inputmode="url"
          autocomplete="off"
          placeholder="https://…/avatar.webp"
          @input="emit('update:avatarUrl', ($event.target as HTMLInputElement).value)"
        />
      </label>
    </details>

    <div v-if="sourceMode === 'links' || props.flashMode" class="image-host-links">
      <span>粘贴能直接打开图片的 URL</span>
      <span class="info-bubble">
        <button
          type="button"
          class="info-bubble-button"
          aria-label="什么是图片直链？"
          aria-describedby="gallery-direct-link-help"
        >ⓘ</button>
        <span id="gallery-direct-link-help" class="info-bubble-panel" role="tooltip">
          打开图片直链时，浏览器会直接显示图片。若打开后看到相册或分享页，请复制图床提供的「直接链接」。
          <code>https://files.catbox.moe/abc123.webp</code>
          <code>https://i.ibb.co/example/portrait.png</code>
        </span>
      </span>
      <a href="https://catbox.moe/" target="_blank" rel="noopener noreferrer">Catbox</a>
      <a href="https://imgbb.com/" target="_blank" rel="noopener noreferrer">ImgBB</a>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { useGalleryDrag } from './useGalleryDrag';
import ImgbedUploadPanel from './ImgbedUploadPanel.vue';
import AccountGalleryPicker from './AccountGalleryPicker.vue';
import type { ImgbedUploadBridge, ImgbedUploadState } from '../services/imgbedUploadBridge';
import type { RemoteGalleryImage, RemoteGalleryPayload } from '../../char_info_shared/remoteGallery';
import { refreshRemoteGallery } from '../../char_info_viewer/services/remoteGalleryService';
import {
  createImgbedBridge,
  displayImgbedMediaTitle,
  IMG_BED_CONNECTION_TIMEOUT_MS,
  IMG_BED_ORIGIN,
  parseImgbedGalleryUrl,
} from '../services/imgbedBridge';

import {
  normalizePortraitMediaUrlForBrowser,
  type NormalizedPortraitMedia,
  type PortraitMediaKind,
} from '../../char_info_viewer/services/imageUrl';
import {
  createMediaSourceTimeout,
  nextMediaSourceIndex,
  type MediaSourceTimeout,
} from '../../char_info_viewer/services/mediaSourceFallback';
import {
  firstStaticImage,
  firstViewerImage,
  isViewerVisible,
  preferredStaticImageUrl,
  setMainViewerImage,
  setViewerVisibility,
  type EditableGalleryImage,
} from '../galleryEditor';

const props = withDefaults(
  defineProps<{
    gallery: EditableGalleryImage[];
    avatarUrl: string;
    coverUrl: string;
    remoteGalleryUrl: string;
    characterName: string;
    debugEnabled: boolean;
    flashMode?: boolean;
    hasValidMedia?: boolean;
    imgbedBridge?: ReturnType<typeof createImgbedBridge>;
    imgbedUploadBridge?: ImgbedUploadBridge;
  }>(),
  {
    flashMode: false,
    imgbedBridge: undefined,
    imgbedUploadBridge: undefined,
  },
);

const website = !!props.imgbedUploadBridge && 'website' in props.imgbedUploadBridge;
const account = ref<ImgbedUploadState>({ status: 'idle' });
const pickedMessage = ref('');
const sourceMode = ref<'links' | 'upload' | 'albums'>(props.remoteGalleryUrl.trim() ? 'upload' : 'links');
function refreshAccount() {
  if (website) void props.imgbedUploadBridge?.status();
}
const unsubscribe = website ? props.imgbedUploadBridge?.subscribe(value => { account.value = value; }) : undefined;
onBeforeUnmount(() => unsubscribe?.());
watch(sourceMode, mode => {
  pickedMessage.value = '';
  if (mode !== 'links') refreshAccount();
}, { immediate: true, flush: 'sync' });
const uploadOpened = ref(sourceMode.value === 'upload');
watch(sourceMode, mode => { if (mode === 'upload') uploadOpened.value = true; });
const uploadPanel = ref<InstanceType<typeof ImgbedUploadPanel> | null>(null);
const galleryWarning = ref<HTMLElement | null>(null);
const refreshFailed = ref(false);
const galleryBlock = computed(() => {
  if (uploadPanel.value?.hasUnsavedChanges && !uploadPanel.value.draftImages.length) return '请至少保留一项，或撤销图库更改。';
  if (imgbedAlbumId.value && (refreshFailed.value || !imgbedPreview.value || imgbedBusy.value)) {
    return imgbedBusy.value ? '正在核对 ImgBed 图库…' : '尚未核实 ImgBed 图库。请刷新图库，或在下方手动设置中解除绑定。';
  }
  return '';
});
const urlInput = ref<HTMLInputElement | null>(null);
const remoteInput = ref<HTMLInputElement | null>(null);
const showMediaError = ref(false);
watch([sourceMode, () => props.hasValidMedia], () => { showMediaError.value = false; });

async function reportMissingMedia() {
  if (galleryBlock.value) {
    sourceMode.value = 'upload';
    await nextTick();
    galleryWarning.value?.focus();
    return;
  }
  showMediaError.value = true;
  await nextTick();
  if (website && sourceMode.value !== 'links') {
    await nextTick();
    galleryWarning.value?.focus();
    return;
  }
  const input = sourceMode.value === 'upload' ? remoteInput.value : urlInput.value;
  const details = input?.closest('details');
  if (details) details.open = true;
  input?.focus();
}

defineExpose({
  remoteImages: computed(() => uploadPanel.value?.hasUnsavedChanges ? uploadPanel.value.draftImages : imgbedPreview.value?.gallery ?? []),
  pendingSummary: computed(() => uploadPanel.value?.pendingSummary),
  showUploads: () => { sourceMode.value = 'upload'; },
  uploading: computed(() => uploadPanel.value?.uploadRunning),
  cancelUpload: () => uploadPanel.value?.cancel(),
  requireConnection: () => uploadPanel.value?.requireConnection(),
  reportMissingMedia,
  galleryBlock,
  hasUnsavedUploads: computed(() => uploadPanel.value?.hasUnsavedChanges || uploadPanel.value?.hasPendingMedia),
  saveUploads: () => uploadPanel.value?.save(),
  hasPendingUploadMedia: computed(() => uploadPanel.value?.hasPendingMedia ?? false),
});

const emit = defineEmits<{
  'update:gallery': [value: EditableGalleryImage[]];
  'update:avatarUrl': [value: string];
  'update:coverUrl': [value: string];
  'update:remoteGalleryUrl': [value: string];
}>();

const gallery = computed({
  get: () => props.gallery,
  set: value => emit('update:gallery', value),
});

const imageDrag = useGalleryDrag(() => gallery.value, moveImage);
const expandedSources = ref(new Set<number>());
const avatarSelection = ref('');
const coverSelection = ref('');
const batchMode = ref(false);
const selectedIds = ref<number[]>([]);
const batchMessage = ref('');
const imgbedAlbumId = computed(() => parseImgbedGalleryUrl(props.remoteGalleryUrl));
const imgbedBusy = ref(false);
const imgbedStatus = ref('');
const imgbedPreview = ref<RemoteGalleryPayload | null>(null);
type RemoteImageOption = {
  index: number;
  label: string;
  preview: string;
  avatarUrl: string;
  coverUrl: string;
};
function sameRemoteImage(left: string, right: string): boolean {
  if (!left || !right) return false;
  try {
    const a = new URL(left);
    const b = new URL(right);
    return a.origin === b.origin && a.pathname === b.pathname;
  } catch {
    return left === right;
  }
}
function remoteVariantUrl(image: RemoteGalleryImage, variant: 'avatar' | 'library'): string {
  const url =
    image.thumbnail ||
    image.sources.find(source => normalizePortraitMediaUrlForBrowser(source)?.kind === 'image') ||
    '';
  if (!url) return '';
  try {
    const parsed = new URL(url);
    if (parsed.origin === new URL(props.remoteGalleryUrl).origin && parsed.pathname.startsWith('/thumb/')) {
      parsed.searchParams.set('variant', variant);
      return parsed.toString();
    }
  } catch {
    // Unsupported external links use their existing thumbnail URL.
  }
  return url;
}
const remoteOptions = computed<RemoteImageOption[]>(() =>
  (imgbedPreview.value?.gallery ?? []).flatMap((image, index) => {
    const preview =
      image.thumbnail ||
      image.sources.find(source => normalizePortraitMediaUrlForBrowser(source)?.kind === 'image') ||
      '';
    if (!preview) return [];
    return [
      {
        index,
        label:
          displayImgbedMediaTitle(image.title, index) === `图片 ${index + 1}`
            ? `图片 ${index + 1}`
            : `图片 ${index + 1} · ${image.title}`,
        preview,
        avatarUrl: remoteVariantUrl(image, 'avatar'),
        coverUrl: remoteVariantUrl(image, 'library'),
      },
    ];
  }),
);
function remoteChoice(currentUrl: string, defaultUrl: string): string {
  if (!currentUrl || currentUrl === defaultUrl) return 'default';
  const found = remoteOptions.value.find(item => sameRemoteImage(item.preview, currentUrl));
  return found ? String(found.index) : 'existing';
}
const currentRemoteAvatarChoice = computed(() =>
  remoteChoice(props.avatarUrl, imgbedPreview.value?.avatarThumbnail ?? ''),
);
const currentRemoteCoverChoice = computed(() =>
  remoteChoice(props.coverUrl, imgbedPreview.value?.libraryThumbnail ?? ''),
);
const remoteMainPortraitLabel = computed(() => {
  const images = imgbedPreview.value?.gallery ?? [];
  const index = images.findIndex(image => image.viewerVisible !== false);
  return index < 0 ? '暂无主立绘' : displayImgbedMediaTitle(images[index].title, index);
});
function onRemoteAvatarChange(event: Event) {
  const chosen = (event.target as HTMLSelectElement).value;
  if (chosen === 'existing') return;
  const option = remoteOptions.value.find(item => String(item.index) === chosen);
  emit('update:avatarUrl', option?.avatarUrl || imgbedPreview.value?.avatarThumbnail || '');
}
function onRemoteCoverChange(event: Event) {
  const chosen = (event.target as HTMLSelectElement).value;
  if (chosen === 'existing') return;
  const option = remoteOptions.value.find(item => String(item.index) === chosen);
  emit('update:coverUrl', option?.coverUrl || imgbedPreview.value?.libraryThumbnail || '');
}
function applyImgbedPreview(payload: RemoteGalleryPayload) {
  refreshFailed.value = false;
  const previous = imgbedPreview.value;
  function refreshedChoice(
    current: string,
    oldDefault: string,
    newDefault: string,
    variant: 'avatar' | 'library',
  ): string {
    const currentUrl = current.trim();
    if (!currentUrl || (oldDefault && currentUrl === oldDefault)) return newDefault;
    const matches = (pack: RemoteGalleryPayload) =>
      pack.gallery.find(image => sameRemoteImage(image.thumbnail || image.sources[0] || '', currentUrl));
    const updated = matches(payload);
    if (updated) return remoteVariantUrl(updated, variant);
    if (previous && matches(previous)) return newDefault;
    return currentUrl;
  }
  imgbedPreview.value = payload;
  const avatarUrl = refreshedChoice(
    props.avatarUrl,
    previous?.avatarThumbnail || '',
    payload.avatarThumbnail || '',
    'avatar',
  );
  const coverUrl = refreshedChoice(
    props.coverUrl,
    previous?.libraryThumbnail || '',
    payload.libraryThumbnail || '',
    'library',
  );
  if (avatarUrl !== props.avatarUrl) emit('update:avatarUrl', avatarUrl);
  if (coverUrl !== props.coverUrl) emit('update:coverUrl', coverUrl);
}
const pendingImgbedSelection = ref<{ url: string; payload: RemoteGalleryPayload } | null>(null);
let imgbedOperation = 0;
let imgbedAbort: AbortController | null = null;
let emittedRemoteUrl: string | null = null;

function cancelImgbedOperation() {
  imgbedOperation += 1;
  props.imgbedBridge?.cancel();
  imgbedAbort?.abort();
  imgbedAbort = null;
  imgbedBusy.value = false;
  pendingImgbedSelection.value = null;
}

watch(
  () => props.characterName,
  () => {
    cancelImgbedOperation();
    imgbedPreview.value = null;
    imgbedStatus.value = '';
  },
  { flush: 'sync' },
);
watch(
  () => props.remoteGalleryUrl,
  value => {
    if (value === emittedRemoteUrl) {
      emittedRemoteUrl = null;
      return;
    }
    emittedRemoteUrl = null;
    cancelImgbedOperation();
    imgbedPreview.value = null;
    imgbedStatus.value = '';
  },
  { flush: 'sync' },
);

function updateRemoteUrl(value: string, verified?: RemoteGalleryPayload) {
  emittedRemoteUrl = value === props.remoteGalleryUrl ? null : value;
  emit('update:remoteGalleryUrl', value);
  if (verified) {
    cancelImgbedOperation();
    applyImgbedPreview(verified);
    imgbedStatus.value = '';
  }
}

function onRemoteGalleryInput(event: Event) {
  clearLinkedChoices();
  cancelImgbedOperation();
  imgbedPreview.value = null;
  imgbedStatus.value = '';
  emit('update:remoteGalleryUrl', (event.target as HTMLInputElement).value);
}

async function loadImgbed(url: string, albumId: string, operation: number) {
  imgbedAbort = new AbortController();
  const payload = await refreshRemoteGallery(url, imgbedAbort.signal, candidate => {
    if (!candidate.gallery.some(image => image.viewerVisible !== false)) throw new Error('图库没有可展示的立绘。');
    if (parseImgbedGalleryUrl(url) !== albumId || candidate.packId !== albumId || candidate.profileId !== albumId) {
      throw new Error('图库身份与所选相册不一致。');
    }
  });
  if (operation !== imgbedOperation) return null;
  return payload;
}

async function selectImgbed(albumId?: string) {
  cancelImgbedOperation();
  const operation = imgbedOperation;
  if (!props.imgbedBridge) {
    imgbedStatus.value = '无法打开 ImgBed，请在下方粘贴 ImgBed 公开图库 API URL。';
    return;
  }
  imgbedBusy.value = true;
  imgbedStatus.value = `请在 ${IMG_BED_CONNECTION_TIMEOUT_MS / 60_000} 分钟内在 ImgBed 完成登录并选择图库；可随时取消操作。`;
  try {
    const selected = await props.imgbedBridge.select(albumId);
    if (operation !== imgbedOperation) return;
    imgbedStatus.value = '正在验证图库…';
    const payload = await loadImgbed(selected.remoteGalleryUrl, selected.albumId, operation);
    if (!payload) return;
    if (payload.characterName !== props.characterName.trim()) {
      pendingImgbedSelection.value = { url: selected.remoteGalleryUrl, payload };
      imgbedStatus.value = '请确认角色姓名不同的图库。';
    } else {
      updateRemoteUrl(selected.remoteGalleryUrl);
      applyImgbedPreview(payload);
      imgbedStatus.value = '';
    }
  } catch (error) {
    if (operation !== imgbedOperation) return;
    const code = (error as { code?: string }).code;
    if (code === 'cancelled') {
      imgbedStatus.value = '已取消选择图库；原有图库设置保持不变。';
    } else if (code === 'closed') {
      imgbedStatus.value = 'ImgBed 窗口已关闭或连接已中断。请重新连接，或在下方粘贴 ImgBed 公开图库 API URL。';
    } else if (code === 'timeout') {
      imgbedStatus.value = `连接已超过 ${IMG_BED_CONNECTION_TIMEOUT_MS / 60_000} 分钟。请重新连接，或在下方粘贴 ImgBed 公开图库 API URL。`;
    } else if (code === 'blocked') {
      imgbedStatus.value = '弹窗被浏览器拦截。请允许弹窗，或在下方粘贴 ImgBed 公开图库 API URL。';
    } else if (code === 'unsupported') {
      imgbedStatus.value = '浏览器无法建立或保持图库连接。请在下方粘贴 ImgBed 公开图库 API URL。';
    } else {
      imgbedStatus.value = '连接或验证图库失败，请重试或在下方粘贴 ImgBed 公开图库 API URL。';
    }
  } finally {
    if (operation === imgbedOperation) imgbedBusy.value = false;
  }
}

function confirmImgbedSelection() {
  const selection = pendingImgbedSelection.value;
  if (!selection) return;
  updateRemoteUrl(selection.url);
  applyImgbedPreview(selection.payload);
  pendingImgbedSelection.value = null;
  imgbedStatus.value = '';
}

function cancelImgbedSelection() {
  cancelImgbedOperation();
  imgbedStatus.value = '已取消图库操作；原有图库设置保持不变。';
}

async function refreshImgbed() {
  const url = props.remoteGalleryUrl;
  const albumId = imgbedAlbumId.value;
  if (!albumId) return;
  if (uploadPanel.value?.hasUnsavedChanges) {
    imgbedStatus.value = '请先完成或取消待处理的图库操作，再刷新。';
    return;
  }
  cancelImgbedOperation();
  const operation = imgbedOperation;
  imgbedBusy.value = true;
  imgbedStatus.value = '正在更新图库…';
  try {
    const payload = await loadImgbed(url, albumId, operation);
    if (!payload || operation !== imgbedOperation) return;
    await uploadPanel.value?.reload?.();
    if (operation !== imgbedOperation) return;
    applyImgbedPreview(payload);
    imgbedStatus.value = `已更新 · ${payload.gallery.length} 张图片或视频`;
  } catch (error) {
    if (operation === imgbedOperation) {
      refreshFailed.value = true;
      imgbedStatus.value = `刷新失败：${error instanceof Error ? error.message : String(error)}`;
    }
  } finally {
    if (operation === imgbedOperation) imgbedBusy.value = false;
  }
}
watch(
  () => [props.remoteGalleryUrl, sourceMode.value],
  ([url, mode]) => {
    if (!props.flashMode && mode === 'upload' && parseImgbedGalleryUrl(url) && !imgbedPreview.value) {
      void refreshImgbed();
    }
  },
  { immediate: true, flush: 'post' },
);

function linkedToGallery(url: string) {
  const pack = imgbedPreview.value;
  return !!url && !!pack && [pack.avatarThumbnail, pack.libraryThumbnail, ...pack.gallery.flatMap(image => [image.thumbnail, ...image.sources])]
    .some(source => source && sameRemoteImage(source, url));
}
function clearLinkedChoices() {
  if (linkedToGallery(props.avatarUrl)) {
    avatarSelection.value = '';
    emit('update:avatarUrl', '');
  }
  if (linkedToGallery(props.coverUrl)) emit('update:coverUrl', '');
}
function disconnectImgbed() {
  clearLinkedChoices();
  cancelImgbedOperation();
  updateRemoteUrl('');
  imgbedPreview.value = null;
  imgbedStatus.value = '已解除绑定；ImgBed 网站的图片仍然保留。';
}

const staticImages = computed(() => gallery.value.filter(image => !!preferredStaticImageUrl(image)));
const mainViewerImageId = computed(() => firstViewerImage(gallery.value)?.id ?? null);
const avatarImageId = computed(() => parseGallerySelectionId(avatarSelection.value));
const coverImageId = computed(() => parseGallerySelectionId(coverSelection.value));

function imagePosition(id: number | null, fallback: string): string {
  const index = gallery.value.findIndex(image => image.id === id);
  return index === -1 ? fallback : `第 ${index + 1} 张`;
}

function indexForImage(image: EditableGalleryImage): number {
  return gallery.value.findIndex(candidate => candidate.id === image.id);
}

function parseGallerySelectionId(value: string): number | null {
  if (!value.startsWith('gallery:')) return null;
  const id = Number(value.slice('gallery:'.length));
  return Number.isFinite(id) ? id : null;
}

function syncRoleSelections() {
  const avatarUrl = props.avatarUrl.trim();
  const avatarMatch = avatarUrl && gallery.value.find(image => preferredStaticImageUrl(image) === avatarUrl);
  const avatarMedia = avatarUrl ? normalizePortraitMediaUrlForBrowser(avatarUrl) : null;
  if (avatarMedia?.kind === 'video') {
    const fallback = firstStaticImage(gallery.value);
    avatarSelection.value = fallback ? `gallery:${fallback.id}` : '';
    emit('update:avatarUrl', preferredStaticImageUrl(fallback));
  } else if (avatarUrl || avatarSelection.value !== 'custom') {
    avatarSelection.value = avatarMatch ? `gallery:${avatarMatch.id}` : avatarUrl ? 'custom' : '';
  }

  const coverMatch = props.coverUrl.trim() && gallery.value.find(image => preferredStaticImageUrl(image) === props.coverUrl.trim());
  coverSelection.value = coverMatch ? `gallery:${coverMatch.id}` : '';

  if (props.flashMode) {
    const fallback = firstStaticImage(gallery.value);
    const fallbackUrl = preferredStaticImageUrl(fallback);
    if (fallback && fallbackUrl && !props.avatarUrl.trim()) {
      avatarSelection.value = `gallery:${fallback.id}`;
      emit('update:avatarUrl', fallbackUrl);
    }
    if (fallback && fallbackUrl && !props.coverUrl.trim()) {
      coverSelection.value = `gallery:${fallback.id}`;
      emit('update:coverUrl', fallbackUrl);
    }
  }
}

watch(() => [props.avatarUrl, props.coverUrl, gallery.value.length], syncRoleSelections, { immediate: true });

function onMainPortraitChange(event: Event) {
  const id = Number((event.target as HTMLSelectElement).value);
  if (!Number.isFinite(id)) return;
  setMainViewerImage(gallery.value, id);
  batchMessage.value = '';
}

function onAvatarSelectionChange(event: Event) {
  const value = (event.target as HTMLSelectElement).value;
  avatarSelection.value = value;
  if (value === 'custom') {
    if (linkedToGallery(props.avatarUrl) || gallery.value.some(image => preferredStaticImageUrl(image) === props.avatarUrl.trim()))
      emit('update:avatarUrl', '');
    return;
  }
  const id = parseGallerySelectionId(value);
  const image = id === null ? null : (gallery.value.find(candidate => candidate.id === id) ?? null);
  emit('update:avatarUrl', preferredStaticImageUrl(image));
}

function onCoverSelectionChange(event: Event) {
  const value = (event.target as HTMLSelectElement).value;
  coverSelection.value = value;
  const id = parseGallerySelectionId(value);
  const image = id === null ? null : (gallery.value.find(candidate => candidate.id === id) ?? null);
  emit('update:coverUrl', preferredStaticImageUrl(image));
}

function syncRoleUrlsForImage(image: EditableGalleryImage) {
  const url = preferredStaticImageUrl(image);
  if (props.flashMode && url) {
    if (!props.avatarUrl.trim()) {
      avatarSelection.value = `gallery:${image.id}`;
      emit('update:avatarUrl', url);
    }
    if (!props.coverUrl.trim()) {
      coverSelection.value = `gallery:${image.id}`;
      emit('update:coverUrl', url);
    }
  }
  if (avatarImageId.value === image.id) {
    emit('update:avatarUrl', url);
    if (!url) avatarSelection.value = '';
  }
  if (coverImageId.value === image.id) {
    emit('update:coverUrl', url);
    if (!url) coverSelection.value = '';
  }
}

function toggleBatchMode() {
  batchMode.value = !batchMode.value;
  selectedIds.value = [];
  batchMessage.value = '';
}

function toggleSelection(imageId: number) {
  selectedIds.value = selectedIds.value.includes(imageId)
    ? selectedIds.value.filter(id => id !== imageId)
    : [...selectedIds.value, imageId];
  batchMessage.value = '';
}

function selectAll() {
  selectedIds.value = gallery.value.map(image => image.id);
  batchMessage.value = '';
}

function clearSelection() {
  selectedIds.value = [];
  batchMessage.value = '';
}

function applyBatchVisibility(visible: boolean) {
  if (!selectedIds.value.length) return;
  if (!setViewerVisibility(gallery.value, selectedIds.value, visible)) {
    batchMessage.value = '至少要保留一张角色卡主立绘；请少选一张后再设为仅相册。';
    return;
  }
  batchMessage.value = visible ? '已设为显示于角色卡。' : '已设为仅相册。';
}

function nextImageId(): number {
  return Math.max(0, ...gallery.value.map(image => image.id)) + 1;
}

const galleryList = ref<HTMLElement | null>(null);

async function addAccountImages(items: { title: string; url: string }[]) {
  const existing = new Set([...gallery.value, ...(imgbedPreview.value?.gallery ?? [])].flatMap(item => item.sources));
  let added = 0;
  let first = -1;
  for (const item of items) {
    if (existing.has(item.url)) continue;
    const empty = gallery.value.findIndex(image => !image.sources.some(source => source.trim()) && !image.thumbnail);
    const index = empty < 0 ? gallery.value.length : empty;
    gallery.value.splice(index, 1, { id: nextImageId(), title: item.title, sources: [item.url], previewSourceIndex: 0 });
    existing.add(item.url);
    if (first < 0) first = index;
    added++;
  }
  sourceMode.value = 'links';
  pickedMessage.value = added ? `已添加 ${added} 项，保存档案后生效。` : '所选媒体已在档案中。';
  await nextTick();
  if (first >= 0) galleryList.value?.querySelectorAll<HTMLElement>('.gallery-card')[first]?.scrollIntoView({ block: 'nearest' });
}

async function addImage() {
  const number = gallery.value.length + 1;
  gallery.value.push({
    id: nextImageId(),
    title: number === 1 ? '主立绘' : `备用立绘 ${number}`,
    sources: [''],
    previewSourceIndex: 0,
  });
  await nextTick();
  galleryList.value?.querySelector<HTMLInputElement>('.gallery-card:last-child input[type="url"]')?.focus();
}

function removeImage(index: number) {
  if (gallery.value.length <= 1) return;
  const [removed] = gallery.value.splice(index, 1);
  expandedSources.value.delete(removed.id);
  selectedIds.value = selectedIds.value.filter(id => id !== removed.id);

  if (avatarImageId.value === removed.id) {
    const fallback = firstStaticImage(gallery.value);
    avatarSelection.value = fallback ? `gallery:${fallback.id}` : '';
    emit('update:avatarUrl', preferredStaticImageUrl(fallback));
  }
  if (coverImageId.value === removed.id) {
    coverSelection.value = '';
    emit('update:coverUrl', '');
  }
}

function moveImage(index: number, offset: number) {
  const targetIndex = index + offset;
  if (targetIndex < 0 || targetIndex >= gallery.value.length) return;
  const [image] = gallery.value.splice(index, 1);
  gallery.value.splice(targetIndex, 0, image);
}

function toggleSources(image: EditableGalleryImage, event: MouseEvent) {
  if (expandedSources.value.delete(image.id)) {
    // Keep the primary slot even when empty. Only filled backups count when collapsed.
    for (let i = image.sources.length - 1; i > 0; i--) {
      if (!image.sources[i].trim()) image.sources.splice(i, 1);
    }
    return;
  }
  expandedSources.value.add(image.id);
  if (image.sources.length === 1) addImageSource(image, event);
}

function addImageSource(image: EditableGalleryImage, event: MouseEvent) {
  const list = (event.currentTarget as HTMLElement).closest('.source-list');
  image.sources.push('');
  void nextTick(() => list?.querySelectorAll<HTMLInputElement>('input')[image.sources.length - 1]?.focus());
}

function onGallerySourceInput(image: EditableGalleryImage) {
  image.previewSourceIndex = 0;
  syncRoleUrlsForImage(image);
}

function removeImageSource(image: EditableGalleryImage, sourceIndex: number) {
  if (image.sources.length <= 1) return;
  image.sources.splice(sourceIndex, 1);
  if (image.sources.length <= 1) expandedSources.value.delete(image.id);
  image.previewSourceIndex = 0;
  syncRoleUrlsForImage(image);
}

function moveImageSource(image: EditableGalleryImage, sourceIndex: number, offset: -1 | 1) {
  const targetIndex = sourceIndex + offset;
  if (targetIndex < 0 || targetIndex >= image.sources.length) return;
  const [source] = image.sources.splice(sourceIndex, 1);
  image.sources.splice(targetIndex, 0, source);
  image.previewSourceIndex = 0;
  syncRoleUrlsForImage(image);
}

function resolveGalleryPreviewSources(image: EditableGalleryImage): NormalizedPortraitMedia[] {
  return image.sources.reduce<NormalizedPortraitMedia[]>((sources, value) => {
    const media = normalizePortraitMediaUrlForBrowser(value);
    if (media && !sources.some(source => source.url === media.url)) sources.push(media);
    return sources;
  }, []);
}

function resolveGalleryPreviewMedia(image: EditableGalleryImage): NormalizedPortraitMedia | null {
  const sources = resolveGalleryPreviewSources(image);
  return sources[Math.min(image.previewSourceIndex, Math.max(0, sources.length - 1))] ?? null;
}

function resolveGalleryPreviewUrl(image: EditableGalleryImage): string {
  return resolveGalleryPreviewMedia(image)?.url ?? '';
}

function galleryPreviewMediaKind(image: EditableGalleryImage): PortraitMediaKind | null {
  return resolveGalleryPreviewMedia(image)?.kind ?? null;
}

function debugGalleryPreview(image: EditableGalleryImage, event: string, details: Record<string, unknown> = {}) {
  if (!props.debugEnabled) return;
  const sources = resolveGalleryPreviewSources(image);
  console.info('[CharInfo][ImageFallback][ProfileEditor]', {
    event,
    character: props.characterName,
    imageTitle: image.title,
    sourceIndex: image.previewSourceIndex,
    url: sources[image.previewSourceIndex]?.url ?? '',
    ...details,
  });
}

const galleryPreviewElements = new Map<number, HTMLImageElement | HTMLVideoElement>();
const galleryPreviewTimeouts = new Map<number, MediaSourceTimeout>();
const visibleGalleryPreviewIds = new Set<number>();
const activeGalleryVideoId = ref<number | null>(null);
let galleryVideoHoverTimer: number | null = null;
let galleryPreviewObserver: IntersectionObserver | null = null;

function galleryPreviewTimeoutFor(image: EditableGalleryImage): MediaSourceTimeout {
  let timeout = galleryPreviewTimeouts.get(image.id);
  if (timeout) return timeout;
  timeout = createMediaSourceTimeout(() => {
    if (!visibleGalleryPreviewIds.has(image.id)) return;
    debugGalleryPreview(image, 'timeout');
    advanceGalleryPreviewSource(image, 'timeout');
  });
  galleryPreviewTimeouts.set(image.id, timeout);
  return timeout;
}

function clearGalleryPreviewTimeout(image: EditableGalleryImage) {
  galleryPreviewTimeouts.get(image.id)?.clear();
}

function pauseGalleryVideo(imageId: number) {
  const element = galleryPreviewElements.get(imageId);
  if (element instanceof HTMLVideoElement) element.pause();
  if (activeGalleryVideoId.value === imageId) activeGalleryVideoId.value = null;
}

function pauseOtherGalleryVideos(exceptImageId: number) {
  galleryPreviewElements.forEach((element, imageId) => {
    if (imageId !== exceptImageId && element instanceof HTMLVideoElement) element.pause();
  });
  if (activeGalleryVideoId.value !== exceptImageId) activeGalleryVideoId.value = null;
}

function playGalleryVideo(image: EditableGalleryImage) {
  const element = galleryPreviewElements.get(image.id);
  if (!(element instanceof HTMLVideoElement)) return;
  if (galleryPreviewObserver && !visibleGalleryPreviewIds.has(image.id)) return;
  pauseOtherGalleryVideos(image.id);
  activeGalleryVideoId.value = image.id;
  void element.play().catch(() => {
    if (activeGalleryVideoId.value === image.id) activeGalleryVideoId.value = null;
  });
}

function toggleGalleryVideo(image: EditableGalleryImage) {
  const element = galleryPreviewElements.get(image.id);
  if (!(element instanceof HTMLVideoElement)) return;
  if (!element.paused && activeGalleryVideoId.value === image.id) pauseGalleryVideo(image.id);
  else playGalleryVideo(image);
}

function clearGalleryVideoHoverTimer() {
  if (galleryVideoHoverTimer === null) return;
  window.clearTimeout(galleryVideoHoverTimer);
  galleryVideoHoverTimer = null;
}

function onGalleryVideoPointerEnter(image: EditableGalleryImage, event: PointerEvent) {
  if (event.pointerType !== 'mouse') return;
  clearGalleryVideoHoverTimer();
  galleryVideoHoverTimer = window.setTimeout(() => {
    galleryVideoHoverTimer = null;
    playGalleryVideo(image);
  }, 150);
}

function onGalleryVideoPointerLeave(image: EditableGalleryImage, event: PointerEvent) {
  if (event.pointerType !== 'mouse') return;
  clearGalleryVideoHoverTimer();
  pauseGalleryVideo(image.id);
}

function onGalleryVideoPointerUp(image: EditableGalleryImage, event: PointerEvent) {
  clearGalleryVideoHoverTimer();
  if (event.pointerType !== 'mouse') toggleGalleryVideo(image);
}

function advanceGalleryPreviewSource(image: EditableGalleryImage, reason: 'error' | 'timeout') {
  clearGalleryPreviewTimeout(image);
  const sources = resolveGalleryPreviewSources(image);
  const fromIndex = image.previewSourceIndex;
  const nextIndex = nextMediaSourceIndex(fromIndex, sources.length);
  if (nextIndex !== null) {
    image.previewSourceIndex = nextIndex;
    debugGalleryPreview(image, 'fallback', { reason, fromIndex, toIndex: nextIndex });
    debugGalleryPreview(image, 'try');
    return;
  }
  debugGalleryPreview(image, 'all_failed', { reason, fromIndex });
}

function onGalleryPreviewLoad(image: EditableGalleryImage) {
  clearGalleryPreviewTimeout(image);
  debugGalleryPreview(image, 'loaded');
}

function onGalleryPreviewError(image: EditableGalleryImage) {
  pauseGalleryVideo(image.id);
  debugGalleryPreview(image, 'error');
  advanceGalleryPreviewSource(image, 'error');
}

function setGalleryPreviewElement(image: EditableGalleryImage, element: unknown) {
  const previous = galleryPreviewElements.get(image.id);
  if (previous) {
    galleryPreviewObserver?.unobserve(previous);
    pauseGalleryVideo(image.id);
  }

  if (!(element instanceof HTMLImageElement) && !(element instanceof HTMLVideoElement)) {
    galleryPreviewElements.delete(image.id);
    visibleGalleryPreviewIds.delete(image.id);
    clearGalleryPreviewTimeout(image);
    return;
  }

  galleryPreviewElements.set(image.id, element);
  if (galleryPreviewObserver) {
    galleryPreviewObserver.observe(element);
    return;
  }

  visibleGalleryPreviewIds.add(image.id);
  debugGalleryPreview(image, 'try');
  galleryPreviewTimeoutFor(image).arm();
}

function initializeGalleryPreviewObserver() {
  if (typeof IntersectionObserver === 'undefined') return;
  galleryPreviewObserver = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      const element = entry.target as HTMLImageElement | HTMLVideoElement;
      const imageId = Number(element.dataset.galleryImageId);
      const image = gallery.value.find(candidate => candidate.id === imageId);
      if (!image) return;
      if (entry.isIntersecting) {
        visibleGalleryPreviewIds.add(imageId);
        debugGalleryPreview(image, 'try');
        galleryPreviewTimeoutFor(image).arm();
      } else {
        visibleGalleryPreviewIds.delete(imageId);
        pauseGalleryVideo(imageId);
        clearGalleryPreviewTimeout(image);
      }
    });
  });
  galleryPreviewElements.forEach(element => galleryPreviewObserver?.observe(element));
}

onMounted(initializeGalleryPreviewObserver);

onBeforeUnmount(() => {
  cancelImgbedOperation();
  clearGalleryVideoHoverTimer();
  galleryPreviewObserver?.disconnect();
  galleryPreviewObserver = null;
  galleryPreviewElements.forEach((element, imageId) => {
    if (element instanceof HTMLVideoElement) pauseGalleryVideo(imageId);
  });
  galleryPreviewTimeouts.forEach(timeout => timeout.dispose());
  galleryPreviewTimeouts.clear();
  galleryPreviewElements.clear();
  visibleGalleryPreviewIds.clear();
});
</script>

<style scoped lang="scss">
.url-error {
  margin: 4px 0;
  color: var(--ci-danger);
  font-weight: 600;
}

.gallery-step {
  container: gallery / inline-size;
  min-width: 0;
  overflow-wrap: anywhere;
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 12px;
}

.imgbed-topline {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
}
.imgbed-topline-copy {
  display: grid;
  gap: 3px;
}
.imgbed-topline-copy strong {
  color: var(--text);
  font-size: 0.96rem;
}
.imgbed-topline-copy small {
  color: var(--text-muted);
  font-size: var(--editor-note);
}
.imgbed-topline-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  align-items: center;
}
.imgbed-compact-roles {
  gap: 10px;
  padding: 12px 14px;
}
.imgbed-main-portrait {
  display: block;
  overflow: hidden;
  min-height: 42px;
  padding: 11px 10px;
  box-sizing: border-box;
  color: var(--text-secondary);
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: 9px;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: 0.78rem;
}
.imgbed-extra-settings {
  border-top: 1px solid var(--border);
  padding-top: 11px;
}
.imgbed-extra-settings summary {
  width: fit-content;
  color: var(--text-secondary);
  font-size: 0.78rem;
  cursor: pointer;
}
.imgbed-extra-settings .imgbed-actions {
  margin: 12px 0;
}
.imgbed-extra-settings .field {
  margin-top: 10px;
}
.gallery-storage-panel {
  gap: 14px;
}
@container gallery (max-width: 520px) {
  .imgbed-topline-actions {
    width: 100%;
  }
}
.imgbed-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}
.imgbed-preview {
  display: flex;
  align-items: center;
  gap: 10px;
  color: var(--text-secondary);
  font-size: var(--editor-note);
}
.imgbed-preview img {
  width: 48px;
  height: 48px;
  border-radius: 8px;
  object-fit: cover;
}
.imgbed-confirm p {
  margin: 0 0 8px;
  color: var(--text);
  font-size: var(--editor-note);
}
.imgbed-confirm button + button {
  margin-left: 8px;
}

.flash-mode-guidance {
  margin: 0;
  padding: 12px 14px;
  color: var(--text-secondary);
  background: var(--primary-soft);
  border: 1px solid color-mix(in srgb, var(--primary) 32%, var(--border));
  border-radius: 12px;
  font-size: var(--editor-note);
  line-height: 1.6;
}

.gallery-step.flash-mode .gallery-card-heading,
.gallery-step.flash-mode .source-order-actions,
.gallery-step.flash-mode .source-tools {
  display: none;
}

.gallery-step.flash-mode .gallery-fields {
  grid-template-columns: 1fr;
}

.role-panel,
.gallery-storage-panel {
  display: grid;
  gap: 12px;
  padding: 14px;
  border: 1px solid var(--border);
  border-radius: 12px;
  background: var(--surface-soft);
}

.role-panel {
  padding: 16px;
  background: color-mix(in srgb, var(--surface-raised) 74%, transparent);
}

.local-roles {
  display: block;
  padding: 0 12px;
}
.local-roles summary {
  padding: 12px 0;
  color: var(--primary);
  cursor: pointer;
  line-height: 1.7;
}
.local-roles summary span {
  display: inline-block;
  margin-left: 12px;
  font-size: var(--editor-note);
  color: var(--text-secondary);
}
.local-roles[open] { padding-bottom: 12px; }
.local-roles .custom-avatar-field { margin-top: 12px; }

.panel-heading h3,
.panel-heading p {
  margin: 0;
}

.panel-heading h3 {
  color: var(--text);
  font-size: var(--editor-body);
}

.panel-heading p,
.field small,
.gallery-storage-toggle small,
.gallery-storage-message,
.batch-message {
  color: var(--text-muted);
  font-size: var(--editor-note);
  line-height: 1.5;
}

.image-source-chooser { display: grid; gap: 12px; }
.gallery-heading { font-size: 18px; line-height: 1.4; color: var(--text); margin: 0; }
.source-choice-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
}
.source-choice-grid.website-choices { grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 6px; }
.website-choices .source-choice { padding-inline: 2px; }
.website-account { display: flex; flex-wrap: wrap; align-items: center; gap: 4px 12px; color: var(--text-secondary); font-size: var(--editor-note); line-height: 1.55; }
.website-account > span { width: 100%; }
.website-account .sign-in-link { color: var(--primary); font-weight: 700; }
.website-account .toolbar-button { border: 0; padding-inline: 0; background: transparent; }
.website-account a { text-align: center; text-decoration: none; }
.website-account a.primary-button { display:inline-flex; align-items:center; padding:9px 15px; margin:6px 0; background:var(--primary); color:var(--ci-on-primary); border-radius:8px; font-weight:650; }
.website-account a.primary-button:hover { background:var(--primary-strong); }
.source-choice {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: center;
  gap: 5px;
  min-height: 44px;
  padding: 8px;
  border: 1px solid var(--border);
  border-radius: 10px;
  color: var(--text-secondary);
  background: transparent;
  text-align: center;
  cursor: pointer;
}
.source-choice strong {
  font-size: var(--editor-body);
}
.source-choice svg { width: 18px; height: 18px; fill: none; stroke: currentColor; stroke-width: 1.8; stroke-linecap: round; stroke-linejoin: round; }
.source-choice:hover { background: var(--surface-soft); }
.source-choice.active {
  color: var(--primary);
  border-color: var(--primary);
  background: var(--primary-soft);
}
.source-choice-notice {
  margin: 0;
  color: var(--text-secondary);
  font-size: 0.8rem;
}
.imgbed-website-link {
  display: grid;
  gap: 4px;
  padding: 10px 0;
  border-top: 1px solid var(--border);
}
.imgbed-website-link a {
  width: fit-content;
  color: var(--primary);
}
.imgbed-website-link small {
  color: var(--text-muted);
  font-size: var(--editor-note);
}
.imgbed-legacy-actions {
  padding: 10px;
  border: 1px solid var(--border);
  border-radius: 8px;
}
.imgbed-legacy-actions summary {
  cursor: pointer;
  font-size: 0.8rem;
}
.imgbed-legacy-actions .imgbed-actions {
  margin-top: 10px;
}
@container gallery (max-width: 420px) {
  .source-choice { padding-inline: 4px; }
  .source-choice strong { font-size: var(--editor-note); }
  .gallery-storage-panel, .imgbed-compact-roles { padding: 8px; }
  .imgbed-topline-actions > * { flex: 1 1 auto; }
  .local-roles summary span { margin-left: 8px; }
}
.role-grid,
.gallery-storage-fields,
.gallery-fields {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 10px;
}

.custom-avatar-field {
  max-width: 620px;
}

.field {
  display: grid;
  gap: 6px;
  min-width: 0;
}

.field-label {
  color: var(--text-secondary);
  font-size: var(--editor-label);
  font-weight: 800;
}

.field-label small {
  margin-left: 5px;
  font-weight: 500;
}

input,
select {
  width: 100%;
  min-width: 0;
  min-height: 42px;
  box-sizing: border-box;
  padding: 8px 10px;
  color: var(--text);
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: 9px;
  font: inherit;
}

input:focus,
select:focus {
  outline: 2px solid color-mix(in srgb, var(--primary) 48%, transparent);
  outline-offset: 1px;
}

.gallery-storage-toggle {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  cursor: pointer;
}

.gallery-storage-toggle input {
  width: 18px;
  min-height: 18px;
  height: 18px;
  margin-top: 2px;
  padding: 0;
  accent-color: var(--primary);
}

.gallery-storage-toggle span {
  display: grid;
  gap: 3px;
}

.gallery-storage-toggle strong {
  color: var(--text-secondary);
  font-size: var(--editor-note);
}

.gallery-storage-fields {
  grid-template-columns: repeat(2, minmax(0, 1fr));
}

.gallery-storage-fields .field-full {
  grid-column: 1 / -1;
}

.gallery-storage-message {
  margin: 0;
}

.gallery-storage-errors {
  margin: 0;
  padding: 10px 12px 10px 30px;
  border: 1px solid color-mix(in srgb, var(--ci-danger) 48%, transparent);
  border-radius: 8px;
  background: color-mix(in srgb, var(--ci-danger) 9%, transparent);
  color: var(--ci-danger);
  font-size: var(--editor-note);
  line-height: 1.55;
}

.image-host-links {
  position: relative;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  font-size: var(--editor-note);
  color: var(--text-secondary);
}

@media (min-width: 721px) {
  .image-host-links > .info-bubble {
    position: static;
  }

  #gallery-direct-link-help {
    position: absolute;
    inset: auto 0 calc(100% + 6px);
    width: auto;
    box-sizing: border-box;
    font-size: var(--editor-note);
  }
}

.image-host-links code {
  display: block;
  margin-top: 4px;
  overflow-wrap: anywhere;
}

.image-host-links a,
.toolbar-button {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-height: 36px;
  padding: 7px 11px;
  color: var(--primary);
  background: transparent;
  border: 1px solid var(--border-strong);
  border-radius: 9px;
  font-size: var(--editor-note);
  text-decoration: none;
  cursor: pointer;
}

.batch-toolbar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
}

.selection-count {
  color: var(--text-secondary);
  font-size: var(--editor-note);
  font-weight: 800;
}

.toolbar-button.quiet {
  color: var(--text-secondary);
}

.toolbar-button:disabled {
  opacity: 0.45;
  cursor: default;
}

.batch-message {
  grid-column: 1 / -1;
}

.gallery-list {
  display: grid;
  gap: 12px;
}

.gallery-card {
  position: relative;
  display: grid;
  grid-template-columns: 90px minmax(0, 1fr);
  align-items: start;
  gap: 13px;
  padding: 12px;
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: 13px;
}

.gallery-card.selected {
  border-color: var(--primary);
  background: color-mix(in srgb, var(--primary-soft) 45%, var(--surface));
}

.batch-check {
  position: absolute;
  z-index: 4;
  top: 8px;
  left: 8px;
  display: grid;
  width: 28px;
  height: 28px;
  place-items: center;
  background: rgba(8, 12, 18, 0.84);
  border-radius: 8px;
}

.batch-check input {
  width: 17px;
  min-height: 17px;
  height: 17px;
  padding: 0;
  accent-color: var(--primary);
}

.image-preview {
  position: relative;
  display: grid;
  min-height: 116px;
  overflow: hidden;
  place-items: center;
  color: var(--text-muted);
  background: var(--surface-soft);
  border-radius: 9px;
}

.image-preview img,
.image-preview video {
  display: block;
  width: 100%;
  height: 124px;
  min-height: 116px;
  object-fit: cover;
}

.image-preview video {
  cursor: pointer;
  pointer-events: auto;
}

.image-preview video::-webkit-media-controls-overlay-play-button {
  display: none !important;
  -webkit-appearance: none;
}

.image-preview video::-webkit-media-controls-start-playback-button {
  display: none !important;
  -webkit-appearance: none;
}

.image-preview video:focus-visible {
  outline: 2px solid var(--primary);
  outline-offset: -2px;
}

.gallery-media-kind {
  position: absolute;
  z-index: 2;
  padding: 3px 6px;
  color: white;
  background: rgba(8, 12, 18, 0.78);
  border-radius: 999px;
  font-size: 9px;
  font-weight: 700;
}

.gallery-media-kind {
  top: 6px;
  right: 6px;
  bottom: auto;
  display: grid;
  width: 20px;
  height: 20px;
  padding: 0;
  place-items: center;
  border: 1px solid rgba(255, 255, 255, 0.24);
  font-size: 9px;
  line-height: 1;
}

.gallery-content {
  display: grid;
  min-width: 0;
  gap: 9px;
}

.gallery-card-heading {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  min-height: 26px;
}

.usage-pills {
  display: flex;
  flex-wrap: wrap;
  gap: 5px;
}

.usage-pill {
  padding: 3px 7px;
  color: var(--text-secondary);
  background: var(--surface-soft);
  border: 1px solid var(--border);
  border-radius: 999px;
  font-size: clamp(13px, .63vw, 16px);
  font-weight: 700;
  line-height: 1.35;
}

.usage-pill.primary {
  color: var(--ci-on-primary);
  background: var(--primary);
  border-color: var(--primary);
}

.usage-pill.album {
  color: var(--text-muted);
}

.usage-pill.media {
  border-style: dashed;
}

.gallery-fields {
  grid-template-columns: minmax(220px, 1fr) minmax(140px, 0.42fr);
  align-items: start;
}

.source-list {
  display: grid;
  min-width: 0;
  grid-template-columns: minmax(0, 1fr);
  gap: 9px;
}

.source-input-row {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  gap: 7px;
}

.source-order-actions {
  display: flex;
  gap: 5px;
}

.source-order-button,
.remove-source-button,
.add-source-button,
.gallery-actions button {
  color: var(--text-secondary);
  background: var(--surface-soft);
  border: 1px solid var(--border);
  border-radius: 8px;
  cursor: pointer;
}

.source-order-button,
.remove-source-button {
  width: 34px;
  min-height: 42px;
}

.source-order-button:disabled,
.remove-source-button:disabled,
.gallery-actions button:disabled {
  opacity: 0.45;
  cursor: default;
}

.remove-source-button,
.gallery-actions .danger {
  color: var(--danger);
}

.add-source-button {
  min-height: 36px;
  padding: 7px 10px;
  justify-self: start;
  color: var(--primary);
}

.gallery-actions, .source-tools {
  display: flex;
  gap: 6px;
  flex-wrap: wrap;
  align-items: center;
}
.gallery-actions { margin-left: auto; }
.gallery-actions button, .source-order-actions button { font-size: var(--editor-body); }
.gallery-actions button { min-width: 40px; min-height: 40px; padding: 5px 10px; }
.gallery-actions .danger, .source-tools { font-size: var(--editor-note); }
.source-tools button { font: inherit; }
.source-toggle {
  cursor: pointer;
  padding: 4px 0;
  color: var(--primary);
  background: transparent;
  border: none;
  min-height: 32px;
}
.source-toggle:hover { text-decoration: underline; }
.image-preview[draggable='true'] { cursor: grab; }
.gallery-step button:focus-visible { outline: 2px solid var(--primary); outline-offset: 2px; }

.add-image-button {
  font-size: var(--editor-body);
  min-height: 46px;
  padding: 9px 15px;
  border-radius: 10px;
  font-weight: 800;
  cursor: pointer;
  flex: 1 1 auto;
  color: var(--primary);
  background: transparent;
  border: 1px dashed var(--border-strong);
}

@media (max-width: 900px) {
  .source-toggle, .toolbar-button { min-height: 40px; }
}

@container gallery (max-width: 650px) {
  .role-grid,
  .gallery-storage-fields,
  .gallery-fields {
    min-width: 0;
    grid-template-columns: 1fr;
  }

  .batch-toolbar.active {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .batch-toolbar.active .toolbar-button,
  .batch-toolbar.active .selection-count {
    width: 100%;
  }

  .gallery-card {
    grid-template-columns: 64px minmax(0, 1fr);
    gap: 8px;
    padding: 8px;
  }

  .image-preview,
  .image-preview img,
  .image-preview video {
    min-height: 96px;
    height: 96px;
  }

  .gallery-actions { margin-left: 0; gap: 4px; }
  .gallery-actions button { padding-inline: 6px; }
  .add-image-button { padding-inline: 8px; font-size: var(--editor-note); }
  .gallery-card .drag-grip { font-size: 0; gap: 0; padding-inline: 5px; }
  .gallery-card-heading { align-content: center; }
  .gallery-content, .gallery-fields { gap: 7px; }
  .source-input-row { grid-template-columns: minmax(0, 1fr); gap: 0; }
  .source-order-actions { justify-content: flex-end; }
  .gallery-fields input { min-width: 0; }
}

@container gallery (max-width: 340px) {
  .gallery-content { display: contents; }
  .gallery-fields { grid-column: 1 / -1; }
  .gallery-card-heading { align-self: center; }
  .gallery-actions button { padding-inline: 4px; }
  .gallery-card .drag-grip { padding-inline: 2px; }
  .gallery-card { grid-template-columns: 52px minmax(0, 1fr); }
  .image-preview, .image-preview img, .image-preview video { height: 80px; min-height: 80px; }
}
.gallery-step:not(.flash-mode) {
  .batch-toolbar:not(.active):has(.add-image-button:only-child) { order: 1; }
  .local-roles, .image-host-links { order: 2; }
  .gallery-card:only-child { border: none; padding: 0; background: transparent; }
  .gallery-card .field-label { font-weight: 600; color: var(--text-secondary); font-size: var(--editor-note); }
  .gallery-storage-panel { background: transparent; padding: 0; border: none; }
  .gallery-fields input { background: var(--ci-input); border-color: var(--border-strong); }
  .gallery-fields input[type='url']:focus { border-color: var(--primary); }
  .source-toggle { font-size: 13px; color: var(--text-muted); }
  .source-toggle:hover { color: var(--primary); }
  .add-image-button:hover { background: var(--primary-soft); }
}
@container gallery (max-width: 318px) {
  .website-choices .source-choice { flex-direction: column; }
}
</style>

<style scoped src="./galleryDrag.css"></style>

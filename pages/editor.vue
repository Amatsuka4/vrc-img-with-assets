<template>
  <div class="editor">
    <header class="editor-header">
      <h1>
        <NuxtLink to="/">アバター写真と使用アセットを紐づけた画像を作るWebアプリ（名称未定）</NuxtLink>
      </h1>
      <button type="button" disabled>エクスポート</button>
    </header>
    <main class="editor-workspace">
      <aside class="editor-sidebar" aria-labelledby="canvas-settings-heading">
        <h2 id="canvas-settings-heading">キャンバス</h2>
        <ImageLoader
          v-if="!baseImage"
          class="canvas-image-picker"
          label="ベース画像を追加"
          @loadstart="error = ''"
          @load="handleBaseLoad"
          @error="handleImageError"
        />
        <div v-else class="canvas-image-details">
          <div ref="baseThumbnail" class="canvas-image-thumbnail" aria-hidden="true" />
          <div class="canvas-image-info">
            <strong :title="baseImage.filename">{{ baseImage.filename }}</strong>
            <small>{{ baseImage.image.naturalWidth }} × {{ baseImage.image.naturalHeight }}</small>
          </div>
          <button
            type="button"
            class="canvas-image-remove"
            aria-label="ベース画像を削除"
            @click="removeBaseImage"
          >
            <!-- MDI trash-can-outline by Pictogrammers, Apache-2.0 -->
            <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
              <path d="M9,3V4H4V6H5V19A2,2 0 0,0 7,21H17A2,2 0 0,0 19,19V6H20V4H15V3H9M7,6H17V19H7V6M9,8V17H11V8H9M13,8V17H15V8H13Z" />
            </svg>
          </button>
        </div>
      </aside>
      <section class="editor-canvas" aria-label="キャンバス">
        <p v-if="error && !baseImage" role="alert">{{ error }}</p>
        <ImagePreview
          v-if="baseImage"
          v-bind="baseImage"
          :additional-images="additionalImages"
        />
      </section>
      <aside v-if="baseImage" class="editor-sidebar" aria-label="アセット">
        <button
          type="button"
          class="asset-add"
          aria-haspopup="dialog"
          @click="assetDialog?.showModal()"
        >アセットを追加</button>
      </aside>
    </main>
    <dialog
      v-if="baseImage"
      ref="assetDialog"
      class="asset-dialog"
      aria-label="アセットを追加"
      @close="activeAssetTab = 'asset'"
    >
      <div class="asset-dialog-header">
        <div class="asset-tabs" role="tablist" aria-label="追加する項目">
          <button
            v-for="(tab, index) in ASSET_DIALOG_TABS"
            :id="`asset-dialog-tab-${tab.id}`"
            :key="tab.id"
            type="button"
            class="asset-tab"
            role="tab"
            :aria-selected="activeAssetTab === tab.id"
            :aria-controls="`asset-dialog-panel-${tab.id}`"
            :tabindex="activeAssetTab === tab.id ? 0 : -1"
            @click="activeAssetTab = tab.id"
            @keydown.left.prevent="focusAssetTab(index - 1)"
            @keydown.right.prevent="focusAssetTab(index + 1)"
            @keydown.home.prevent="focusAssetTab(0)"
            @keydown.end.prevent="focusAssetTab(ASSET_DIALOG_TABS.length - 1)"
          >{{ tab.label }}</button>
        </div>
        <form method="dialog">
          <button type="submit" class="asset-dialog-close" aria-label="閉じる">×</button>
        </form>
      </div>
      <div
        v-show="activeAssetTab === 'asset'"
        id="asset-dialog-panel-asset"
        class="asset-url-row"
        role="tabpanel"
        aria-labelledby="asset-dialog-tab-asset"
      >
        <input type="url" aria-label="アセットのURL" placeholder="URL">
        <button type="button" disabled>追加</button>
      </div>
      <div
        v-show="activeAssetTab === 'text'"
        id="asset-dialog-panel-text"
        role="tabpanel"
        aria-labelledby="asset-dialog-tab-text"
        tabindex="0"
      />
      <div
        v-show="activeAssetTab === 'image'"
        id="asset-dialog-panel-image"
        class="asset-image-panel"
        role="tabpanel"
        aria-labelledby="asset-dialog-tab-image"
      >
        <ImageLoader
          class="canvas-image-picker"
          label="画像を選択"
          multiple
          @loadstart="error = ''"
          @load="handleAdditionalLoad"
          @error="handleImageError"
        />
        <p v-if="error" role="alert">{{ error }}</p>
      </div>
    </dialog>
  </div>
</template>

<script setup lang="ts">
import type { LoadedImage } from '~/utils/readImage'

const ASSET_DIALOG_TABS = [
  { id: 'asset', label: 'アセット' },
  { id: 'text', label: 'テキスト' },
  { id: 'image', label: '画像' },
] as const

const baseImage = shallowRef<LoadedImage | null>(null)
const additionalImages = shallowRef<LoadedImage[]>([])
const baseThumbnail = useTemplateRef<HTMLDivElement>('baseThumbnail')
const assetDialog = useTemplateRef<HTMLDialogElement>('assetDialog')
const activeAssetTab = ref<(typeof ASSET_DIALOG_TABS)[number]['id']>('asset')
const error = ref('')

function handleBaseLoad([image]: LoadedImage[]) {
  if (image) baseImage.value = image
}

function removeBaseImage() {
  baseImage.value = null
  additionalImages.value = []
  activeAssetTab.value = 'asset'
  error.value = ''
}

function handleAdditionalLoad(images: LoadedImage[]) {
  additionalImages.value = [...additionalImages.value, ...images]
}

function handleImageError() {
  error.value = '画像を読み込めませんでした。別の画像を選択してください。'
}

function focusAssetTab(index: number) {
  const { length } = ASSET_DIALOG_TABS
  const tab = ASSET_DIALOG_TABS[(index + length) % length]
  if (!tab) return
  activeAssetTab.value = tab.id
  assetDialog.value?.querySelector<HTMLButtonElement>(`#asset-dialog-tab-${tab.id}`)?.focus()
}

watchEffect(() => {
  if (baseImage.value) baseThumbnail.value?.replaceChildren(baseImage.value.image)
}, { flush: 'post' })
</script>

<style scoped>
.editor {
  --editor-border-color: #363a47;
  display: flex;
  flex-direction: column;
  min-height: 100dvh;
  color-scheme: dark;
  color: #f1f2f7;
  background: linear-gradient(135deg, #1f222d, #1b1e29 70%, #191b27);
}

.editor-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  padding: 12px 24px;
  border-bottom: 1px solid var(--editor-border-color);
  background-color: #212430;
}

.editor-header a {
  color: inherit;
}

.editor-header button {
  padding: 6px 12px;
  font: inherit;
  white-space: nowrap;
}

.editor-workspace {
  display: grid;
  flex: 1;
  grid-template-columns: minmax(12rem, 1fr) minmax(0, 3fr) minmax(12rem, 1fr);
  padding: 0;
}

.editor-sidebar,
.editor-canvas {
  padding: 24px;
}

.editor-sidebar :deep(input[type='file']) {
  display: block;
  max-width: 100%;
}

.editor-sidebar h2 {
  margin: 0 0 12px;
  font-size: 1.125rem;
}

.canvas-image-picker :deep(label),
.canvas-image-details,
.asset-add,
.asset-dialog {
  border: 1px solid var(--editor-border-color);
  border-radius: 8px;
  background-color: #292c37;
}

.canvas-image-picker :deep(label),
.asset-add {
  display: block;
  padding: 10px 8px;
  text-align: center;
  cursor: pointer;
}

.canvas-image-picker :deep(label) {
  position: relative;
}

.asset-add {
  width: 100%;
  color: inherit;
  font: inherit;
}

.asset-dialog {
  box-sizing: border-box;
  width: min(28rem, calc(100% - 32px));
  min-height: 12rem;
  color: inherit;
}

.asset-dialog::backdrop {
  background: rgb(0 0 0 / 60%);
}

.asset-dialog-header,
.asset-tabs,
.asset-url-row {
  display: flex;
  align-items: center;
  gap: 8px;
}

.asset-dialog-header {
  justify-content: space-between;
  padding-bottom: 8px;
  border-bottom: 1px solid var(--editor-border-color);
}

.asset-tabs {
  flex-wrap: wrap;
  gap: 4px;
}

.asset-dialog-close,
.asset-tab {
  padding: 4px 8px;
  border: 0;
  color: inherit;
  background: transparent;
  font: inherit;
  cursor: pointer;
}

.asset-dialog-close {
  font-size: 1.25rem;
}

.asset-tab {
  border-bottom: 2px solid transparent;
}

.asset-tab[aria-selected='true'] {
  border-bottom-color: #a78bfa;
}

.asset-url-row,
.asset-image-panel {
  margin-top: 16px;
}

.asset-url-row input,
.asset-url-row button {
  padding: 8px;
  font: inherit;
}

.asset-url-row input {
  flex: 1;
  min-width: 0;
  border: 1px solid var(--editor-border-color);
  border-radius: 6px;
  background: #1f222d;
  color: inherit;
}

.asset-url-row button {
  white-space: nowrap;
}

.canvas-image-picker :deep(input) {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  opacity: 0;
  cursor: pointer;
}

.canvas-image-picker :deep(label:focus-within) {
  outline: 2px solid currentColor;
  outline-offset: 2px;
}

.canvas-image-details {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-top: 8px;
  padding: 8px;
  font-size: 0.875rem;
}

.canvas-image-thumbnail {
  flex: none;
  width: 32px;
  height: 40px;
  background-color: #1f222d;
}

.canvas-image-thumbnail :deep(img) {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: contain;
}

.canvas-image-info {
  flex: 1;
  min-width: 0;
}

.canvas-image-info strong {
  display: block;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.canvas-image-info small {
  color: #c1c4d0;
}

.canvas-image-remove {
  display: grid;
  flex: none;
  place-items: center;
  padding: 6px;
  border: 0;
  border-radius: 4px;
  color: inherit;
  background: transparent;
  cursor: pointer;
}

.canvas-image-remove:hover,
.canvas-image-remove:focus-visible {
  color: #ff7777;
}

.editor-canvas {
  border-inline: 1px solid var(--editor-border-color);
}

@media (max-width: 720px) {
  .editor-workspace {
    grid-template-columns: minmax(0, 1fr);
    align-content: start;
  }

  .editor-canvas {
    min-height: 8rem;
    border-inline: 0;
    border-block: 1px solid var(--editor-border-color);
  }
}
</style>

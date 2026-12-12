<template>
  <div class="editor">
    <header class="editor-header">
      <h1>
        <NuxtLink to="/">アバター写真と使用アセットを紐づけた画像を作るWebアプリ（名称未定）</NuxtLink>
      </h1>
      <button type="button" disabled>エクスポート</button>
    </header>
    <main class="editor-workspace">
      <aside class="editor-sidebar canvas-sidebar" aria-labelledby="canvas-settings-heading">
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
        <section v-if="boothItems.length" class="canvas-assets" aria-labelledby="canvas-assets-heading">
          <h2 id="canvas-assets-heading">アセット</h2>
          <ul class="canvas-asset-list" role="list">
            <li v-for="item in boothItems" :key="item.id" class="canvas-asset-item">
              <button
                type="button"
                class="canvas-asset-select"
                :aria-pressed="selectedBoothItemId === item.id"
                @click="selectedBoothItemId = item.id"
              >
                <strong :title="item.productName">{{ item.productName }}</strong>
                <small :title="item.shopName">by {{ item.shopName }}</small>
              </button>
              <label v-if="selectedBoothItemId === item.id" class="canvas-asset-size">
                サイズ (%)
                <input
                  type="number"
                  min="0"
                  step="any"
                  :value="scalePercent(item.scale)"
                  @change="changeBoothItemSize(item, $event)"
                >
              </label>
            </li>
          </ul>
        </section>
        <section class="canvas-options" aria-labelledby="canvas-options-heading">
          <h2 id="canvas-options-heading">オプション</h2>
          <label class="canvas-option">
            <input v-model="showGuides" type="checkbox">
            ガイド線を表示
          </label>
        </section>
      </aside>
      <section class="editor-canvas" aria-label="キャンバス">
        <p v-if="error && !baseImage" role="alert">{{ error }}</p>
        <ImagePreview
          v-if="baseImage"
          v-bind="baseImage"
          :additional-images="additionalImages"
          :booth-items="boothItems"
          :selected-booth-item-id="selectedBoothItemId"
          :show-guides="showGuides"
          @select-booth-item="selectedBoothItemId = $event"
          @transform-booth-item="updateBoothItem"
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
      @close="handleAssetDialogClose"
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
        role="tabpanel"
        aria-labelledby="asset-dialog-tab-asset"
      >
        <form class="asset-input-row asset-url-row" @submit.prevent="fetchBoothItem">
          <input
            v-model.trim="assetUrl"
            type="url"
            aria-label="BOOTHの商品URL"
            placeholder="BOOTHの商品URL"
            :disabled="!!assetRequest"
            required
          >
          <button type="submit" :disabled="!!assetRequest || !assetUrl">
            {{ assetRequest ? '取得中…' : '取得' }}
          </button>
        </form>
        <p v-if="assetError" role="alert">{{ assetError }}</p>
        <form v-if="assetDraft" class="asset-draft" @submit.prevent="addBoothItem">
          <label for="asset-product-name">商品名</label>
          <div class="asset-input-row">
            <input
              id="asset-product-name"
              v-model.trim="assetDraft.productName"
              type="text"
              :disabled="!!assetRequest"
              required
            >
            <button type="submit" :disabled="!!assetRequest || !assetDraft.productName">追加</button>
          </div>
          <p class="asset-draft-shop">by {{ assetDraft.shopName }}</p>
        </form>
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
import type { BoothItem, BoothItemTransform, CanvasBoothItem } from '~/utils/boothItem'
import type { LoadedImage } from '~/utils/readImage'

const ASSET_DIALOG_TABS = [
  { id: 'asset', label: 'アセット' },
  { id: 'text', label: 'テキスト' },
  { id: 'image', label: '画像' },
] as const

const baseImage = shallowRef<LoadedImage | null>(null)
const additionalImages = shallowRef<LoadedImage[]>([])
const boothItems = shallowRef<CanvasBoothItem[]>([])
const selectedBoothItemId = ref<number | null>(null)
const showGuides = ref(false)
let nextBoothItemId = 1
const baseThumbnail = useTemplateRef<HTMLDivElement>('baseThumbnail')
const assetDialog = useTemplateRef<HTMLDialogElement>('assetDialog')
const activeAssetTab = ref<(typeof ASSET_DIALOG_TABS)[number]['id']>('asset')
const error = ref('')
const assetUrl = ref('')
const assetError = ref('')
const assetDraft = ref<BoothItem | null>(null)
const assetRequest = shallowRef<AbortController | null>(null)

function scalePercent(scale: number) {
  return Number((scale * 100).toPrecision(4))
}

function handleBaseLoad([image]: LoadedImage[]) {
  if (image) baseImage.value = image
}

function removeBaseImage() {
  baseImage.value = null
  additionalImages.value = []
  boothItems.value = []
  selectedBoothItemId.value = null
  error.value = ''
  assetUrl.value = ''
  handleAssetDialogClose()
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

function handleAssetDialogClose() {
  activeAssetTab.value = 'asset'
  assetRequest.value?.abort()
  assetRequest.value = null
}

async function fetchBoothItem() {
  if (!baseImage.value || !assetUrl.value || assetRequest.value) return

  const request = new AbortController()
  assetRequest.value = request
  assetError.value = ''
  try {
    const item = await $fetch<BoothItem>('/api/booth-item', {
      method: 'POST',
      body: { url: assetUrl.value },
      signal: request.signal,
    })
    if (request.signal.aborted) return
    assetDraft.value = item
  } catch (error) {
    if (request.signal.aborted) return
    const status = error && typeof error === 'object' && 'statusCode' in error ? error.statusCode : undefined
    if (status === 400) {
      assetError.value = 'BOOTHの商品ページのURLを入力してください。'
    } else if (status === 404) {
      assetError.value = 'BOOTHの商品が見つかりませんでした。'
    } else {
      assetError.value = 'BOOTHの商品情報を取得できませんでした。'
    }
  } finally {
    if (assetRequest.value === request) assetRequest.value = null
  }
}

function addBoothItem() {
  const item = assetDraft.value
  if (!baseImage.value || !item?.productName || assetRequest.value) return

  const id = nextBoothItemId++
  boothItems.value = [...boothItems.value, { ...item, id, scale: 1 }]
  selectedBoothItemId.value = id
  assetDraft.value = null
  assetUrl.value = ''
  assetDialog.value?.close()
}

function updateBoothItem(id: number, transform: BoothItemTransform) {
  boothItems.value = boothItems.value.map(item => item.id === id ? { ...item, ...transform } : item)
}

function changeBoothItemSize(item: CanvasBoothItem, event: Event) {
  const input = event.currentTarget
  if (!(input instanceof HTMLInputElement)) return
  const scale = input.valueAsNumber / 100
  if (!Number.isFinite(scale) || scale <= 0) {
    input.value = String(scalePercent(item.scale))
    return
  }
  updateBoothItem(item.id, { scale })
}

watch(assetUrl, () => {
  assetDraft.value = null
  assetError.value = ''
})

watchEffect(() => {
  if (baseImage.value) baseThumbnail.value?.replaceChildren(baseImage.value.image)
}, { flush: 'post' })

onBeforeUnmount(() => assetRequest.value?.abort())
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

.canvas-sidebar {
  display: flex;
  flex-direction: column;
}

.canvas-options {
  margin-top: auto;
  padding-top: 24px;
}

.canvas-option {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 0.875rem;
  cursor: pointer;
}

.canvas-option input {
  margin: 0;
  accent-color: #a78bfa;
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
.asset-input-row {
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
.asset-image-panel,
.asset-draft {
  margin-top: 16px;
}

.asset-input-row input,
.asset-input-row button {
  padding: 8px;
  font: inherit;
}

.asset-input-row input {
  flex: 1;
  min-width: 0;
  border: 1px solid var(--editor-border-color);
  border-radius: 6px;
  background: #1f222d;
  color: inherit;
}

.asset-input-row button {
  white-space: nowrap;
}

.asset-draft .asset-input-row,
.asset-draft-shop {
  margin-block: 6px 0;
}

.asset-draft-shop {
  color: #c1c4d0;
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

.canvas-assets {
  margin-top: 20px;
}

.canvas-asset-list {
  display: grid;
  gap: 8px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.canvas-asset-item {
  min-width: 0;
  border: 1px solid var(--editor-border-color);
  border-radius: 8px;
  background: #292c37;
}

.canvas-asset-select {
  display: block;
  width: 100%;
  padding: 8px;
  border: 0;
  border-radius: 7px;
  color: inherit;
  background: transparent;
  font: inherit;
  text-align: left;
  cursor: pointer;
}

.canvas-asset-select[aria-pressed='true'] {
  background: #3b3255;
}

.canvas-asset-select strong,
.canvas-asset-select small {
  display: block;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.canvas-asset-select small {
  color: #c1c4d0;
}

.canvas-asset-size {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 4px;
  padding: 8px;
  font-size: 0.875rem;
}

.canvas-asset-size input {
  box-sizing: border-box;
  width: 5.5rem;
  min-width: 0;
  padding: 4px;
  border: 1px solid var(--editor-border-color);
  border-radius: 4px;
  color: inherit;
  background: #1f222d;
  font: inherit;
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

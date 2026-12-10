<template>
  <div class="editor">
    <header class="editor-header">
      <h1>
        <NuxtLink to="/">アバター写真と使用アセットを紐づけた画像を作るWebアプリ（名称未定）</NuxtLink>
      </h1>
      <button type="button" disabled>エクスポート</button>
    </header>
    <main class="editor-workspace">
      <aside class="editor-sidebar" aria-label="ベース画像">
        <ImageLoader
          label="ベース画像を選択"
          @loadstart="handleBaseLoadStart"
          @load="handleBaseLoad"
          @error="handleImageError"
        />
      </aside>
      <section class="editor-canvas" aria-label="キャンバス">
        <p v-if="error" role="alert">{{ error }}</p>
        <ImagePreview
          v-if="baseImage"
          v-bind="baseImage"
          :additional-images="additionalImages"
        />
      </section>
      <aside class="editor-sidebar" aria-label="追加画像">
        <ImageLoader
          :key="additionalLoaderKey"
          label="追加画像を選択"
          multiple
          @loadstart="error = ''"
          @load="handleAdditionalLoad"
          @error="handleImageError"
        />
      </aside>
    </main>
  </div>
</template>

<script setup lang="ts">
import type { LoadedImage } from '~/utils/readImage'

const baseImage = shallowRef<LoadedImage | null>(null)
const additionalImages = shallowRef<LoadedImage[]>([])
const additionalLoaderKey = ref(0)
const error = ref('')

function handleBaseLoadStart() {
  error.value = ''
  additionalImages.value = []
  additionalLoaderKey.value++
}

function handleBaseLoad([image]: LoadedImage[]) {
  if (image) baseImage.value = image
}

function handleAdditionalLoad(images: LoadedImage[]) {
  additionalImages.value = [...additionalImages.value, ...images]
}

function handleImageError() {
  error.value = '画像を読み込めませんでした。別の画像を選択してください。'
}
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

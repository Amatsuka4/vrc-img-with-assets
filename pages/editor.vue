<template>
  <main>
    <h1>アバター写真と使用アセットを紐づけた画像を作るWebアプリ（名称未定）</h1>
    <section class="image-editor">
      <ImageLoader
        label="ベース画像を選択"
        @loadstart="handleBaseLoadStart"
        @load="handleBaseLoad"
        @error="handleImageError"
      />
      <ImageLoader
        :key="additionalLoaderKey"
        label="追加画像を選択"
        multiple
        @loadstart="error = ''"
        @load="handleAdditionalLoad"
        @error="handleImageError"
      />
      <p v-if="error" role="alert">{{ error }}</p>
      <ImagePreview
        v-if="baseImage"
        v-bind="baseImage"
        :additional-images="additionalImages"
      />
    </section>
  </main>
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
.image-editor {
  margin-top: 24px;
}
</style>

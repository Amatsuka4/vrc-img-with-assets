<template>
  <div>
    <label>
      {{ label }}
      <input type="file" accept="image/*" :multiple="multiple" @change="loadImages">
    </label>
  </div>
</template>

<script setup lang="ts">
import { readImage, type LoadedImage } from '~/utils/readImage'

const props = withDefaults(defineProps<{ label?: string; multiple?: boolean }>(), {
  label: '画像を選択',
})
const emit = defineEmits<{
  loadstart: []
  load: [images: LoadedImage[]]
  error: [error: Error]
}>()
let loadId = 0
let additionalLoads = Promise.resolve()

function loadImages(event: Event) {
  const input = event.target
  if (!(input instanceof HTMLInputElement)) return
  const files = Array.from(input.files ?? [])
  if (!files.length) return
  input.value = ''

  if (!props.multiple) loadId++
  const id = loadId
  emit('loadstart')

  if (props.multiple) {
    additionalLoads = additionalLoads.then(() => decodeImages(files, id))
  } else {
    void decodeImages(files, id)
  }
}

async function decodeImages(files: File[], id: number) {
  if (id !== loadId) return
  try {
    const images = await Promise.all(files.map(readImage))
    if (id === loadId) emit('load', images)
  } catch (error) {
    if (id === loadId) {
      emit('error', error instanceof Error ? error : new Error(String(error)))
    }
  }
}

onBeforeUnmount(() => { loadId++ })
</script>

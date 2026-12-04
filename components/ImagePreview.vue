<template>
  <div ref="container" class="canvas-container" role="group" :aria-label="filename">
    <v-stage v-if="scale > 0" class="canvas-stage" :config="size">
      <v-layer :config="{ scaleX: scale, scaleY: scale }">
        <v-image :config="{ image, ...imageSize }" />
        <v-image
          v-for="(config, index) in additionalConfigs"
          :key="index"
          :config="config"
        />
      </v-layer>
    </v-stage>
  </div>
</template>

<script setup lang="ts">
import type { LoadedImage } from '~/utils/readImage'

const props = defineProps<LoadedImage & { additionalImages: LoadedImage[] }>()

const container = useTemplateRef<HTMLDivElement>('container')
const availableWidth = ref(0)
const availableHeight = ref(0)
let observer: ResizeObserver | undefined

const imageSize = computed(() => ({
  width: props.image.naturalWidth,
  height: props.image.naturalHeight,
}))
const scale = computed(() => Math.min(
  availableWidth.value / imageSize.value.width,
  availableHeight.value / imageSize.value.height,
))
const size = computed(() => ({
  width: imageSize.value.width * scale.value,
  height: imageSize.value.height * scale.value,
}))

const additionalConfigs = computed(() => props.additionalImages.map(({ image }) => {
  const scale = Math.min(
    1,
    imageSize.value.width / 2 / image.naturalWidth,
    imageSize.value.height / 2 / image.naturalHeight,
  )
  return {
    image,
    width: image.naturalWidth * scale,
    height: image.naturalHeight * scale,
    draggable: true,
  }
}))

function measureCanvasSpace() {
  availableWidth.value = container.value?.clientWidth ?? 0
  availableHeight.value = window.innerHeight * 0.75
}

onMounted(() => {
  measureCanvasSpace()
  observer = new ResizeObserver(measureCanvasSpace)
  if (container.value) observer.observe(container.value)
  window.addEventListener('resize', measureCanvasSpace)
})

onBeforeUnmount(() => {
  observer?.disconnect()
  window.removeEventListener('resize', measureCanvasSpace)
})
</script>

<style scoped>
.canvas-container {
  margin-top: 16px;
}

.canvas-stage {
  width: max-content;
  margin-inline: auto;
}
</style>

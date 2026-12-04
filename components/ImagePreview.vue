<template>
  <div class="canvas-container" role="group" :aria-label="filename">
    <v-stage :config="size">
      <v-layer>
        <v-image :config="{ image, ...size }" />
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

const size = computed(() => {
  const scale = Math.min(1, 640 / props.image.naturalWidth, 480 / props.image.naturalHeight)
  return {
    width: props.image.naturalWidth * scale,
    height: props.image.naturalHeight * scale,
  }
})

const additionalConfigs = computed(() => props.additionalImages.map(({ image }) => {
  const scale = Math.min(
    1,
    size.value.width / 2 / image.naturalWidth,
    size.value.height / 2 / image.naturalHeight,
  )
  return {
    image,
    width: image.naturalWidth * scale,
    height: image.naturalHeight * scale,
    draggable: true,
  }
}))
</script>

<style scoped>
.canvas-container {
  width: max-content;
  max-width: 100%;
  margin: 16px auto 0;
  overflow: auto;
}
</style>

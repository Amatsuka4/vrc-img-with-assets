<template>
  <div ref="container" class="canvas-container" role="group" :aria-label="canvasLabel">
    <v-stage v-if="scale > 0" class="canvas-stage" :config="size" @pointerdown="emit('selectBoothItem', null)">
      <v-layer :config="{ scaleX: scale, scaleY: scale }">
        <v-image :config="{ image, ...imageSize }" />
        <v-image
          v-for="(config, index) in additionalConfigs"
          :key="index"
          :config="config"
        />
        <v-group
          v-for="{ id, config, title, shop } in boothTextConfigs"
          :key="id"
          :config="config"
          @pointerdown="selectBoothItem(id, $event)"
          @dragend="updateBoothTransform(id, $event)"
          @transformend="updateBoothTransform(id, $event)"
        >
          <v-text :config="title" />
          <v-text :config="shop" />
        </v-group>
      </v-layer>
      <v-layer v-if="showGuides || boothItems.length">
        <template v-if="showGuides">
          <v-line
            v-for="(points, index) in guideLines"
            :key="index"
            :config="{
              points,
              stroke: '#fff',
              strokeWidth: 1,
              opacity: 0.75,
              listening: false,
            }"
          />
        </template>
        <v-transformer
          v-if="boothItems.length"
          ref="boothTransformer"
          :config="BOOTH_TRANSFORMER"
          @pointerdown="$event.cancelBubble = true"
        />
      </v-layer>
    </v-stage>
  </div>
</template>

<script setup lang="ts">
import type { KonvaEventObject } from 'konva/lib/Node'
import { Text, type TextConfig } from 'konva/lib/shapes/Text'
import type { Transformer, TransformerConfig } from 'konva/lib/shapes/Transformer'
import type { VueKonvaRef } from 'vue-konva'
import type { BoothItemTransform, CanvasBoothItem } from '~/utils/boothItem'
import type { LoadedImage } from '~/utils/readImage'

const props = defineProps<LoadedImage & {
  additionalImages: LoadedImage[]
  boothItems: CanvasBoothItem[]
  selectedBoothItemId: number | null
  showGuides: boolean
}>()
const emit = defineEmits<{
  selectBoothItem: [id: number | null]
  transformBoothItem: [id: number, transform: BoothItemTransform]
}>()

const BOOTH_FONT = 'Hiragino Sans, Noto Sans JP, Yu Gothic, Meiryo, sans-serif'
const BOOTH_TEXT = {
  width: 300,
  lineHeight: 1.2,
  wrap: 'char',
  stroke: '#fff',
  strokeWidth: 1.5,
  fillAfterStrokeEnabled: true,
} as const
const BOOTH_TITLE = {
  ...BOOTH_TEXT,
  fontFamily: BOOTH_FONT,
  fontSize: 23,
  fontStyle: 'bold',
  fill: '#191b26',
}
const BOOTH_SHOP = {
  ...BOOTH_TEXT,
  fontFamily: `Helvetica Neue, Arial, ${BOOTH_FONT}`,
  fontSize: 17,
  fontStyle: 'normal',
  fill: '#515667',
}
const BOOTH_BYLINE_GAP = 5
const BOOTH_TEXT_GAP = 16
const BOOTH_TRANSFORMER: TransformerConfig = {
  enabledAnchors: ['top-left', 'top-right', 'bottom-left', 'bottom-right'],
  rotateEnabled: false,
  flipEnabled: false,
  keepRatio: true,
  shiftBehavior: 'none',
  padding: 3,
  borderStroke: '#a78bfa',
  anchorStroke: '#a78bfa',
}

const container = useTemplateRef<HTMLDivElement>('container')
const boothTransformer = useTemplateRef<VueKonvaRef<Transformer>>('boothTransformer')
const availableWidth = ref(0)
const availableHeight = ref(0)
let observer: ResizeObserver | undefined

function fitBoothText(measurement: Text, config: TextConfig) {
  measurement.setAttrs(config)
  const width = Math.min(BOOTH_TEXT.width, Math.ceil(measurement.getTextWidth()) + 1)
  return { ...config, width }
}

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
const guideLines = computed(() => {
  const { width, height } = size.value
  return [1 / 3, 2 / 3].flatMap((fraction) => {
    const x = Math.floor(width * fraction) + 0.5
    const y = Math.floor(height * fraction) + 0.5
    return [[x, 0, x, height], [0, y, width, y]]
  })
})
const boothTextScale = computed(() => Math.min(imageSize.value.width / 960, imageSize.value.height / 320))

const canvasLabel = computed(() => [
  props.filename,
  ...props.boothItems.map(({ productName, shopName }) => `${productName}、${shopName}`),
].join('。'))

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

const boothTextConfigs = computed(() => {
  if (!props.boothItems.length) return []

  const { width, height } = imageSize.value
  const scale = boothTextScale.value
  const padding = BOOTH_TEXT_GAP * scale
  const columnWidth = (BOOTH_TEXT.width + BOOTH_TEXT_GAP) * scale
  let x = width - columnWidth
  let y = padding
  const measurement = new Text(BOOTH_TEXT)

  const configs = props.boothItems.map((item) => {
    const { id, productName, shopName } = item
    const title = fitBoothText(measurement, { ...BOOTH_TITLE, text: productName })
    const shopY = measurement.height() + BOOTH_BYLINE_GAP
    const shop = fitBoothText(measurement, { ...BOOTH_SHOP, text: `by ${shopName}`, y: shopY })
    const textHeight = (shopY + measurement.height()) * scale
    if (y > padding && y + textHeight + padding > height) {
      x = Math.max(padding, x - columnWidth)
      y = padding
    }
    const position = item.position ?? { x, y }
    const itemScale = scale * item.scale
    y += textHeight + padding
    return {
      id,
      title,
      shop,
      config: {
        id: `booth-item-${id}`,
        ...position,
        scaleX: itemScale,
        scaleY: itemScale,
        draggable: true,
      },
    }
  })
  measurement.destroy()
  return configs
})

function selectBoothItem(id: number, event: KonvaEventObject<PointerEvent>) {
  event.cancelBubble = true
  emit('selectBoothItem', id)
}

function updateBoothTransform(id: number, event: KonvaEventObject<Event>) {
  const node = event.currentTarget
  const scale = node.scaleX() / boothTextScale.value
  if (!Number.isFinite(scale) || scale <= 0) return
  emit('transformBoothItem', id, { position: node.position(), scale })
}

function measureCanvasSpace() {
  availableWidth.value = container.value?.clientWidth ?? 0
  availableHeight.value = window.innerHeight * 0.75
}

watchEffect(() => {
  const transformer = boothTransformer.value?.getNode()
  const id = props.selectedBoothItemId
  if (!transformer) return
  const selectedNode = id === null ? undefined : transformer.getStage()?.findOne(`#booth-item-${id}`)
  if (transformer.nodes()[0] !== selectedNode) transformer.nodes(selectedNode ? [selectedNode] : [])
}, { flush: 'post' })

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

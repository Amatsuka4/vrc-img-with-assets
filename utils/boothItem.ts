export type BoothItem = {
  productName: string
  shopName: string
}

export type BoothItemTransform = {
  scale: number
  position?: { x: number; y: number }
}

export type CanvasBoothItem = BoothItem & BoothItemTransform & { id: number }

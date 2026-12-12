import type { BoothItem } from '~/utils/boothItem'

type BoothProduct = {
  name?: unknown
  shop?: { name?: unknown }
}

export default defineEventHandler(async (event): Promise<BoothItem> => {
  const body = await readBody<{ url?: unknown }>(event)
  const rawUrl = body?.url
  const url = typeof rawUrl === 'string' && URL.canParse(rawUrl) ? new URL(rawUrl) : null
  const itemId = url?.pathname.match(/^\/(?:[a-z]{2}(?:-[a-z]{2})?\/)?items\/([1-9]\d{0,15})\/?$/i)?.[1]
  if (
    !itemId || !url || url.protocol !== 'https:' || url.username || url.password || url.port
    || !/^(?:[a-z0-9-]+\.)?booth\.pm$/.test(url.hostname)
  ) {
    throw createError({ statusCode: 400, statusMessage: 'Invalid BOOTH product URL' })
  }

  // Only the item ID reaches the upstream URL, and redirects stay disabled.
  const response = await fetch(`https://booth.pm/ja/items/${itemId}.json`, {
    headers: { accept: 'application/json' },
    redirect: 'error',
    signal: AbortSignal.timeout(8_000),
  }).catch(() => null)

  if (response?.status === 404) {
    throw createError({ statusCode: 404, statusMessage: 'BOOTH product not found' })
  }
  if (!response?.ok) {
    throw createError({ statusCode: 502, statusMessage: 'BOOTH request failed' })
  }

  const item: BoothProduct | null = await response.json().catch(() => null)
  const productName = typeof item?.name === 'string' ? item.name.trim() : ''
  const shopName = typeof item?.shop?.name === 'string' ? item.shop.name.trim() : ''
  if (!productName || !shopName) {
    throw createError({ statusCode: 502, statusMessage: 'Incomplete BOOTH product data' })
  }

  return { productName, shopName }
})

import { loadImage, toileEnData } from '../image-data.js'
import { BODY_EDGE_ALPHA, bodyTintRamp, tintRamp } from './tint.js'

export { loadImage }

export type TintPart = 'body' | 'ball'

const cache = new Map<string, Promise<string>>()

export function tinted(url: string, hex: string, part: TintPart): Promise<string> {
  const clef = `${part} ${hex.toLowerCase()} ${url}`
  let pending = cache.get(clef)
  if (!pending) {
    pending = loadImage(url).then((img) => {
      const canvas = document.createElement('canvas')
      canvas.width = img.naturalWidth
      canvas.height = img.naturalHeight
      const ctx = canvas.getContext('2d', { willReadFrequently: true })!
      ctx.drawImage(img, 0, 0)
      const data = ctx.getImageData(0, 0, canvas.width, canvas.height)
      const ramp = part === 'body' ? bodyTintRamp(hex) : tintRamp(hex)
      const edge = part === 'body' ? BODY_EDGE_ALPHA : 0
      const px = data.data

      for (let i = 0; i < px.length; i += 4) {
        const g = px[i]! * 3
        px[i] = ramp[g]!
        px[i + 1] = ramp[g + 1]!
        px[i + 2] = ramp[g + 2]!
        const alpha = px[i + 3]!
        if (alpha < edge) px[i + 3] = Math.max(0, 2 * alpha - edge)
      }
      ctx.putImageData(data, 0, 0)
      return toileEnData(canvas, 0.92)
    })

    pending.catch(() => cache.delete(clef))
    cache.set(clef, pending)
  }
  return pending
}

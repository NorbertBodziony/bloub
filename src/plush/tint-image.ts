import { BODY_EDGE_ALPHA, bodyTintRamp, tintRamp } from './tint.js'

export type TintPart = 'body' | 'ball'

const cache = new Map<string, Promise<string>>()

function enData(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const lecteur = new FileReader()
    lecteur.onload = () =>
      typeof lecteur.result === 'string' ? resolve(lecteur.result) : reject(new Error('plush: teinture illisible'))
    lecteur.onerror = () => reject(lecteur.error ?? new Error('plush: teinture illisible'))
    lecteur.readAsDataURL(blob)
  })
}

export function loadImage(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.crossOrigin = 'anonymous'
    img.onload = () => resolve(img)
    img.onerror = () => reject(new Error(`plush: image introuvable ${url}`))
    img.src = url
  })
}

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
      return new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/webp', 0.92)).then((blob) =>
        blob ? enData(blob) : canvas.toDataURL()
      )
    })

    pending.catch(() => cache.delete(clef))
    cache.set(clef, pending)
  }
  return pending
}

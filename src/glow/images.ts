import { loadImage, toileEnData } from '../image-data.js'
import { table, type Rampe } from './couleur.js'

/*
 * Les images du rendu lumineux, cote navigateur : charger, teindre, et savoir ce qui est
 * peint sous un point. Une image teinte est une URL `data:` posee dans une `<image>`, comme
 * la peluche : une toile par bot aurait repeint a chaque montage.
 */

const chargees = new Map<string, Promise<HTMLImageElement>>()
/** Une image chargee ET decodee, gardee : l'echange d'un corps ne laisse pas de trou. */
export function charge(url: string): Promise<HTMLImageElement> {
  let image = chargees.get(url)
  if (!image) {
    image = loadImage(url).then(async (img) => {
      await img.decode?.().catch(() => {})
      return img
    })
    image.catch(() => chargees.delete(url))
    chargees.set(url, image)
  }
  return image
}

/** assez pour toutes les couleurs d'une page ; au-dela (un curseur de couleur), la plus ancienne part */
const TEINTES_MAX = 96
const teintes = new Map<string, Promise<string>>()

/** Un corps gris passe dans une rampe : chaque gris est une place sur la rampe. */
export function corpsTeint(url: string, rampe: Rampe): Promise<string> {
  const clef = `${rampe.join('')}|${url}`
  let teinte = teintes.get(clef)
  if (!teinte) {
    teinte = charge(url).then((img) => {
      const canvas = document.createElement('canvas')
      canvas.width = img.naturalWidth
      canvas.height = img.naturalHeight
      const ctx = canvas.getContext('2d', { willReadFrequently: true })!
      ctx.drawImage(img, 0, 0)
      const data = ctx.getImageData(0, 0, canvas.width, canvas.height)
      const couleurs = table(rampe)
      const px = data.data
      for (let i = 0; i < px.length; i += 4) {
        const g = px[i]! * 3
        px[i] = couleurs[g]!
        px[i + 1] = couleurs[g + 1]!
        px[i + 2] = couleurs[g + 2]!
      }
      ctx.putImageData(data, 0, 0)
      return toileEnData(canvas, 0.95)
    })
    teinte.catch(() => teintes.delete(clef))
    teintes.set(clef, teinte)
    if (teintes.size > TEINTES_MAX) teintes.delete(teintes.keys().next().value!)
  }
  return teinte
}

export interface Silhouette {
  l: number
  h: number
  alpha: Uint8ClampedArray
}

/** la silhouette n'a pas besoin de la finesse de l'image : un doigt non plus */
const COTE_SILHOUETTE = 160
/** plus opaque que l'ombre d'un bord de chapeau */
const PLEIN = 130
const silhouettes = new Map<string, Promise<Silhouette>>()

export function silhouette(url: string): Promise<Silhouette> {
  let s = silhouettes.get(url)
  if (!s) {
    s = charge(url).then((img) => {
      const k = Math.min(1, COTE_SILHOUETTE / Math.max(img.naturalWidth, img.naturalHeight))
      const canvas = document.createElement('canvas')
      const l = (canvas.width = Math.max(1, Math.round(img.naturalWidth * k)))
      const h = (canvas.height = Math.max(1, Math.round(img.naturalHeight * k)))
      const ctx = canvas.getContext('2d', { willReadFrequently: true })!
      ctx.drawImage(img, 0, 0, l, h)
      return { l, h, alpha: ctx.getImageData(0, 0, l, h).data.filter((_, i) => i % 4 === 3) }
    })
    s.catch(() => silhouettes.delete(url))
    silhouettes.set(url, s)
  }
  return s
}

/** Vrai si l'image, posee dans `boite`, est peinte au point (x, y). */
export function peintEn(
  s: Silhouette | undefined,
  [bx, by, bl, bh]: readonly [number, number, number, number],
  x: number,
  y: number
): boolean {
  if (!s) return false
  const u = Math.floor(((x - bx) / bl) * s.l)
  const v = Math.floor(((y - by) / bh) * s.h)
  return u >= 0 && v >= 0 && u < s.l && v < s.h && s.alpha[v * s.l + u]! > PLEIN
}

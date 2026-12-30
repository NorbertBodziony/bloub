/*
 * Les couleurs du rendu lumineux, sans DOM. Un corps est une image grise dont chaque gris est
 * une place sur une RAMPE de 17 couleurs : profond en haut, lumineux en bas. Changer de
 * couleur, c'est changer de rampe. Tout se melange en OKLab : un degrade lineaire en sRGB
 * passe par du gris entre deux teintes vives.
 */
export type Lab = [number, number, number]
/** 17 couleurs `#rrggbb`, du haut du corps vers sa base */
export type Rampe = readonly string[]
export type GlowEyes = 'auto' | 'light' | 'dark'

const PAS = 17
export const CREME = '#fbf6ee'

const lin = (v: number) => (v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4
const enc = (v: number) =>
  255 * Math.min(1, Math.max(0, v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055))

export function lab(hex: string): Lab {
  const [r, g, b] = [1, 3, 5].map((i) => lin(parseInt(hex.slice(i, i + 2), 16))) as Lab
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b)
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b)
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b)
  return [
    0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s
  ]
}

function rgb([L, a, b]: Lab): Lab {
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3
  return [
    enc(4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s),
    enc(-1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s),
    enc(-0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s)
  ]
}

const melange = (a: Lab, b: Lab, t: number): Lab => [
  a[0] + (b[0] - a[0]) * t,
  a[1] + (b[1] - a[1]) * t,
  a[2] + (b[2] - a[2]) * t
]
const hexa = (c: Lab) => '#' + rgb(c).map((v) => Math.round(v).toString(16).padStart(2, '0')).join('')
const rampe = (f: (i: number) => Lab): Rampe => Array.from({ length: PAS }, (_, i) => hexa(f(i)))

/** La rampe d'une couleur choisie a la main : profond, milieu, lumineux. */
export function rampeDeTrois([haut, milieu, bas]: readonly [string, string, string]): Rampe {
  const [a, b, c] = [lab(haut), lab(milieu), lab(bas)]
  return rampe((i) => (i < 8 ? melange(a, b, i / 8) : melange(b, c, (i - 8) / 8)))
}

/**
 * La rampe d'une couleur QUELCONQUE, dans l'esprit des originaux : profonde en haut, la
 * couleur elle-meme au milieu, puis une teinte voisine et lumineuse. CHOISI, juge a l'oeil.
 */
export function rampeDe(hex: string): Rampe {
  const [L, a, b] = lab(hex)
  const C = Math.hypot(a, b)
  const h = Math.atan2(b, a)
  const deg = (h * 180) / Math.PI
  // vers le jaune pour les chauds et les verts, le cyan pour les bleus, le rose pour les violets
  const but = deg > -20 && deg < 110 ? 95 : deg >= 110 && deg < 175 ? 125 : deg < -95 || deg >= 175 ? -165 : -30
  const tour = Math.max(-45, Math.min(45, ((but - deg + 540) % 360) - 180))
  const vers = (l: number, c: number, d: number): Lab => {
    const r = h + (d * Math.PI) / 180
    return [l, c * Math.cos(r), c * Math.sin(r)]
  }
  // un jaune sombre est un brun : passer par l'orange
  const chaud = deg > 40 && deg < 118 && C > 0.08
  const haut = chaud
    ? vers(L * 0.66, C * 0.98, -(deg - 40) * 0.75)
    : vers(Math.max(0.16, L * 0.52), C * 0.72, -tour * 0.2)
  const milieu = vers(L, C, 0)
  const bas = vers(Math.min(0.9, L + 0.24), C * 0.92, tour)
  return rampe((i) => (i < 9 ? melange(haut, milieu, i / 8.5) : melange(milieu, bas, (i - 8.5) / 7.5)))
}

/**
 * Des yeux sombres ont besoin d'un fond : un corps profond est eclairci jusqu'a la hauteur
 * des yeux (`oeil`, leur place sur la rampe), et de moins en moins en dessous. Une rampe
 * deja claire revient telle quelle.
 */
export function eclaircie(couleurs: Rampe, oeil: number): Rampe {
  const c = couleurs.map(lab)
  const i0 = Math.min(PAS - 2, Math.floor(oeil))
  const gain = Math.max(0, 0.6 - melange(c[i0]!, c[i0 + 1]!, oeil - i0)[0])
  if (!gain) return couleurs
  return rampe((i) => {
    const w = i <= oeil ? 1 : ((PAS - 1 - i) / (PAS - 1 - oeil)) ** 1.3
    const [L, a, b] = c[i]!
    const k = 1 + 0.5 * gain * w
    return [L + gain * w, a * k, b * k]
  })
}

/** La couleur des yeux : creme, ou l'ombre du corps. `auto` les assombrit sur un corps pale. */
export function couleurDesYeux(couleurs: Rampe, yeux: GlowEyes): string {
  const [L, a, b] = lab(couleurs[7]!)
  if (yeux === 'dark') return hexa([0.19, a * 0.35, b * 0.3])
  return yeux === 'auto' && L > 0.69 ? hexa([0.27, a * 0.6, b * 0.45]) : CREME
}

/** La lueur : UNE teinte pour tout le halo, celle du corps juste sous son milieu, un peu plus pure. */
export function couleurDeLueur(couleurs: Rampe): string {
  const [L, a, b] = lab(couleurs[10]!)
  return hexa([L, a * 1.12, b * 1.12])
}

/** 256 couleurs (r, v, b a la suite) : la valeur de gris du corps indexe directement dedans. */
export function table(couleurs: Rampe): Uint8Array {
  const c = couleurs.map(lab)
  const out = new Uint8Array(256 * 3)
  for (let i = 0; i < 256; i++) {
    const q = (i / 255) * (PAS - 1)
    const k = Math.min(PAS - 2, Math.floor(q))
    out.set(rgb(melange(c[k]!, c[k + 1]!, q - k)).map(Math.round), i * 3)
  }
  return out
}

/** Le melange de deux couleurs `#rrggbb`, en OKLab. */
export const melangeHex = (a: string, b: string, t: number): string =>
  t <= 0 || a === b ? a : t >= 1 ? b : hexa(melange(lab(a), lab(b), t))

/**
 * Une boule de la couleur du personnage, peinte comme lui, en URL `data:`. Elle remplit
 * `BOULE` (`plush/dots.ts`) de son image, comme la boule de feutre qu'elle remplace.
 */
export const boule = (couleurs: Rampe): string =>
  `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-50 -50 100 100" width="100" height="100"><linearGradient id="g" x2="0" y2="1"><stop stop-color="${couleurs[4]}"/><stop offset=".5" stop-color="${couleurs[9]}"/><stop offset="1" stop-color="${couleurs[15]}"/></linearGradient><circle r="40" fill="url(#g)"/></svg>`
  )}`

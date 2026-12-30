/*
 * Les outils de dessin des surprises : des courbes de temps, des lumieres et des formes, sans
 * etat. Une forme tient dans un carre de 100 unites centre sur l'origine ; `at` la pose.
 */
export const clamp = (v: number) => Math.min(1, Math.max(0, v))
export const out = (u: number) => 1 - (1 - clamp(u)) ** 3
export const soft = (u: number) => {
  const v = clamp(u)
  return v * v * (3 - 2 * v)
}
/** entre en `a` secondes, sort sur les `b` dernieres */
export const env = (t: number, d: number, a: number, b: number) => soft(t / a) * soft((d - t) / b)
export const rnd = (i: number) => {
  const v = Math.sin(i * 127.1 + 11.7) * 43758.5453
  return v - Math.floor(v)
}
export const TAU = Math.PI * 2

export function halo(c: CanvasRenderingContext2D, x: number, y: number, r: number, col: string, a: number) {
  if (r <= 0 || a <= 0) return
  const g = c.createRadialGradient(x, y, 0, x, y, r)
  g.addColorStop(0, col)
  g.addColorStop(0.35, col + 'aa')
  g.addColorStop(1, col + '00')
  c.save()
  c.globalAlpha *= a
  c.fillStyle = g
  c.beginPath()
  c.arc(x, y, r, 0, TAU)
  c.fill()
  c.restore()
}
/** remplit le trace courant comme les personnages sont peints : profond en haut, lumineux en bas */
export function gum(c: CanvasRenderingContext2D, y0: number, y1: number, deep: string, bright: string) {
  const g = c.createLinearGradient(0, y0, 0, y1)
  g.addColorStop(0, deep)
  g.addColorStop(1, bright)
  c.fillStyle = g
  c.fill()
}
export function at(c: CanvasRenderingContext2D, x: number, y: number, s: number, r: number, a: number, f: () => void) {
  if (s <= 0 || a <= 0) return
  c.save()
  c.translate(x, y)
  c.rotate(r)
  c.scale(s, s)
  c.globalAlpha *= clamp(a)
  f()
  c.restore()
}
export const heart = (c: CanvasRenderingContext2D) => {
  c.beginPath()
  c.moveTo(0, 46)
  c.bezierCurveTo(-70, 0, -52, -48, -24, -48)
  c.bezierCurveTo(-8, -48, 0, -36, 0, -28)
  c.bezierCurveTo(0, -36, 8, -48, 24, -48)
  c.bezierCurveTo(52, -48, 70, 0, 0, 46)
}
export const star = (c: CanvasRenderingContext2D, k = 0.16) => {
  c.beginPath()
  for (let i = 0; i < 4; i++) {
    const a = (i * TAU) / 4 - TAU / 4,
      b = a + TAU / 4,
      m = a + TAU / 8
    if (!i) c.moveTo(50 * Math.cos(a), 50 * Math.sin(a))
    c.quadraticCurveTo(50 * k * Math.cos(m), 50 * k * Math.sin(m), 50 * Math.cos(b), 50 * Math.sin(b))
  }
}
export const twinkle = (c: CanvasRenderingContext2D, x: number, y: number, s: number, a: number, col: string) => {
  halo(c, x, y, 80 * s, col, a * 0.5)
  at(c, x, y, s, 0, a, () => {
    star(c)
    c.fillStyle = col
    c.fill()
  })
}

/* --- les formes -------------------------------------------------------------- */

export type Trace = (c: CanvasRenderingContext2D) => void
export const trait = (c: CanvasRenderingContext2D, pts: readonly (readonly [number, number])[]) => {
  c.beginPath()
  pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)))
  c.closePath()
}
/** etoile a cinq branches, aux pointes rondes : le contour du meme ton arrondit les angles */
export const etoile5: Trace = (c) =>
  trait(
    c,
    Array.from({ length: 10 }, (_, i) => {
      const a = (i * TAU) / 10 - TAU / 4,
        r = i % 2 ? 22 : 44
      return [r * Math.cos(a), r * Math.sin(a)] as const
    })
  )
export const gemme: Trace = (c) => trait(c, [[-22, -36], [22, -36], [40, -8], [0, 40], [-40, -8]])
export const goutte: Trace = (c) => {
  c.beginPath()
  c.moveTo(0, -48)
  c.bezierCurveTo(10, -20, 34, -4, 34, 18)
  c.arc(0, 18, 34, 0, Math.PI)
  c.bezierCurveTo(-34, -4, -10, -20, 0, -48)
}
export const feuille: Trace = (c) => {
  c.beginPath()
  c.moveTo(0, 48)
  c.bezierCurveTo(-50, 10, -30, -40, 0, -50)
  c.bezierCurveTo(30, -40, 50, 10, 0, 48)
}
export const petale: Trace = (c) => {
  c.beginPath()
  c.ellipse(0, 0, 26, 44, 0, 0, TAU)
}
export const patte: Trace = (c) => {
  c.beginPath()
  c.ellipse(0, 22, 25, 19, 0, 0, TAU)
  // les doigts se detachent du coussinet, contour compris : colles, ils font une tache
  for (const [x, y] of [[-40, -6], [-15, -31], [15, -31], [40, -6]] as const) {
    c.moveTo(x + 9, y)
    c.ellipse(x, y, 9, 12, 0, 0, TAU)
  }
}
export const chauve: Trace = (c) => {
  c.beginPath()
  c.moveTo(0, 22)
  c.quadraticCurveTo(-12, 6, -26, 18)
  c.quadraticCurveTo(-36, 0, -62, 8)
  c.quadraticCurveTo(-50, -34, -16, -16)
  c.lineTo(-11, -34)
  c.lineTo(0, -22)
  c.lineTo(11, -34)
  c.lineTo(16, -16)
  c.quadraticCurveTo(50, -34, 62, 8)
  c.quadraticCurveTo(36, 0, 26, 18)
  c.quadraticCurveTo(12, 6, 0, 22)
}
/** une carotte : la racine dans la couleur de la gerbe, les fanes par-dessus */
export const carotte: Trace = (c) => {
  c.beginPath()
  c.moveTo(-22, -22)
  c.bezierCurveTo(-26, 4, -8, 48, 0, 50)
  c.bezierCurveTo(8, 48, 26, 4, 22, -22)
  c.quadraticCurveTo(0, -36, -22, -22)
}
export const fanes: Trace = (c) => {
  c.fillStyle = '#1fae4b'
  for (const r of [-0.5, 0, 0.5]) {
    c.beginPath()
    c.ellipse(Math.sin(r) * 38, -30 - Math.cos(r) * 14, 8, 20, r, 0, TAU)
    c.fill()
  }
}

/** peint une forme en gomme ; le contour du meme ton arrondit ses angles */
export const peint = (c: CanvasRenderingContext2D, forme: Trace, profond: string, clair: string) => {
  forme(c)
  c.lineJoin = 'round'
  c.lineWidth = 10
  const g = c.createLinearGradient(0, -50, 0, 50)
  g.addColorStop(0, profond)
  g.addColorStop(1, clair)
  c.fillStyle = c.strokeStyle = g
  c.fill()
  c.save()
  // a demi transparent, le contour ne se peint qu'au dehors : sinon il double le bord
  if (c.globalAlpha < 0.99) {
    c.rect(-500, -500, 1000, 1000)
    c.clip('evenodd')
    // le trace seul : le cadre du detourage se verrait
    forme(c)
  }
  c.stroke()
  c.restore()
}
/** une trainee droite, de rien (x0, y0) a la largeur `l` (x1, y1) */
export function trainee(c: CanvasRenderingContext2D, x0: number, y0: number, x1: number, y1: number, l: number, col: string) {
  const n = Math.hypot(x1 - x0, y1 - y0)
  if (n < 1) return
  const nx = ((y1 - y0) / n) * (l / 2),
    ny = ((x0 - x1) / n) * (l / 2),
    g = c.createLinearGradient(x0, y0, x1, y1)
  g.addColorStop(0, col + '00')
  g.addColorStop(1, col)
  c.fillStyle = g
  c.beginPath()
  c.moveTo(x0, y0)
  c.lineTo(x1 + nx, y1 + ny)
  c.arc(x1, y1, l / 2, Math.atan2(ny, nx), Math.atan2(ny, nx) + Math.PI, true)
  c.closePath()
  c.fill()
}
/** des rayons de lumiere autour d'un point, pleins au centre et nuls au bout */
export function rayons(
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  n: number,
  r: number,
  angle: number,
  col: string,
  a: number
) {
  if (r <= 0 || a <= 0) return
  const g = c.createRadialGradient(x, y, 0, x, y, r)
  g.addColorStop(0.35, col + 'dd')
  g.addColorStop(0.65, col + '55')
  g.addColorStop(1, col + '00')
  c.save()
  c.globalAlpha *= a
  c.fillStyle = g
  c.beginPath()
  for (let i = 0; i < n; i++) {
    const m = angle + (i * TAU) / n,
      l = (TAU / n) * (i % 2 ? 0.17 : 0.28)
    c.moveTo(x, y)
    c.lineTo(x + r * Math.cos(m - l), y + r * Math.sin(m - l))
    c.lineTo(x + r * Math.cos(m + l), y + r * Math.sin(m + l))
    c.closePath()
  }
  c.fill()
  c.restore()
}

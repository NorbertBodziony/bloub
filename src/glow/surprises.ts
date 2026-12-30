import type { GlowCharacterId } from './catalogue.js'
import { NUMEROS } from './numeros.js'
import { TAU, at, env, gum, halo, heart, out, rnd, soft, twinkle } from './pinceau.js'
import type { Humeur } from './visage.js'

/*
 * Les surprises d'un clic. Chaque dessin est une fonction PURE du temps ecoule depuis le
 * clic : rien n'est garde d'une image a l'autre, donc une surprise se fige et se rejoue. Les
 * coordonnees sont celles du cadre de la peinture (1254 px, `cadres.ts`). L'accessoire ne
 * bouge jamais : les dessins vont derriere le personnage, sur sa peau ou devant lui.
 */
export type SurpriseId =
  | 'hearts'
  | 'signal'
  | 'sprouts'
  | 'spores'
  | 'rainbow'
  | 'sunshine'
  | 'storm'
  | 'ink'
  | 'music'
  | 'chameleon'
  | 'spikes'
  | 'phases'
  | 'sleep'
  | 'supernova'
  | 'treasure'
  | 'blaze'
  | 'splash'
  | 'vanish'
  | 'prowl'
  | 'carrots'
  | 'bubbles'
  | 'orbit'
  | 'jungle'
  | 'heartbeat'
  | 'prism'
  | 'whirl'
  | 'tesla'
  | 'spell'
  | 'blooms'
  | 'lasso'
  | 'lantern'

/** ce que le pointeur a touche */
export type GlowPart = 'body' | 'hat'

type Boite = readonly [number, number, number, number]
/** de quoi dessiner : la toile, et les images du personnage dans leurs boites */
export interface Scene {
  c: CanvasRenderingContext2D
  body: CanvasImageSource
  /** absente d'un personnage sans accessoire */
  hat?: CanvasImageSource | undefined
  /** la part d'un chapeau ouvert qui passe derriere la tete, dans la boite du chapeau */
  back?: CanvasImageSource | undefined
  box: Boite
  hatBox: Boite
  eye: string
}
export type Dessin = (s: Scene, t: number, d: number) => void

export interface Surprise {
  id: SurpriseId
  who: GlowCharacterId
  /** `rage` : trop de clics de suite */
  on: GlowPart | 'rage'
  /** duree, en secondes */
  d: number
  mood: Humeur
  behind?: Dessin
  skin?: Dessin
  over?: Dessin
  /**
   * La couleur que le personnage prend : un rang dans ses looks et sa force. Avec `walk`, il
   * traverse un a un les looks qu'il ne porte pas, et `look` est l'etape.
   */
  tint?: (t: number, d: number) => { look: number; k: number }
  walk?: boolean
  /** quand la peau est trop sombre pour des yeux sombres */
  night?: (t: number, d: number) => boolean
  /** ce qui reste du corps : a 0, il n'y a plus que ses yeux, son accessoire et son contour */
  fade?: (t: number, d: number) => number
}

const CAP: [number, number][] = [
  [413, 317],
  [620, 232],
  [847, 336]
]
const SPIKES: [number, number, number][] = [
  [395, 330, 90],
  [545, 245, 115],
  [745, 205, 150]
]
const NOTES = [
  ['#c22be0', '#ff8ae0'],
  ['#1f5eff', '#6fdcff'],
  ['#f08a00', '#ffe066'],
  ['#0ea47a', '#8df5c0']
] as const

export const SURPRISES: readonly Surprise[] = [
  ...NUMEROS,
  {
    // des yeux en coeur, cousus, et quelques petits coeurs
    id: 'hearts',
    who: 'openbot',
    on: 'body',
    d: 2,
    mood: 'coeur',
    over: ({ c }, t) => {
      for (let i = 0; i < 4; i++) {
        const u = (t - 0.12 - i * 0.16) / 1.3
        if (u > 0 && u < 1)
          at(
            c,
            [170, 1090, 320, 960][i]! + Math.sin(u * 5 + i) * 26,
            470 - out(u) * 380 - (i % 2) * 60,
            (0.75 + rnd(i) * 0.5) * out(u * 4),
            Math.sin(u * 4 + i) * 0.2,
            soft((1 - u) * 2.5),
            () => {
              heart(c)
              gum(c, -48, 46, '#e0207a', '#ff9ac4')
            }
          )
      }
    }
  },
  {
    // l'antenne trouve un signal
    id: 'signal',
    who: 'openbot',
    on: 'hat',
    d: 2,
    mood: 'surpris',
    over: ({ c }, t, d) => {
      halo(c, 771, 187, 230, '#ffe45c', env(t, d, 0.15, 0.6) * 0.75)
      c.lineCap = 'round'
      for (let i = 0; i < 6; i++) {
        const u = (t - Math.floor(i / 2) * 0.32) / 1.15
        if (u <= 0 || u >= 1) continue
        const r = 120 + out(u) * 230,
          m = i % 2 ? Math.PI : 0
        c.save()
        c.globalAlpha *= soft(u * 6) * soft((1 - u) * 1.8)
        c.strokeStyle = '#ffc91f'
        c.lineWidth = 30 - u * 14
        c.beginPath()
        c.arc(771, 187, r, m - 0.62, m + 0.62)
        c.stroke()
        c.restore()
      }
    }
  },
  {
    // de petits champignons poussent a cote, de sa couleur
    id: 'sprouts',
    who: 'mushroom',
    on: 'body',
    d: 2.8,
    mood: 'heureux',
    behind: ({ c, body, hat, back, box, hatBox, eye }, t, d) => {
      ;(
        [
          [40, 0.3, 0],
          [1195, 0.36, 0.14],
          [-120, 0.2, 0.3],
          [1375, 0.22, 0.42]
        ] as const
      ).forEach(([x, s, w], i) => {
        const g = out((t - w) / 0.45) * out((d - 0.1 * i - t) / 0.35)
        at(c, x, 1181, s * g, 0, g * 4, () => {
          c.translate(-620, -1181)
          c.imageSmoothingQuality = 'high'
          if (back) c.drawImage(back, ...hatBox)
          c.drawImage(body, ...box)
          if (hat) c.drawImage(hat, ...hatBox)
          c.fillStyle = eye
          for (const e of [510, 650]) {
            c.beginPath()
            c.roundRect(e, 800, 78, 170, 39)
            c.fill()
          }
        })
      })
    }
  },
  {
    // des spores dorees quittent les pois du chapeau
    id: 'spores',
    who: 'mushroom',
    on: 'hat',
    d: 2.6,
    mood: 'heureux',
    over: ({ c }, t) => {
      for (let i = 0; i < 27; i++) {
        const [x, y] = CAP[i % 3]!,
          u = (t - rnd(i) * 0.5) / (1.4 + rnd(i + 40) * 0.6)
        if (u <= 0 || u >= 1) continue
        const a = -TAU / 4 + ((i % 3) - 1) * 0.55 + (rnd(i + 80) - 0.5) * 1.3,
          k = out(u) * (190 + rnd(i + 120) * 260)
        const px = x + Math.cos(a) * k + Math.sin(u * 6 + i) * 22,
          py = y + Math.sin(a) * k + u * u * 60,
          r = (13 + rnd(i + 7) * 19) * soft(u * 8),
          o = soft((1 - u) * 2.2)
        halo(c, px, py, r * 2.6, '#ffd84a', o * 0.45)
        at(c, px, py, r / 50, 0, o, () => {
          c.beginPath()
          c.arc(0, 0, 50, 0, TAU)
          gum(c, -50, 50, '#ffb300', '#fff08a')
        })
      }
    }
  },
  {
    // un arc-en-ciel derriere lui
    id: 'rainbow',
    who: 'cloud',
    on: 'body',
    d: 2.9,
    mood: 'heureux',
    behind: ({ c }, t, d) => {
      const x = 626,
        y = 880,
        a = Math.PI + Math.PI * out((t - 0.05) / 0.8),
        r0 = 600,
        r1 = 800
      const g = c.createRadialGradient(x, y, r0, x, y, r1),
        cols = ['#9a5cff', '#2f8cff', '#19d3c5', '#7be03a', '#ffd93a', '#ff8a2b', '#ff3d6e']
      g.addColorStop(0, cols[0] + '00')
      cols.forEach((k, i) => g.addColorStop(0.1 + (i / 6) * 0.8, k))
      g.addColorStop(1, cols[6] + '00')
      c.globalAlpha = soft((d - t) / 0.6)
      c.fillStyle = g
      c.beginPath()
      c.arc(x, y, r1, Math.PI, a)
      c.arc(x, y, r0, a, Math.PI, true)
      c.fill()
      const f = c.createLinearGradient(0, 480, 0, 860)
      f.addColorStop(0, '#000')
      f.addColorStop(1, '#0000')
      c.globalAlpha = 1
      c.globalCompositeOperation = 'destination-in'
      c.fillStyle = f
      c.fillRect(-400, -400, 2100, 2000)
    }
  },
  {
    // le soleil sort
    id: 'sunshine',
    who: 'cloud',
    on: 'hat',
    d: 2.4,
    mood: 'heureux',
    behind: ({ c }, t, d) => {
      halo(c, 900, 398, 430, '#ffd23a', env(t, d, 0.3, 0.7) * 0.7)
      for (let i = 0; i < 12; i++) {
        const g = out((t - 0.03 * i) / 0.35) * soft((d - t) / 0.5)
        at(c, 900, 398, 1, (i / 12) * TAU + t * 0.35, g, () => {
          c.beginPath()
          c.roundRect(-15, -190 - (i % 2 ? 78 : 118) * g, 30, (i % 2 ? 78 : 118) * g, 15)
          gum(c, -310, -190, '#ffe45c', '#ff9d0a')
        })
      }
    }
  },
  {
    // trop de clics
    id: 'storm',
    who: 'cloud',
    on: 'rage',
    d: 2.6,
    mood: 'colere',
    tint: (t, d) => ({ look: 4, k: env(t, d, 0.3, 0.6) }),
    over: ({ c }, t) => {
      ;(
        [
          [40, 610, 0.25, 0.25],
          [1215, 650, 0.75, -0.2],
          [250, 330, 1.2, 0.5]
        ] as const
      ).forEach(([x, y, w, r]) => {
        const u = (t - w) / 0.9
        if (u <= 0 || u >= 1) return
        const o = soft(u * 9) * soft((1 - u) * 2)
        halo(c, x, y, 230, '#ffe45c', o * 0.5)
        at(c, x, y, 1.5, r, o, () => {
          c.beginPath()
          ;(
            [
              [14, -92],
              [-46, 14],
              [-6, 14],
              [-20, 92],
              [46, -22],
              [6, -22]
            ] as const
          ).forEach(([a, b], i) => (i ? c.lineTo(a, b) : c.moveTo(a, b)))
          c.closePath()
          c.lineJoin = 'round'
          c.lineWidth = 16
          c.strokeStyle = '#ffc91f'
          c.stroke()
          gum(c, -92, 92, '#ffb300', '#ffef7a')
        })
      })
    }
  },
  {
    // il lache son encre
    id: 'ink',
    who: 'octopus',
    on: 'body',
    d: 2.6,
    mood: 'surpris',
    tint: (t, d) => ({ look: 4, k: env(t, d, 0.25, 0.8) }),
    behind: ({ c }, t) => {
      for (let i = 0; i < 16; i++) {
        const u = (t - rnd(i) * 0.25) / (1.7 + rnd(i + 9) * 0.5)
        if (u <= 0 || u >= 1) continue
        const side = i % 2 ? 1 : -1,
          k = out(u)
        halo(
          c,
          627 + side * (230 + k * (90 + rnd(i + 20) * 260)),
          1060 - rnd(i + 30) * 330 * k - u * 70,
          90 + k * (80 + rnd(i + 50) * 90),
          i % 3 ? '#3d4272' : '#5b62a0',
          soft(u * 6) * soft((1 - u) * 1.7) * 0.75
        )
      }
    }
  },
  {
    // de la musique des deux cotes
    id: 'music',
    who: 'octopus',
    on: 'hat',
    d: 3,
    mood: 'heureux',
    over: ({ c }, t) => {
      for (let i = 0; i < 8; i++) {
        const u = (t - i * 0.2) / 1.5
        if (u <= 0 || u >= 1) continue
        const side = i % 2 ? 1 : -1,
          [deep, bright] = NOTES[i % 4]!
        at(
          c,
          617 + side * (490 + out(u) * 110 + Math.sin(u * 7 + i) * 28),
          520 - u * 560,
          (1 + rnd(i) * 0.35) * out(u * 5),
          Math.sin(u * 5 + i) * 0.22,
          soft((1 - u) * 2.4),
          () => {
            c.strokeStyle = deep
            c.lineWidth = 15
            c.lineCap = c.lineJoin = 'round'
            const two = i % 3 === 0
            c.beginPath()
            c.moveTo(20, 46)
            c.lineTo(20, -56)
            if (two) {
              c.lineTo(96, -72)
              c.lineTo(96, 30)
            } else c.quadraticCurveTo(28, -26, 58, -12)
            c.stroke()
            for (const h of two
              ? [
                  [0, 48],
                  [76, 32]
                ]
              : [[0, 48]]) {
              c.beginPath()
              c.ellipse(h[0]!, h[1]!, 31, 24, -0.35, 0, TAU)
              gum(c, h[1]! - 24, h[1]! + 24, deep, bright)
            }
          }
        )
      }
    }
  },
  {
    // il change de couleur comme un cameleon
    id: 'chameleon',
    walk: true,
    who: 'dino',
    on: 'body',
    d: 3,
    mood: 'surpris',
    tint: (t, d) => {
      const q = (t / d) * 5
      return { look: Math.floor(q), k: soft((q % 1) / 0.6) }
    }
  },
  {
    // ses pointes s'allument l'une apres l'autre
    id: 'spikes',
    who: 'dino',
    on: 'hat',
    d: 2.2,
    mood: 'heureux',
    behind: ({ c }, t) =>
      SPIKES.forEach(([x, y, r], i) => {
        const v = t - i * 0.22
        halo(c, x, y, r * 2, '#ff5fb0', soft(v / 0.15) * soft((1.1 - v) / 0.8) * 0.8)
      }),
    over: ({ c, body, box, hat, hatBox }, t) => {
      // la lumiere reste sur les pointes : garder ce qui les couvre, oter ce qui tomberait sur le corps
      SPIKES.forEach(([x, y, r], i) => {
        const v = t - i * 0.22
        halo(c, x, y, r * 1.7, '#ffd0ec', soft(v / 0.15) * soft((1.1 - v) / 0.8))
      })
      c.globalCompositeOperation = 'destination-in'
      if (hat) c.drawImage(hat, ...hatBox)
      c.globalCompositeOperation = 'destination-out'
      c.drawImage(body, ...box)
      c.globalCompositeOperation = 'source-over'
      SPIKES.forEach(([x, y, r], i) => {
        const v = t - i * 0.22
        for (let j = 0; j < 5; j++) {
          const u = (v - 0.08) / (0.9 + rnd(j + i * 9) * 0.4)
          if (u > 0 && u < 1) {
            const a = -TAU / 4 + (j - 2) * 0.5,
              k = r * (0.7 + out(u) * 1.1)
            twinkle(
              c,
              x + Math.cos(a) * k,
              y + Math.sin(a) * k,
              (0.5 + rnd(j * 3 + i) * 0.6) * soft(u * 6),
              soft((1 - u) * 2),
              j % 2 ? '#ffc61a' : '#ff5fb0'
            )
          }
        }
      })
    }
  },
  {
    // un mois entier passe
    id: 'phases',
    who: 'moon',
    on: 'body',
    d: 3,
    mood: 'surpris',
    night: (t, d) => t / d > 0.36 && t / d < 0.64,
    skin: ({ c, body, box }, t, d) => {
      const x = 578 + 1020 - soft(t / d) * 2040,
        g = c.createRadialGradient(x, 700, 430, x, 700, 520)
      g.addColorStop(0, '#120b2ee8')
      g.addColorStop(1, '#120b2e00')
      c.fillStyle = g
      c.fillRect(-400, -400, 2100, 2000)
      c.globalCompositeOperation = 'destination-in'
      c.drawImage(body, ...box)
    },
    over: ({ c }, t, d) => {
      ;(
        [
          [60, 330],
          [1130, 620],
          [190, 130],
          [1190, 900],
          [-20, 760],
          [1090, 210]
        ] as const
      ).forEach(([x, y], i) => {
        const v = t / d - 0.24 - i * 0.035
        twinkle(
          c,
          x,
          y,
          0.8 + rnd(i) * 0.7,
          soft(v * 9) * soft((0.42 - v) * 7) * (0.75 + 0.25 * Math.sin(t * 7 + i * 2)),
          '#ffc93a'
        )
      })
    }
  },
  {
    // extinction des feux
    id: 'sleep',
    who: 'moon',
    on: 'hat',
    d: 3.4,
    mood: 'somnolent',
    over: ({ c }, t) => {
      for (let i = 0; i < 4; i++) {
        const u = (t - 0.2 - i * 0.5) / 1.7
        if (u <= 0 || u >= 1) continue
        at(
          c,
          1010 + u * 170 + Math.sin(u * 6 + i) * 30,
          240 - u * 400,
          (0.75 + u * 0.9) * out(u * 5),
          0.12 + Math.sin(u * 5) * 0.12,
          soft((1 - u) * 2.4),
          () => {
            c.beginPath()
            c.moveTo(-34, -38)
            c.lineTo(34, -38)
            c.lineTo(-34, 38)
            c.lineTo(34, 38)
            c.lineCap = c.lineJoin = 'round'
            c.lineWidth = 22
            const g = c.createLinearGradient(0, -48, 0, 48)
            g.addColorStop(0, '#5a3fe0')
            g.addColorStop(1, '#c79bff')
            c.strokeStyle = g
            c.stroke()
          }
        )
      }
    }
  }
]

/** la surprise d'une partie d'un personnage : l'accessoire a la sienne ou celle du corps ; `rage` n'existe que pour certains */
export const surpriseDe = (who: GlowCharacterId, on: Surprise['on']): Surprise | undefined =>
  SURPRISES.find((s) => s.who === who && s.on === on) ?? (on === 'hat' ? surpriseDe(who, 'body') : undefined)

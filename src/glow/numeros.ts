import {
  TAU,
  at,
  carotte,
  chauve,
  clamp,
  env,
  etoile5,
  fanes,
  feuille,
  gemme,
  goutte,
  gum,
  halo,
  heart,
  out,
  patte,
  peint,
  petale,
  rayons,
  rnd,
  soft,
  trainee,
  trait,
  twinkle,
  type Trace
} from './pinceau.js'
import type { Scene, Surprise } from './surprises.js'

/*
 * Les numeros : la surprise de chaque personnage a un seul tour, faite de ce qu'il EST (une
 * citrouille s'allume, un fantome disparait). Memes regles que `surprises.ts` : des fonctions
 * pures du temps, un accessoire qui ne bouge pas. Rien ne clignote a plus de trois eclats par
 * seconde.
 */

type C = CanvasRenderingContext2D
type Tons = readonly [string, string]
const OR: Tons = ['#ff9d0a', '#ffee7a']
const ROSE: Tons = ['#e0207a', '#ff9ac4']
const CYAN: Tons = ['#0a97b8', '#7df5ff']
const BLEU: Tons = ['#1f5eff', '#6fdcff']
const MAUVE: Tons = ['#7a35e8', '#d98bff']

/** Ce qui tourne autour d'un personnage s'efface devant son visage, et reste entier a cote. */
const horsVisage = (x: number, y: number, [bx, by, bw, bh]: Scene['box']) =>
  Math.max(soft((Math.abs(x - bx - bw / 2) - bw * 0.4) / 90), soft((y - by - bh * 0.76) / 70))

const piece: Trace = (c) => {
  c.beginPath()
  c.arc(0, 0, 50, 0, TAU)
  gum(c, -50, 50, '#f08a00', '#ffe866')
  c.beginPath()
  c.arc(0, 0, 37, 0, TAU)
  c.strokeStyle = '#fff3b0'
  c.lineWidth = 6
  c.stroke()
}
const bijou = (c: C, [profond, clair]: Tons) => {
  peint(c, gemme, profond, clair)
  trait(c, [[-22, -36], [22, -36], [14, -8], [-14, -8]])
  c.fillStyle = '#ffffff88'
  c.fill()
  trait(c, [[-14, -8], [14, -8], [0, 40]])
  c.fillStyle = '#ffffff44'
  c.fill()
}

/** une langue de feu, ajoutee au trace en cours : une goutte dont l'axe ondule en montant */
const langue = (c: C, x: number, y: number, l: number, h: number, t: number, penche: number) => {
  const pas = 18,
    axe = (s: number) => x + penche * s + Math.sin(t - s * 4.2) * l * 0.75 * s ** 1.3,
    // ventrue au quart de sa hauteur, puis elle s'affine
    large = (s: number) => l * Math.sqrt(Math.min(1, (s + 0.02) * 4.5)) * (1 - s) ** 0.85
  for (let i = 0; i <= pas; i++) c.lineTo(axe(i / pas) - large(i / pas), y - (h * i) / pas)
  for (let i = pas; i >= 0; i--) c.lineTo(axe(i / pas) + large(i / pas), y - (h * i) / pas)
  c.closePath()
}

const bulle = (c: C, r: number, a: number) =>
  at(c, 0, 0, 1, 0, a, () => {
    const g = c.createRadialGradient(0, 0, r * 0.35, 0, 0, r)
    g.addColorStop(0, '#9af7ff10')
    g.addColorStop(0.72, '#7df0e044')
    g.addColorStop(0.9, '#c79bffaa')
    g.addColorStop(1, '#ff9ad5dd')
    c.beginPath()
    c.arc(0, 0, r, 0, TAU)
    c.fillStyle = g
    c.fill()
    const bord = c.createLinearGradient(-r, -r, r, r)
    bord.addColorStop(0, '#7df5ff')
    bord.addColorStop(0.5, '#a98bff')
    bord.addColorStop(1, '#ffd36a')
    c.strokeStyle = bord
    c.lineWidth = Math.max(5, r * 0.07)
    c.stroke()
    c.beginPath()
    c.ellipse(-r * 0.42, -r * 0.46, r * 0.24, r * 0.13, -0.75, 0, TAU)
    c.fillStyle = '#ffffffee'
    c.fill()
  })

/** Une fleur qui s'ouvre : `o` de 0 (bouton) a 1. */
const eclot = (c: C, o: number, [profond, clair]: Tons) => {
  for (let i = 0; i < 6; i++)
    at(c, 0, 0, 1, (i * TAU) / 6 + (1 - o) * 1.2, 1, () => {
      c.translate(0, -30 * o)
      c.scale(0.62, 0.35 + 0.35 * o)
      peint(c, petale, clair, profond)
    })
  c.beginPath()
  c.arc(0, 0, 17, 0, TAU)
  gum(c, -17, 17, '#ffb300', '#fff08a')
}

const papillon = (c: C, aile: number, [profond, clair]: Tons) => {
  for (const cote of [-1, 1])
    at(c, 0, 0, 1, 0, 1, () => {
      c.scale(cote * (0.25 + 0.75 * aile), 1)
      c.beginPath()
      c.ellipse(32, -20, 34, 24, -0.6, 0, TAU)
      c.ellipse(25, 20, 23, 18, 0.6, 0, TAU)
      gum(c, -50, 40, profond, clair)
    })
  c.beginPath()
  c.roundRect(-5, -26, 10, 56, 5)
  c.fillStyle = '#3a1a4a'
  c.fill()
}

/** le chemin d'une liane : quatre points de controle */
type Cubique = readonly [number, number, number, number, number, number, number, number]
const surCubique = ([ax, ay, bx, by, cx, cy, dx, dy]: Cubique, s: number) => {
  const r = 1 - s,
    a = r * r * r,
    b = 3 * r * r * s,
    e = 3 * r * s * s,
    f = s * s * s
  return [a * ax + b * bx + e * cx + f * dx, a * ay + b * by + e * cy + f * dy] as const
}
const LIANES: readonly Cubique[] = [
  [430, 1110, -260, 1290, 190, 640, -90, 250],
  [430, 1120, 40, 1240, -330, 1040, -190, 640]
]

/** un eclair brise d'un point a l'autre, trace jusqu'a la part `g` */
const arc = (c: C, x0: number, y0: number, x1: number, y1: number, graine: number, g: number, col: string) => {
  const n = 9,
    long = Math.hypot(x1 - x0, y1 - y0),
    nx = (y1 - y0) / long,
    ny = (x0 - x1) / long
  c.beginPath()
  for (let i = 0; i <= n * g; i++) {
    const e = i % n ? (rnd(graine + i * 3) - 0.5) * long * 0.3 : 0,
      x = x0 + ((x1 - x0) * i) / n + nx * e,
      y = y0 + ((y1 - y0) * i) / n + ny * e
    if (i) c.lineTo(x, y)
    else c.moveTo(x, y)
  }
  c.lineCap = c.lineJoin = 'round'
  for (const [l, k, a] of [[52, col, 0.22], [24, col, 0.9], [9, '#fffdf0', 1]] as const) {
    c.save()
    c.globalAlpha *= a
    c.strokeStyle = k
    c.lineWidth = l
    c.stroke()
    c.restore()
  }
}

/** le cercle magique, couche au sol ; `devant` : sa moitie proche */
const cercle = (c: C, t: number, g: number, devant: boolean) => {
  const y = 1150
  c.save()
  c.beginPath()
  c.rect(-400, devant ? y : -500, 2100, devant ? 500 : y + 500)
  c.clip()
  c.translate(627, y)
  c.scale(1, 0.2)
  c.lineJoin = 'round'
  for (const [r, l, col] of [[650, 40, '#b45cff'], [540, 20, '#ffd84a']] as const) {
    c.beginPath()
    c.arc(0, 0, r * g, 0, TAU)
    c.lineWidth = l
    c.strokeStyle = col
    c.stroke()
  }
  for (const k of [0, 1]) {
    trait(c, [0, 1, 2].map((i) => {
      const a = t * 0.9 + (i / 3 + k / 6) * TAU
      return [540 * g * Math.cos(a), 540 * g * Math.sin(a)] as const
    }))
    c.lineWidth = 22
    c.strokeStyle = '#e39bff'
    c.stroke()
  }
  c.restore()
}

const GRAINES = Array.from({ length: 20 }, (_, i) => i)

export const NUMEROS: readonly Surprise[] = [
  {
    // elle brille comme une supernova, et des etoiles filent
    id: 'supernova',
    who: 'star',
    on: 'body',
    d: 2.6,
    mood: 'heureux',
    behind: ({ c }, t, d) => {
      const e = env(t, d, 0.25, 0.7)
      halo(c, 625, 640, 900 * out(t / 0.5), '#ffb52b', e * 0.75)
      rayons(c, 625, 640, 14, 920 * out(t / 0.6), t * 0.3, '#ffd84a', e * 0.9)
      for (let i = 0; i < 9; i++) {
        const u = (t - 0.1 - i * 0.13) / 1
        if (u <= 0 || u >= 1) continue
        const a = -Math.PI * (0.04 + (((i * 4) % 9) / 8) * 0.92),
          r = 420 + out(u) * 440,
          q = 340 + out(u * 0.75) * 380,
          o = soft(u * 8) * soft((1 - u) * 2.5),
          [profond, clair] = i % 3 === 1 ? ROSE : OR,
          x = 625 + r * Math.cos(a),
          y = 640 + r * Math.sin(a)
        c.save()
        c.globalAlpha *= o
        trainee(c, 625 + q * 0.8 * Math.cos(a), 640 + q * 0.8 * Math.sin(a), x, y, 56, clair)
        c.restore()
        at(c, x, y, 1.3 + rnd(i) * 0.7, u * 3 + i, o, () => peint(c, etoile5, profond, clair))
      }
    }
  },
  {
    // une pluie d'or et de pierres s'entasse a ses pieds
    id: 'treasure',
    who: 'king',
    on: 'body',
    d: 3.4,
    mood: 'fier',
    behind: ({ c }, t, d) => {
      const e = env(t, d, 0.4, 0.6)
      halo(c, 620, 560, 860, '#ffb52b', e * 0.5)
      rayons(c, 620, 560, 12, 920, t * 0.16, '#ffd84a', e * 0.6)
      let i = 0
      for (let rang = 0; rang < 4; rang++)
        for (let j = 0; j < 4 - rang; j++)
          for (const cote of [0, 1]) {
            i++
            const v = t - 0.05 - rang * 0.32 - rnd(i) * 0.34
            if (v <= 0) continue
            const x = (cote ? 1226 : 24) + (j - (3 - rang) / 2) * 120,
              sol = 1160 - rang * 88,
              u = v / 0.55,
              w = (v - 0.55) / 0.3,
              y = u < 1 ? -400 + (sol + 400) * u * u : sol - (w < 1 ? 60 * 4 * w * (1 - w) : 0),
              tourne = (1 - clamp(v / 0.85)) * 9
            at(c, x, y, 1.45, (rnd(i + 5) - 0.5) * 0.7 + tourne * 0.3, soft(u * 3) * soft((d - t) / 0.45), () => {
              c.scale(i % 3 ? Math.max(0.12, Math.abs(Math.cos(tourne))) : 1, 1)
              if (i % 3) piece(c)
              else bijou(c, [ROSE, CYAN, MAUVE, BLEU][i % 4]!)
            })
          }
    },
    over: ({ c }, t, d) => {
      for (const [x, y, w] of [[-90, 1050, 0.95], [130, 930, 1.35], [1140, 1000, 1.15], [1330, 1080, 1.6], [1230, 860, 2]] as const) {
        const u = (t - w) / 0.8
        if (u > 0 && u < 1) twinkle(c, x, y, 1.7 * Math.sin(u * Math.PI), soft((d - t) / 0.4), '#fff3b0')
      }
    }
  },
  {
    // la flamme du gaz : il vire au bleu et le feu monte
    id: 'blaze',
    who: 'flame',
    on: 'body',
    d: 2.8,
    mood: 'excite',
    tint: (t, d) => ({ look: 1, k: env(t, d, 0.35, 0.6) }),
    behind: ({ c }, t, d) => {
      const e = env(t, d, 0.4, 0.7)
      halo(c, 627, 700, 850, '#1f7bff', e * 0.6)
      // trois nappes, chacune d'un seul trace : un brasier rond, et des langues qui en sortent
      for (const [n, k, bas, haut] of [[7, 1, '#1636f0', '#2f7dff'], [6, 0.8, '#1f6bff', '#45b4ff'], [5, 0.6, '#4fb8ff', '#d6fbff']] as const) {
        const sol = 1190,
          h = 1330 * k * e,
          g = c.createLinearGradient(0, sol, 0, sol - 1330 * k)
        g.addColorStop(0, bas + '00')
        g.addColorStop(0.12, bas)
        g.addColorStop(0.6, haut)
        g.addColorStop(1, haut + '88')
        c.beginPath()
        c.ellipse(627, sol - h * 0.27, 670 * (0.4 + 0.6 * k), h * 0.27, 0, 0, TAU)
        for (let i = 0; i < n; i++) {
          const q = ((i + 0.5) / n) * 2 - 1,
            vif = 0.88 + 0.12 * Math.sin(t * 7 + i * 2.3),
            x = 627 + q * 560 * (0.4 + 0.6 * k),
            y = sol - h * 0.12
          c.moveTo(x, y)
          langue(c, x, y, 165 * (0.5 + 0.5 * k), h * (0.88 - 0.42 * q * q - (i % 2) * 0.14) * vif, t * 8 + i * 1.9, q * 60)
        }
        c.save()
        c.globalAlpha *= Math.min(1, e * 1.4)
        c.fillStyle = g
        c.fill()
        c.restore()
      }
    },
    over: ({ c }, t) => {
      for (let i = 0; i < 16; i++) {
        const u = (t - 0.25 - rnd(i) * 1.1) / (0.9 + rnd(i + 4) * 0.4)
        if (u <= 0 || u >= 1) continue
        const x = 627 + (i % 2 ? 1 : -1) * (440 + rnd(i + 9) * 260) + Math.sin(u * 7 + i) * 34,
          y = 1000 - u * (900 + rnd(i + 2) * 350),
          r = (15 + rnd(i + 7) * 17) * (1 - u * 0.5),
          o = soft(u * 7) * soft((1 - u) * 2)
        halo(c, x, y, r * 3, '#2f9bff', o * 0.7)
        at(c, x, y, r / 50, 0, o, () => {
          c.beginPath()
          c.arc(0, 0, 50, 0, TAU)
          gum(c, -50, 50, '#4fc4ff', '#e6fdff')
        })
      }
    }
  },
  {
    // il tombe dans sa flaque : une couronne d'eau et des ronds
    id: 'splash',
    who: 'drop',
    on: 'body',
    d: 2.5,
    mood: 'surpris',
    behind: ({ c }, t) => {
      for (let i = 0; i < 4; i++) {
        const u = (t - i * 0.26) / 1.4
        if (u <= 0 || u >= 1) continue
        c.save()
        c.globalAlpha *= soft(u * 8) * (1 - u) ** 1.3
        c.beginPath()
        c.ellipse(627, 1140, 420 + out(u) * 440, 70 + out(u) * 70, 0, 0, TAU)
        c.strokeStyle = '#35b9ff'
        c.lineWidth = 34 - u * 20
        c.stroke()
        c.restore()
      }
      const v = t / 1.05
      if (v < 1) {
        // la couronne : une nappe a neuf lobes ronds, qui monte puis retombe
        const h = 600 * Math.sin(Math.PI * Math.sqrt(v)),
          l = 440 + out(v) * 250,
          crete = (i: number) => {
            const q = i / 9 - 1
            return [627 + q * l * (1 + 0.12 * (i % 2)), 1150 - h * (i % 2 ? 1 : 0.34) * (0.62 + 0.38 * Math.abs(q))] as const
          }
        c.save()
        c.globalAlpha *= soft((1 - v) * 3)
        c.beginPath()
        c.moveTo(627 - l * 0.8, 1150)
        for (let i = 0; i < 18; i++) {
          const [x, y] = crete(i),
            [xs, ys] = crete(i + 1)
          c.quadraticCurveTo(x, y, (x + xs) / 2, (y + ys) / 2)
        }
        c.quadraticCurveTo(...crete(18), 627 + l * 0.8, 1150)
        // le bas suit la flaque
        c.quadraticCurveTo(627, 1250, 627 - l * 0.8, 1150)
        c.closePath()
        gum(c, 1150 - h, 1150, '#8ff0ffcc', '#0a7dfdcc')
        c.restore()
      }
      for (let i = 0; i < 26; i++) {
        const cote = i % 2 ? 1 : -1,
          v0 = 1500 + rnd(i) * 1050,
          duree = (2 * v0) / 3600,
          s = t - (i % 3) * 0.17
        if (s <= 0 || s >= duree) continue
        const vx = cote * (60 + rnd(i + 20) * 240),
          x = 627 + cote * (330 + rnd(i + 40) * 130) + vx * s,
          y = 1130 - v0 * s + 1800 * s * s
        at(c, x, y, 0.8 + rnd(i + 60) * 1, Math.atan2(-vx, 3600 * s - v0), soft((duree - s) * 9), () => {
          peint(c, goutte, '#0a6bff', '#7df0ff')
          c.beginPath()
          c.ellipse(-12, 16, 6, 12, 0.3, 0, TAU)
          c.fillStyle = '#ffffffcc'
          c.fill()
        })
      }
    }
  },
  {
    // il devient presque transparent (le regard creme se perdrait sur une page claire), puis revient en fete
    id: 'vanish',
    who: 'ghost',
    on: 'body',
    d: 3.3,
    mood: 'fier',
    fade: (t) => 1 - soft(t / 0.5) * soft((1.75 - t) / 0.22) * 0.76,
    behind: ({ c }, t) => {
      for (let i = 0; i < 44; i++) {
        const s = t - 1.55 - rnd(i) * 0.12
        if (s <= 0) continue
        const a = -Math.PI * (0.06 + rnd(i + 11) * 0.88),
          k = 1 - Math.exp(-s * 4.2),
          r = 420 + rnd(i + 22) * 560,
          x = 625 + Math.cos(a) * r * k + Math.sin(s * 4 + i) * 22,
          y = 520 + Math.sin(a) * r * k + s * s * 190,
          [profond, clair] = [ROSE, OR, BLEU, MAUVE, CYAN][i % 5]!
        at(c, x, y, 0.95 + rnd(i + 33) * 0.6, i + s * (rnd(i + 44) - 0.5) * 7, soft((1.7 - s) * 2.4), () => {
          c.scale(1, 0.25 + 0.75 * Math.abs(Math.cos(s * 6 + i)))
          c.beginPath()
          if (i % 4) c.roundRect(-18, -36, 36, 72, 12)
          else c.arc(0, 0, 25, 0, TAU)
          gum(c, -40, 40, profond, clair)
        })
      }
    }
  },
  {
    // des pas brillants font le tour du chat
    id: 'prowl',
    who: 'cat',
    on: 'body',
    d: 3,
    mood: 'curieux',
    behind: ({ c }, t, d) => {
      for (let i = 0; i < 10; i++) {
        const v = t - i * 0.15
        if (v <= 0) continue
        const a = Math.PI * (1.06 - (i / 9) * 1.12),
          ecart = i % 2 ? 50 : -50,
          x = 627 + (735 + ecart) * Math.cos(a),
          y = 780 - (890 + ecart) * Math.sin(a),
          o = soft(v * 9) * soft((1.35 - v) * 2.2) * soft((d - t) * 4),
          [profond, clair] = i % 2 ? ROSE : OR
        halo(c, x, y, 150, profond, o * 0.55)
        at(c, x, y, 1.9 + 0.5 * Math.exp(-v * 9), Math.PI / 2 - a + 0.45, o, () => peint(c, patte, profond, clair))
      }
    }
  },
  {
    // des carottes sortent de terre et sautent
    id: 'carrots',
    who: 'bunny',
    on: 'body',
    d: 2.9,
    mood: 'heureux',
    behind: ({ c }, t, d) => {
      ;(
        [
          [70, 0, 3.3, -0.12],
          [1150, 0.14, 3.6, 0.1],
          [-140, 0.3, 2.5, -0.2],
          [1375, 0.42, 2.6, 0.2]
        ] as const
      ).forEach(([x, w, s, r], i) => {
        const v = t - w,
          g = out(v / 0.3) * soft((d - 0.05 * i - t) / 0.3)
        if (v <= 0) return
        const u = clamp((v - 0.25) / 0.85),
          haut = 4 * u * (1 - u),
          sorti = soft((v - 0.1) / 0.3)
        c.save()
        c.beginPath()
        c.rect(-400, -500, 2100, 500 + 1165)
        c.clip()
        // le bout reste en terre : la carotte se plante la ou elle est sortie
        at(c, x, 1165 + 60 * s - sorti * 82 * s * g - haut * (560 + 60 * (i % 2)), s, r + u * TAU * (i % 2 ? 1 : -1), clamp(g * 2), () => {
          peint(c, carotte, '#ff5a0a', '#ffb347')
          c.lineCap = 'round'
          c.lineWidth = 4
          c.strokeStyle = '#d9480099'
          for (const [a, b, y] of [[-19, -6, -6], [6, 17, 6], [-13, -3, 20]] as const) {
            c.beginPath()
            c.moveTo(a, y)
            c.lineTo(b, y + 1)
            c.stroke()
          }
          fanes(c)
        })
        c.restore()
        at(c, x, 1168, s * 0.9 * g, 0, 1, () => {
          c.beginPath()
          c.ellipse(0, 0, 44, 17, 0, Math.PI, 0)
          c.ellipse(0, 0, 44, 6, 0, 0, Math.PI)
          gum(c, -17, 6, '#2f9e3a', '#8be04e')
        })
      })
    }
  },
  {
    // de grosses bulles irisees, qui eclatent en haut
    id: 'bubbles',
    who: 'frog',
    on: 'body',
    d: 3.2,
    mood: 'heureux',
    over: ({ c, box: [bx, , bw] }, t) => {
      for (let i = 0; i < 12; i++) {
        const u = (t - i * 0.13) / (1.35 + rnd(i) * 0.3)
        if (u <= 0 || u >= 1) continue
        const r = 58 + rnd(i + 3) * 78,
          x = bx + bw / 2 + (i % 2 ? 1 : -1) * (bw * (0.5 + rnd(i + 8) * 0.13)) + Math.sin(u * 6 + i) * 30,
          y = 1080 - u * (980 + rnd(i + 5) * 330),
          fin = (u - 0.9) / 0.1
        c.save()
        c.translate(x, y)
        if (fin < 0) {
          const k = Math.sin(t * 6 + i) * 0.045
          c.scale(out(u * 5) * (1 + k), out(u * 5) * (1 - k))
          bulle(c, r, 1)
        } else
          for (let j = 0; j < 8; j++) {
            const a = (j / 8) * TAU + i
            c.globalAlpha = 1 - fin
            c.beginPath()
            c.arc(Math.cos(a) * r * (1 + fin * 0.6), Math.sin(a) * r * (1 + fin * 0.6), 11, 0, TAU)
            c.fillStyle = j % 2 ? '#7df5ff' : '#ff9ad5'
            c.fill()
          }
        c.restore()
      }
    }
  },
  {
    // trois lunes en orbite, devant puis derriere
    id: 'orbit',
    who: 'planet',
    on: 'body',
    d: 3.6,
    mood: 'surpris',
    behind: (s, t, d) => lunes(s, t, d, false),
    over: (s, t, d) => lunes(s, t, d, true)
  },
  {
    // la jungle pousse des deux cotes
    id: 'jungle',
    who: 'sprout',
    on: 'body',
    d: 3.3,
    mood: 'heureux',
    behind: ({ c }, t, d) => {
      c.lineCap = 'round'
      LIANES.forEach((liane, n) => {
        for (const cote of [0, 1]) {
          const g = out((t - 0.1 * cote - n * 0.18) / 1.1) * soft((d - t) / 0.6)
          if (g <= 0) continue
          c.save()
          if (cote) {
            c.translate(1234, 0)
            c.scale(-1, 1)
          }
          const pas = 44
          for (let i = 0; i < pas * g; i++) {
            const [x0, y0] = surCubique(liane, i / pas),
              [x1, y1] = surCubique(liane, Math.min(g, (i + 1) / pas))
            c.beginPath()
            c.moveTo(x0, y0)
            c.lineTo(x1, y1)
            c.lineWidth = 40 - (i / pas) * 22
            c.strokeStyle = `hsl(${138 - (i / pas) * 40} 72% ${30 + (i / pas) * 18}%)`
            c.stroke()
          }
          for (let i = 0; i < 7; i++) {
            const s = 0.2 + i * 0.115,
              [x, y] = surCubique(liane, s),
              [xa, ya] = surCubique(liane, s + 0.02),
              k = out((g - s) * 6),
              sens = i % 2 ? 1 : -1,
              a = Math.atan2(ya - y, xa - x) + sens * 1.05
            at(c, x + Math.cos(a) * 70 * k, y + Math.sin(a) * 70 * k, (1.9 - s * 0.5) * k, a + Math.PI / 2 + Math.sin(t * 3 + i) * 0.07, k, () =>
              peint(c, feuille, '#17963c', '#a8f26a')
            )
          }
          const [x, y] = surCubique(liane, g),
            o = out((g - 0.86) / 0.14)
          at(c, x, y, (n ? 1.9 : 2.3) * o, t * 0.4, o, () => eclot(c, o, n ? OR : ROSE))
          c.restore()
        }
      })
    }
  },
  {
    // un battement de coeur : deux echos de sa silhouette, deux fois
    id: 'heartbeat',
    who: 'heart',
    on: 'body',
    d: 2.8,
    mood: 'coeur',
    behind: ({ c, body, box }, t) => {
      for (const w of [0, 0.24, 1.05, 1.29]) {
        const u = (t - w) / 1.1
        if (u <= 0 || u >= 1) continue
        const k = 1 + out(u) * 0.46
        c.save()
        c.globalAlpha *= 0.62 * (1 - u) ** 1.4
        c.translate(622, 650)
        c.scale(k, k)
        c.translate(-622, -650)
        c.drawImage(body, ...box)
        c.restore()
      }
    },
    over: ({ c }, t) => {
      for (let i = 0; i < 12; i++) {
        const u = (t - 0.1 - i * 0.12) / 1.35
        if (u <= 0 || u >= 1) continue
        const cote = i % 2 ? 1 : -1,
          [profond, clair] = i % 3 ? ROSE : (['#d4123a', '#ff8a8a'] as const)
        at(
          c,
          622 + cote * (500 + (i % 4 > 1 ? 150 : 0)) + Math.sin(u * 5 + i) * 28,
          900 - u * (1000 + rnd(i) * 180),
          (1.1 + rnd(i + 2) * 0.9) * out(u * 5),
          Math.sin(u * 4 + i) * 0.22,
          soft((1 - u) * 2.6),
          () => {
            peint(c, heart, profond, clair)
            c.beginPath()
            c.ellipse(-24, -24, 7, 11, 0.7, 0, TAU)
            c.fillStyle = '#ffffffaa'
            c.fill()
          }
        )
      }
    }
  },
  {
    // un rai de lumiere entre, un spectre sort
    id: 'prism',
    who: 'crystal',
    on: 'body',
    d: 3.1,
    mood: 'surpris',
    behind: ({ c }, t, d) => {
      const o = soft((d - t) / 0.7),
        g = out((t - 0.25) / 0.7),
        cols = ['#ff3d6e', '#ff8a2b', '#ffd93a', '#5fe06a', '#19d3d5', '#2f8cff', '#9a5cff']
      if (g > 0) {
        c.save()
        c.globalAlpha *= o
        cols.forEach((col, i) => {
          const a = -0.42 + i * 0.12 + Math.sin(t * 1.4) * 0.03,
            f = c.createRadialGradient(560, 640, 200, 560, 640, 960)
          f.addColorStop(0, col)
          f.addColorStop(0.55, col)
          f.addColorStop(1, col + '00')
          c.beginPath()
          c.moveTo(560, 640)
          c.arc(560, 640, 970 * g, a, a + 0.123)
          c.fillStyle = f
          c.fill()
        })
        c.restore()
      }
      const e = out(t / 0.28) * o
      c.save()
      c.globalAlpha *= e
      for (const [l, col] of [[130, '#8fb4ff55'], [52, '#dbe6ff']] as const) {
        const f = c.createLinearGradient(-290, 0, 260, 0)
        f.addColorStop(0, col.slice(0, 7) + '00')
        f.addColorStop(0.5, col)
        c.beginPath()
        c.moveTo(-290, 330)
        c.lineTo(-290 + 910 * out(t / 0.28), 330 + 310 * out(t / 0.28))
        c.lineWidth = l
        c.strokeStyle = f
        c.stroke()
      }
      c.restore()
    },
    skin: ({ c, body, box }, t) => {
      // un reflet traverse ses facettes
      for (const w of [0.2, 1.15]) {
        const x = -500 + ((t - w) / 0.9) * 1900
        c.save()
        c.transform(1, 0, -0.45, 1, 280, 0)
        for (const [q, l] of [[0, 170], [230, 60]] as const) {
          const g = c.createLinearGradient(x + q, 0, x + q + l, 0)
          g.addColorStop(0, '#ffffff00')
          g.addColorStop(0.5, '#ffffffb0')
          g.addColorStop(1, '#ffffff00')
          c.fillStyle = g
          c.fillRect(x + q, 0, l, 1300)
        }
        c.restore()
      }
      c.globalCompositeOperation = 'destination-in'
      c.drawImage(body, ...box)
    },
    over: ({ c }, t) => {
      for (const [x, y, w] of [[330, 250, 0.35], [890, 180, 0.6], [240, 860, 1.3], [980, 820, 1.6], [620, 90, 1.9]] as const) {
        const u = (t - w) / 0.8
        if (u > 0 && u < 1) twinkle(c, x, y, 2 * Math.sin(u * Math.PI), 1, '#f2f7ff')
      }
    }
  },
  {
    // ses petales tournent autour d'elle
    id: 'whirl',
    who: 'flower',
    on: 'body',
    d: 3.2,
    mood: 'heureux',
    behind: (s, t, d) => petales(s, t, d, false),
    over: (s, t, d) => petales(s, t, d, true)
  },
  {
    // trois decharges, espacees
    id: 'tesla',
    who: 'bolt',
    on: 'body',
    d: 2.6,
    mood: 'surpris',
    behind: ({ c }, t, d) => {
      halo(c, 600, 660, 900, '#3f6bff', env(t, d, 0.2, 0.7) * 0.6)
      for (const w of [0.05, 0.75, 1.45]) {
        const v = t - w
        if (v <= 0 || v > 0.75) continue
        c.save()
        c.globalAlpha *= soft((0.75 - v) / 0.55)
        for (let i = 0; i < 6; i++) {
          const n = i + w * 20,
            a = (i / 6) * TAU + rnd(n) * 0.7 + 0.3,
            r = 740 + rnd(n + 4) * 130,
            x = 610 + r * Math.cos(a),
            y = 620 + r * 0.8 * Math.sin(a),
            g = clamp(v / 0.1),
            col = i % 2 ? '#35c8ff' : '#ffc91f'
          if (y > 1240) continue
          arc(c, 610 + 330 * Math.cos(a), 640 + 330 * Math.sin(a), x, y, n * 7, g, col)
          if (g === 1) {
            const m = a + (i % 2 ? 0.35 : -0.35)
            arc(c, 610 + 560 * Math.cos(a), 640 + 480 * Math.sin(a), 610 + 780 * Math.cos(m), 620 + 640 * Math.sin(m), n * 11, 1, col)
          }
        }
        c.restore()
      }
    },
    over: ({ c }, t) => {
      for (let i = 0; i < 18; i++) {
        const v = t - 0.12 - (i % 3) * 0.7,
          u = v / 0.85
        if (u <= 0 || u >= 1) continue
        const a = rnd(i) * TAU,
          x = 610 + Math.cos(a) * (470 + out(u) * 230),
          y = 620 + Math.sin(a) * (380 + out(u) * 160) + u * u * 230
        twinkle(c, x, y, (0.7 + rnd(i + 5) * 0.8) * (1 - u * 0.5), soft((1 - u) * 2), i % 2 ? '#ffe45c' : '#8ff3ff')
      }
    }
  },
  {
    // un cercle magique s'ouvre sous ses pieds, et le sort le change de couleur
    id: 'spell',
    who: 'wizard',
    on: 'body',
    d: 3.4,
    mood: 'surpris',
    tint: (t, d) => ({ look: 4, k: env(t - 0.5, d - 0.5, 0.5, 0.7) }),
    behind: (s, t, d) => {
      const { c } = s,
        e = env(t, d, 0.5, 0.7)
      halo(c, 627, 800, 750, '#9a45ff', e * 0.7)
      c.save()
      c.globalAlpha *= e
      cercle(c, t, out(t / 0.6), false)
      c.restore()
      etincelles(s, t, false)
    },
    over: (s, t, d) => {
      const { c } = s
      c.save()
      c.globalAlpha *= env(t, d, 0.5, 0.7)
      cercle(c, t, out(t / 0.6), true)
      c.restore()
      etincelles(s, t, true)
    }
  },
  {
    // il fleurit de partout, et deux papillons passent
    id: 'blooms',
    who: 'cactus',
    on: 'body',
    d: 3.4,
    mood: 'heureux',
    over: ({ c }, t, d) => {
      ;(
        [
          [345, 370, 1.5],
          [1010, 375, 1.9],
          [230, 620, 1.7],
          [885, 330, 1.2],
          [1070, 540, 1.3],
          [175, 760, 1.2],
          [330, 1040, 2.1],
          [915, 990, 1.7],
          [800, 1130, 1.3],
          [500, 1150, 1.4]
        ] as const
      ).forEach(([x, y, s], i) => {
        const o = out((t - 0.05 - i * 0.09) / 0.55) * out((d - i * 0.03 - t) / 0.35)
        at(c, x, y, s * o, i + (1 - o) * 0.8, clamp(o * 3), () => eclot(c, o, i % 3 === 1 ? OR : i % 3 ? MAUVE : ROSE))
      })
      for (const [i, w] of [0.35, 0.7].entries()) {
        const u = (t - w) / 2.3
        if (u <= 0 || u >= 1) continue
        const sens = i ? -1 : 1,
          x = 627 + sens * (-840 + u * 1680),
          y = 130 - Math.sin(u * Math.PI) * 330 + Math.sin(u * 17 + i) * 46 + i * 130
        at(c, x, y, 2, sens * 0.35 + Math.sin(u * 9) * 0.15, soft(u * 8) * soft((1 - u) * 8), () =>
          papillon(c, Math.abs(Math.sin(t * 9 + i)), i ? BLEU : ROSE)
        )
      }
    }
  },
  {
    // le lasso tourne au-dessus du chapeau
    id: 'lasso',
    who: 'cowboy',
    on: 'body',
    d: 3.2,
    mood: 'excite',
    behind: ({ c }, t, d) => {
      const g = out(t / 0.7) * soft((d - t) / 0.45),
        a = t * 7,
        rx = 640 * g,
        ry = (150 + 24 * Math.sin(t * 3)) * g,
        y = -150 + (1 - g) * 300
      if (g <= 0.01) return
      c.save()
      c.translate(620, y)
      c.rotate(Math.sin(t * 4.2) * 0.1)
      const corde = (trace: () => void) => {
        c.lineCap = 'round'
        for (const [l, col, pointille] of [[46, '#8a4a1a', 0], [30, '#f0b868', 0], [30, '#b8712c', 1]] as const) {
          c.beginPath()
          trace()
          c.lineCap = pointille ? 'butt' : 'round'
          c.setLineDash(pointille ? [12, 30] : [])
          c.lineDashOffset = -t * 900
          c.lineWidth = l
          c.strokeStyle = col
          c.stroke()
        }
        c.setLineDash([])
      }
      const nx = rx * Math.cos(a),
        ny = ry * Math.sin(a)
      corde(() => {
        c.moveTo(250, 780)
        c.bezierCurveTo(1060 * g, 800, nx * 0.4 + 500 * g, 260, nx, ny)
      })
      corde(() => c.ellipse(0, 0, rx, ry, 0, 0, TAU))
      at(c, nx, ny, g, 0, 1, () => {
        c.beginPath()
        c.arc(0, 0, 36, 0, TAU)
        gum(c, -36, 36, '#b8712c', '#ffd08a')
      })
      c.restore()
      for (let i = 0; i < 10; i++) {
        const u = (t - 0.55 - i * 0.17) / 0.85
        if (u <= 0 || u >= 1) continue
        const b = (0.55 + i * 0.17) * 7,
          x = 620 + (600 + out(u) * 190) * Math.cos(b),
          yy = -120 + (170 + out(u) * 90) * Math.sin(b) + u * u * 420,
          [profond, clair] = i % 2 ? CYAN : OR
        at(c, x, yy, 1.35, u * 4 + i, soft((1 - u) * 2.4), () => peint(c, etoile5, profond, clair))
      }
    }
  },
  {
    // la nuit d'Halloween : la citrouille s'allume, les chauves-souris sortent
    id: 'lantern',
    who: 'pumpkin',
    on: 'body',
    d: 3.6,
    mood: 'fier',
    tint: (t, d) => ({ look: 2, k: env(t, d, 0.45, 0.5) }),
    night: (t, d) => t > 0.3 && t < d - 0.3,
    behind: ({ c }, t, d) => {
      halo(c, 622, 680, 860, '#ff7a1a', env(t, d, 0.5, 0.6) * 0.65)
      for (let i = 0; i < 11; i++) {
        const u = (t - 0.35 - i * 0.14) / 1.6
        if (u <= 0 || u >= 1) continue
        const a = -Math.PI * (0.06 + (((i * 5) % 11) / 10) * 0.88) + Math.sin(u * 5 + i) * 0.1,
          r = 300 + out(u) * 500,
          s = 2 + u * 1.4
        at(c, 622 + r * Math.cos(a), 640 + r * Math.sin(a), s, Math.cos(a) * 0.35, soft(u * 6) * soft((1 - u) * 2.6), () => {
          c.scale(1, 0.95 + 0.3 * Math.sin(t * 13 + i * 2))
          peint(c, chauve, '#5a2bd0', '#c79bff')
        })
      }
    },
    skin: ({ c, body, box }, t, d) => {
      const e = env(t, d, 0.5, 0.45) * (0.9 + 0.1 * Math.sin(t * 6))
      halo(c, 560, 800, 560, '#ff7a1a', e * 0.8)
      c.save()
      c.globalAlpha *= e
      c.translate(0, -70)
      // le sourire taille : une dent en haut, deux en bas
      trait(c, [
        [270, 880], [400, 930], [470, 938], [482, 985], [545, 988], [556, 944], [660, 938], [850, 872],
        [800, 985], [712, 1040], [700, 1000], [640, 1008], [636, 1062], [500, 1066], [492, 1020], [428, 1012], [416, 1044], [325, 985]
      ])
      c.lineJoin = 'round'
      c.lineWidth = 22
      const g = c.createLinearGradient(0, 870, 0, 1070)
      g.addColorStop(0, '#ffb52b')
      g.addColorStop(1, '#fff3a0')
      c.fillStyle = c.strokeStyle = g
      c.stroke()
      c.fill()
      c.restore()
      c.globalCompositeOperation = 'destination-in'
      c.drawImage(body, ...box)
    }
  }
]

/** les lunes de `orbit` : la moitie proche devant, l'autre derriere, chacune avec sa trainee */
function lunes({ c, box }: Scene, t: number, d: number, devant: boolean) {
  const e = env(t, d, 0.5, 0.6)
  ;(
    [
      [790, 250, -0.2, 0, 62, OR],
      [720, 330, 0.32, 2.3, 48, CYAN],
      [800, 160, -0.55, 4.2, 40, ROSE]
    ] as const
  ).forEach(([rx, ry, penche, phase, r, [profond, clair]]) => {
    const pos = (a: number) => {
      const x = rx * Math.cos(a) * (0.7 + 0.3 * e),
        y = ry * Math.sin(a)
      return [622 + x * Math.cos(penche) - y * Math.sin(penche), 650 + x * Math.sin(penche) + y * Math.cos(penche)] as const
    }
    const a = phase + t * 3.1
    for (let i = 36; i >= 0; i--) {
      const b = a - i * 0.034
      if (Math.sin(b) > 0 !== devant) continue
      const [x, y] = pos(b),
        o = e * (devant ? horsVisage(x, y, box) : 1)
      if (i) {
        // un ruban de segments bout a bout : des disques superposes faisaient des perles
        c.save()
        c.globalAlpha *= o * 0.65 * (1 - i / 37) ** 1.3
        c.beginPath()
        c.moveTo(x, y)
        c.lineTo(...pos(b + 0.036))
        c.lineWidth = r * 1.5 * (1 - i / 37)
        c.strokeStyle = clair
        c.stroke()
        c.restore()
      }
      else {
        halo(c, x, y, r * 2.4, profond, o * 0.6)
        at(c, x, y, (r / 50) * (1 + 0.22 * Math.sin(b)), 0, o, () => {
          c.beginPath()
          c.arc(0, 0, 50, 0, TAU)
          gum(c, -50, 50, profond, clair)
        })
      }
    }
  })
}

/** les petales de `whirl` : une spirale qui monte et s'elargit */
function petales({ c, box }: Scene, t: number, d: number, devant: boolean) {
  for (const i of [...GRAINES, 20, 21, 22, 23, 24, 25, 26, 27]) {
    const u = (t - i * 0.035) / (d - 1)
    if (u <= 0 || u >= 1) continue
    const a = i * 2.4 + u * 9,
      z = Math.sin(a)
    if (z > 0 !== devant) continue
    const r = 560 + (i % 4) * 60 + u * 60,
      x = 624 + r * Math.cos(a),
      y = 1060 - rnd(i) * 460 - soft(u) * (420 + rnd(i + 3) * 460) + z * 130,
      [profond, clair] = [ROSE, OR, ['#ff4a3a', '#ffb08a'] as const][i % 3]!
    at(
      c,
      x,
      y,
      (1.35 + rnd(i + 5) * 0.6) * (1 + z * 0.25) * out(u * 6),
      a * 1.3 + i,
      soft((1 - u) * 4) * (devant ? horsVisage(x, y, box) : 0.9),
      () => {
        c.scale(1, 0.55 + 0.45 * Math.abs(Math.sin(a * 1.7 + i)))
        peint(c, petale, profond, clair)
      }
    )
  }
}

/** les etoiles de `spell` montent en spirale au-dessus du cercle */
function etincelles({ c, box }: Scene, t: number, devant: boolean) {
  for (const i of GRAINES) {
    const u = (t - 0.3 - i * 0.07) / 1.6
    if (u <= 0 || u >= 1) continue
    const a = i * 2.4 + u * 6,
      z = Math.sin(a)
    if (z > 0 !== devant) continue
    const x = 627 + (640 - u * 90) * Math.cos(a),
      y = 1130 - u * (1150 + rnd(i) * 250) + z * 90,
      o = soft(u * 7) * soft((1 - u) * 2.6) * (devant ? horsVisage(x, y, box) : 1),
      [profond, clair] = i % 2 ? OR : MAUVE
    halo(c, x, y, 130, profond, o * 0.55)
    at(c, x, y, 1.1 + rnd(i + 3) * 0.7, a, o, () => peint(c, etoile5, profond, clair))
  }
}

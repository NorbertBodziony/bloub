import { For, Show, createEffect, createMemo, untrack, type Accessor } from 'solid-js'
import type { BotLayerContext } from '../components/BloubBot.js'
import { RAYON } from '../bot/repere.js'
import { memeContenu } from '../egal.js'
import { BOULE } from '../plush/dots.js'
import { dotsHtml } from '../plush/dots-host.js'
import {
  THINK_X,
  THINK_Y,
  Z_TRAIT,
  faceGrowth,
  matrixOf,
  sleepZs,
  thinkingDots,
  unsquash,
  zPath,
  type DotsTrack
} from '../plush/motion.js'
import { REPOS_APRES, rendu, type Rendu } from '../plush/transition.js'
import { held } from '../solid-compat.js'
import type { GlowTransition } from './GlowBot.js'
import { CREME, melangeHex } from './couleur.js'
import {
  appuiA,
  avance,
  balanceA,
  paupiereA,
  poidsDesRobes,
  regardA,
  remontee,
  type Acte,
  type GlowPassage,
  type RegardPiste
} from './scene.js'
import { type Surprise } from './surprises.js'

const r1 = (v: number) => Math.round(v * 10) / 10
const r4 = (v: number) => Math.round(v * 1e4) / 1e4
/** la zone des surprises, dans le cadre de la peinture : elles debordent du personnage */
const ZONE = { x: -340, y: -470, l: 1934, h: 2030 }
const COUCHES = ['behind', 'skin', 'over'] as const
type Couche = (typeof COUCHES)[number]
/** un personnage sans accessoire */
const SANS = [0, 0, 0, 0] as const
const LIBRE = 'pointer-events:none'
/** le demi-axe de l'oeil d'OpenBot, en part de sa boite (CHOISI) : l'encombrement qu'avait la couture */
const OVALE = 0.45

export interface GlowLayerProps {
  context: BotLayerContext
  passage: GlowPassage
  transition: GlowTransition
  /** un bot fige n'a pas d'horloge qui avance : il montre le nouveau corps, au repos */
  frozen: boolean
  onStep: (step: Pick<Rendu, 'bascule' | 'fini'>) => void
  href: (file: string) => string
  /** la force de la lueur ; 0, aucune */
  glow: number
  /** la lueur courte, qui tient dans le carre du bot */
  glowFit: boolean
  eyeScale: number
  regard: RegardPiste
  /** l'instant du dernier clic */
  appui: number
  /** la force du balancement ; 0, un corps immobile */
  motion: number
  actes: readonly Acte[]
  /** une surprise vient de finir */
  onFini: () => void
  boule: string
  notif: string
  dots: DotsTrack
  dotsHost: HTMLElement | undefined
  zs: DotsTrack
}

/**
 * Le rendu lumineux, branche dans `BloubBot` par `layer`. Comme la peluche, le corps est une
 * image et les yeux sont poses par les matrices du moteur. L'accessoire est colle au corps :
 * le balancement et l'appui d'un clic deplacent l'ensemble, d'un bloc.
 */
export default function GlowLayer(props: GlowLayerProps) {
  const frame = () => props.context.frame()
  const yeux = createMemo(() => frame().eyes, { equals: memeContenu })

  const etape = createMemo<Rendu>(() => {
    frame()
    if (props.frozen) return REPOS_APRES
    // une couleur se fond comme le `dissolve` de la peluche : la courbe du morph du moteur
    const passe = props.passage.fondu ? 'dissolve' : props.transition
    return rendu(passe, props.context.clock() - props.passage.debut)
  })
  createEffect(
    () => {
      const { bascule, fini } = etape()
      return `${bascule}|${fini}`
    },
    (clef) => {
      const [bascule, fini] = clef.split('|')
      props.onStep({ bascule: bascule === 'true', fini: fini === 'true' })
    }
  )
  const echelle = () => {
    const { sx, sy } = etape()
    return sx === 1 && sy === 1 ? undefined : `scale(${sx},${sy})`
  }

  /** l'habit a l'ecran : l'ancien jusqu'a l'echange */
  const montre = createMemo(() => (etape().corps === 'avant' ? props.passage.avant : props.passage.apres))
  const perso = createMemo(() => montre().perso)
  const boite = (sorte: 'corps' | 'chapeau' | 'fond' | 'halo' | 'aura' | 'lisere') => {
    const [x, y, width, height] = perso().cadre[sorte] ?? [0, 0, 0, 0]
    return { x, y, width, height }
  }
  const image = (sorte: 'chapeau' | 'fond' | 'lisere') => (
    <image href={props.href(`glow-${sorte}-${perso().id}.webp`)} {...boite(sorte)} />
  )
  /** le cadre de la peinture dans celui du moteur */
  const cadre = () => {
    const { s, x, y } = perso().pose
    return `matrix(${s},0,0,${s},${-x * s},${-y * s})`
  }

  /* Le corps, et l'ancien dessous pendant un fondu. Par clef : une image a l'ecran garde son noeud. */
  const habits = createMemo(
    () => {
      const { avant, apres } = props.passage
      return etape().corps === 'deux' && avant.clef !== apres.clef ? [avant.clef, apres.clef] : [montre().clef]
    },
    { equals: memeContenu }
  )
  const corpsDe = (clef: string) =>
    (props.passage.avant.clef === clef ? props.passage.avant : props.passage.apres).corps ?? undefined

  /* La robe d'une surprise : des images posees sur le corps, chacune a son opacite. */
  const teinteActe = createMemo(() => props.actes.find((a) => a.s.tint))
  const robes = createMemo(() => teinteActe()?.robes() ?? [])
  const poids = createMemo(
    () => {
      frame()
      const a = teinteActe()
      return a ? poidsDesRobes(a, props.context.clock(), robes().length) : []
    },
    { equals: memeContenu }
  )
  const lueur = createMemo(() => {
    const { avant, apres } = props.passage
    const { corps, melange } = etape()
    let c = corps === 'deux' ? melangeHex(avant.couleurs.glow, apres.couleurs.glow, melange) : montre().couleurs.glow
    robes().forEach((r, i) => (c = melangeHex(c, r.couleurs.glow, poids()[i] ?? 0)))
    return c
  })

  /** une surprise peut effacer le corps ; les yeux et l'accessoire restent */
  const corpsReste = createMemo(() => {
    frame()
    let reste = 1
    for (const a of props.actes) {
      const { u, fondu } = avance(a, props.context.clock())
      if (a.s.fade) reste *= 1 - (1 - a.s.fade(u, a.s.d)) * fondu
    }
    return reste < 1 ? reste : undefined
  })

  const regard = createMemo(
    () => {
      frame()
      const t = props.context.clock()
      return { ...regardA(props.regard, t), lid: paupiereA(props.regard, t) }
    },
    { equals: memeContenu }
  )
  const couleurYeux = createMemo(() => {
    frame()
    const t = props.context.clock()
    if (props.actes.some((a) => a.s.night?.(avance(a, t).u, a.s.d))) return CREME
    const p = poids()
    // la plus haute des robes qui se voit surtout
    const robe = robes().filter((_, i) => (p[i] ?? 0) >= 0.5).at(-1)
    return robe ? robe.couleurs.eyes : regard().couleur
  })

  createEffect(
    () => {
      frame()
      const t = props.context.clock()
      return props.actes.filter((a) => t - a.at >= a.s.d).length
    },
    (finies) => {
      if (finies) props.onFini()
    }
  )

  /*
   * Le corps, son accessoire et ses yeux bougent d'un bloc : le balancement, puis l'appui d'un
   * clic. La lueur reste en place, comme l'ombre de la reference.
   */
  const bouge = createMemo(() => {
    frame()
    const { bas } = perso()
    const pas: string[] = []
    if (props.motion > 0 && !props.frozen) {
      const { angle, sx, sy } = balanceA(props.context.time(), props.motion)
      const [, y, , h] = perso().cadre.corps
      const milieu = y + h / 2
      pas.push(`rotate(${r4(angle)},627,${bas})`)
      pas.push(`translate(627,${milieu}) scale(${r4(sx)},${r4(sy)}) translate(-627,${-milieu})`)
    }
    // appuye sur sa base, comme un corps mou sur une table
    const k = appuiA(props.context.clock() - props.appui)
    if (k >= 1e-3) pas.push(`translate(627,${bas}) scale(${1 + k * 0.045},${1 - k * 0.06}) translate(-627,${-bas})`)
    return pas.length ? pas.join(' ') : undefined
  })

  const recul = createMemo(() => {
    const k = props.eyeScale
    return k === 1 ? null : faceGrowth(yeux().map((e) => ({ m: matrixOf(e.matrix), w: e.w, h: e.h })), k)
  })

  const leve = createMemo(() => {
    const [, y, r] = perso().cadre.visage
    return remontee(yeux(), ((perso().bas - y) / r) * RAYON)
  })

  /* Les points et les « z », la ou l'accessoire laisse du vide. */
  const place = () => perso().points
  const cote = () => (place()[0] < 0 ? -1 : 1)
  const dotsHost = () => (props.frozen ? undefined : props.dotsHost)
  dotsHtml({
    context: props.context,
    host: dotsHost,
    href: () => props.boule,
    track: () => props.dots,
    place
  })
  const dots = createMemo(
    () => {
      frame()
      if (dotsHost()) return []
      const [x, y] = place()
      return thinkingDots(props.dots, props.context.time()).map((d) => ({
        ...d,
        x: d.x - THINK_X + x,
        y: d.y - THINK_Y + y
      }))
    },
    { equals: memeContenu }
  )
  const zs = createMemo(
    () => {
      frame()
      return sleepZs(props.zs, props.context.time()).map((z) => ({ ...z, x: z.x * cote() * 1.15 }))
    },
    { equals: memeContenu }
  )
  const pastille = createMemo(
    () => {
      const n = frame().notif
      if (!n) return null
      const { pose, pastille: p } = perso()
      return { x: (p[0] - pose.x) * pose.s, y: (p[1] - pose.y) * pose.s, r: n.r }
    },
    { equals: memeContenu }
  )

  const force = (variable: string) => `${LIBRE};opacity:calc(${props.glow} * var(${variable}, 1))`
  const id = `${props.context.uid}-halo`
  /** la lumiere large, ou celle qui tient dans le carre du bot */
  const autour = () => (props.glowFit ? 'aura' : 'halo')

  const toiles = (couche: Couche) => (
    <For each={props.actes}>
      {(acte) => (
        <Show when={acte.s[couche]}>
          <Toile
            acte={acte}
            dessin={acte.s[couche]!}
            context={props.context}
            corps={perso().cadre.corps}
            chapeau={perso().cadre.chapeau ?? SANS}
            eye={couleurYeux}
          />
        </Show>
      )}
    </For>
  )

  return (
    <g visibility={montre().corps === null ? 'hidden' : undefined}>
      <g opacity={frame().bodyAlpha} transform={echelle()}>
        <g transform={cadre()}>
          <Show when={props.glow > 0}>
            <mask id={id} maskUnits="userSpaceOnUse" {...boite(autour())}>
              <image href={props.href(`glow-${autour()}-${perso().id}.webp`)} {...boite(autour())} />
            </mask>
            <g style={force('--bloub-glow')}>
              {/* la lueur remplit aussi l'interieur : un corps efface ne laisse que son lisere */}
              <rect {...boite(autour())} fill={lueur()} opacity={corpsReste()} mask={`url(#${id})`} />
            </g>
          </Show>
          {toiles('behind')}
          {/* derriere le corps : un « z » sort de derriere une oreille ou un chapeau, sans les barrer */}
          <g transform={`translate(${perso().pose.x},${perso().pose.y}) scale(${1 / perso().pose.s})`}>
            <For each={zs()} keyed={false}>
              {(z) => (
                <path
                  d={zPath(z())}
                  fill="none"
                  stroke={montre().couleurs.ink}
                  stroke-width={r1(z().size * RAYON * Z_TRAIT)}
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  opacity={z().opacity}
                />
              )}
            </For>
          </g>
          <g transform={bouge()}>
            <Show when={perso().cadre.fond}>{image('fond')}</Show>
            <Show when={perso().cadre.chapeau && !perso().chapeauDevant}>{image('chapeau')}</Show>
            <g opacity={corpsReste()}>
              <For each={habits()}>
                {(clef) => (
                  <image
                    href={corpsDe(clef)}
                    {...boite('corps')}
                    opacity={
                      etape().corps === 'deux' && clef === props.passage.apres.clef && habits().length > 1
                        ? etape().melange
                        : undefined
                    }
                  />
                )}
              </For>
              <For each={robes()}>
                {(robe, i) => <image href={robe.url} {...boite('corps')} opacity={poids()[i()] ?? 0} />}
              </For>
              {toiles('skin')}
            </g>
            <g
              transform={`translate(${perso().cadre.visage[0]},${perso().cadre.visage[1]}) scale(${perso().cadre.visage[2] / RAYON})${leve() ? ` translate(0,${leve()})` : ''}`}
            >
              <For each={yeux()} keyed={false}>
                {(eye, i) => {
                  // un arc ne cligne pas : on lui retire l'ecrasement du moteur
                  const droit = () =>
                    regard().trait === 'oeil' ? '' : ` ${unsquash(matrixOf(eye().matrix), eye().open) ?? ''}`
                  const transform = () => {
                    const d = recul()?.[i]
                    const { lid } = regard()
                    return `${d ? `translate(${d.x},${d.y}) ` : ''}${eye().matrix}${droit()}${
                      props.eyeScale === 1 ? '' : ` scale(${props.eyeScale})`
                    }${lid === 1 ? '' : ` scale(1,${lid})`}`
                  }
                  return (
                    <g transform={transform()} opacity={eye().alpha}>
                      <Oeil
                        trait={regard().trait}
                        rond={perso().id === 'openbot'}
                        w={eye().w}
                        h={eye().h}
                        couleur={couleurYeux()}
                      />
                    </g>
                  )
                }}
              </For>
            </g>
            <Show when={perso().cadre.chapeau && perso().chapeauDevant}>{image('chapeau')}</Show>
            <Show when={props.glow > 0}>
              <g style={force('--bloub-rim')}>{image('lisere')}</g>
            </Show>
          </g>
          {toiles('over')}
        </g>
      </g>

      <For each={dots()} keyed={false}>
        {(dot) => (
          <image
            href={props.boule}
            x={(dot().x - dot().r / BOULE) * RAYON}
            y={(dot().y - dot().r / BOULE) * RAYON}
            width={((2 * dot().r) / BOULE) * RAYON}
            height={((2 * dot().r) / BOULE) * RAYON}
            opacity={dot().opacity}
          />
        )}
      </For>
      <Show when={pastille()}>
        {(_visible) => {
          const n = held(pastille)
          return (
            <image
              href={props.notif}
              x={n().x - n().r / BOULE}
              y={n().y - n().r / BOULE}
              width={(2 * n().r) / BOULE}
              height={(2 * n().r) / BOULE}
            />
          )
        }}
      </Show>
    </g>
  )
}

/** un coeur plein, de la taille d'un oeil */
const COEUR = 'M0,17C-26,0 -19,-17 -9,-17C-4,-17 0,-13 0,-10C0,-13 4,-17 9,-17C19,-17 26,0 0,17Z'

/**
 * Un oeil : la gelule du moteur, l'ovale d'OpenBot, un arc ou un coeur plein. Tout est lisse :
 * la couture du logo va au feutre, mais sur un corps lumineux de 46 px elle a l'air dechiree.
 */
function Oeil(props: {
  trait: RegardPiste['apres']['trait']
  rond: boolean
  w: number
  h: number
  couleur: string
}) {
  const fil = () =>
    ({ fill: 'none', stroke: props.couleur, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }) as const
  const cote = () => Math.min(props.w, props.h)
  const arc = () => {
    const h = props.trait === 'joie' ? 11 : -9
    return `M-15,${h}Q0,${-h * 2.1} 15,${h}`
  }
  return (
    <>
      <Show when={props.trait === 'oeil' && props.rond}>
        <ellipse rx={props.w * OVALE} ry={props.h * OVALE} fill={props.couleur} />
      </Show>
      <Show when={props.trait === 'oeil' && !props.rond}>
        <rect x={-props.w / 2} y={-props.h / 2} width={props.w} height={props.h} rx={cote() / 2} fill={props.couleur} />
      </Show>
      <Show when={props.trait === 'joie' || props.trait === 'sommeil'}>
        <path d={arc()} {...fil()} stroke-width={11} />
      </Show>
      <Show when={props.trait === 'coeur'}>
        <path d={COEUR} fill={props.couleur} />
      </Show>
    </>
  )
}

/** Une toile de surprise, montee le temps de la surprise et redessinee a chaque image du bot. */
function Toile(props: {
  acte: Acte
  dessin: NonNullable<Surprise['over']>
  context: BotLayerContext
  corps: readonly [number, number, number, number]
  chapeau: readonly [number, number, number, number]
  eye: Accessor<string>
}) {
  let canvas: HTMLCanvasElement | undefined
  const opacite = () => {
    props.context.frame()
    const { fondu } = avance(props.acte, props.context.clock())
    return fondu < 1 ? fondu : undefined
  }
  createEffect(
    () => {
      props.context.frame()
      const { acte, corps, chapeau } = props
      return { acte, corps, chapeau, images: acte.images(), eye: props.eye(), u: avance(acte, props.context.clock()).u }
    },
    ({ acte, corps, chapeau, images, eye, u }) => {
      const c = canvas?.getContext('2d')
      if (!canvas || !c) return
      // la resolution de l'ecran, une fois, echelles CSS comprises
      if (!canvas.dataset.pret) {
        const ecran = canvas.getBoundingClientRect().width || ZONE.l * 0.08
        const k = (ecran / ZONE.l) * Math.min(3, globalThis.devicePixelRatio || 1)
        canvas.width = Math.ceil(ZONE.l * k)
        canvas.height = Math.ceil(ZONE.h * k)
        canvas.dataset.pret = '1'
      }
      const k = canvas.width / ZONE.l
      c.setTransform(1, 0, 0, 1, 0, 0)
      c.clearRect(0, 0, canvas.width, canvas.height)
      if (!images) return
      c.setTransform(k, 0, 0, k, -ZONE.x * k, -ZONE.y * k)
      c.save()
      untrack(() => props.dessin)({ c, ...images, box: corps, hatBox: chapeau, eye }, u, acte.s.d)
      c.restore()
    }
  )
  return (
    <g opacity={opacite()}>
      <foreignObject x={ZONE.x} y={ZONE.y} width={ZONE.l} height={ZONE.h} style={LIBRE}>
        <canvas ref={canvas} width="1" height="1" style={`display:block;width:${ZONE.l}px;height:${ZONE.h}px`} />
      </foreignObject>
    </g>
  )
}

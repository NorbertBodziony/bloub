import { For, Show, children, createEffect, createMemo, untrack } from 'solid-js'
import type { JSX } from '@solidjs/web'
import { DOT_PEAK } from '../bot/decor.js'
import { dotPulse } from '../bot/states.js'
import { glowBadgeColors, glowBadgeGlyph, type GlowBadgeKind } from './badge.js'
import { mouvementReduit } from './calme.js'
import type { Rampe } from './couleur.js'

export interface GlowBadgeProps {
  kind: GlowBadgeKind
  /**
   * la hauteur sans l'anneau, en pixels ou en longueur CSS (`var(--badge)`) ; 18 par defaut.
   * `working` n'est haut que de ses points, 0,39 de cette taille
   */
  size?: number | string
  /** un id du personnaliseur ou `#rrggbb`, a la place de la couleur de l'etat */
  color?: string
  /**
   * la lueur, allumee par defaut sauf avec `ring` : autour d'un anneau elle le salit, ou le
   * double d'un halo. Un nombre en regle la force, `false` l'eteint
   */
  glow?: boolean | number
  /** la couleur du fond de la page : un anneau qui detache la pastille de l'avatar */
  ring?: string
  /** la largeur de l'anneau, en pixels */
  ringWidth?: number
  /** arrete les points de `working`, pour une pastille hors de l'ecran */
  paused?: boolean
  /** sans lui, la pastille est muette et seul son texte se lit */
  ariaLabel?: string
  class?: string
  style?: JSX.CSSProperties
  /**
   * le chiffre d'un `count`, ou un signe a la place de celui de l'etat, points de `working`
   * compris. Une icone se mesure en `em` : `1.15em` a la taille des signes d'origine
   */
  children?: JSX.Element
}

/*
 * La pulsation mesuree des points (`dotPulse`), en 24 poses fixes par periode ; au repos ils
 * palissent moins que ceux du bot, sinon des boules de 7 px s'eteignent. Un mouvement
 * continu redessine la fenetre a chaque image de l'ecran, pour trois petites boules. Toutes
 * les pastilles partagent l'origine du temps (`startTime = 0`) : elles changent ensemble,
 * donc dix pastilles ne redessinent pas plus souvent qu'une.
 */
const PERIODE = 1500
const POSES = 24
const REPOS = 0.86
const pose = (k: number) => ({ transform: `scale(${1 + (DOT_PEAK - 1) * k})`, opacity: REPOS + (1 - REPOS) * k })
const PULSATION = [0, 1, 2].map((point): Keyframe[] =>
  Array.from({ length: POSES + 1 }, (_, i) => ({
    ...pose(dotPulse((i / POSES) * (PERIODE / 1000), point)),
    offset: i / POSES,
    easing: 'step-end'
  }))
)

/** le diametre d'un point et l'ecart entre deux, en hauteurs de pastille */
const BOULE = 0.39
const ECART = 0.16

const degrade = (r: Rampe, haut = 1) => `linear-gradient(${r[haut]},${r[8]} 52%,${r[15]})`
/** une couleur dont la force suit une variable CSS du parent, comme le `<svg>` des personnages */
const voile = (couleur: string, force: number, variable: string) =>
  `color-mix(in srgb,${couleur} calc(${Math.round(force * 100)}% * var(${variable},1)),transparent)`

/**
 * Une pastille d'etat, peinte comme les personnages lumineux. Tout est en CSS : sa largeur
 * suit son texte, et elle ne charge aucune image.
 */
export default function GlowBadge(props: GlowBadgeProps) {
  /** une fraction de la hauteur */
  const part = (k: number) => {
    const h = props.size ?? 18
    return typeof h === 'number' ? `${Math.round(h * k * 100) / 100}px` : `calc(${h} * ${k})`
  }
  const couleurs = createMemo(() => glowBadgeColors(props.kind, props.color))
  // lu une seule fois : chaque lecture de `props.children` refait ses noeuds
  const contenu = children(() => props.children)
  /** un signe fourni remplace aussi les points : `working` devient une pastille comme les autres */
  const enPoints = createMemo(() => props.kind === 'working' && contenu() == null)
  const force = () => {
    const g = props.glow ?? (enPoints() || !props.ring)
    return typeof g === 'number' ? (Number.isFinite(g) ? Math.min(1.8, Math.max(0, g)) : 0) : g ? 1 : 0
  }
  /** entier quand la taille est en pixels : sinon l'ecran arrondit chaque ecart a sa facon */
  const entier = (k: number) => {
    const h = props.size ?? 18
    return typeof h === 'number' ? `${Math.max(1, Math.round(h * k))}px` : part(k)
  }
  /** le signe laisse une marge entiere : sinon l'ecran l'arrondit a part, et il glisse d'un pixel */
  const cote = () => {
    const h = props.size ?? 18
    return typeof h === 'number' ? `${h - 2 * Math.max(1, Math.round(h * 0.11))}px` : part(0.78)
  }
  const anneau = () =>
    props.ring ? [`0 0 0 ${props.ringWidth === undefined ? part(0.15) : `${props.ringWidth}px`} ${props.ring}`] : []
  /** pour une forme haute de `h` pastilles : le lisere, l'anneau, puis la lueur dessous */
  const ombres = (h: number, rim: string, lueur: string, bord: string[] = []) => [
    `inset 0 0 ${part(h * 0.13)} ${part(h * 0.04)} ${voile(rim, 0.78, '--bloub-rim')}`,
    ...bord,
    ...(force() > 0 ? [`0 0 ${part(h * 0.4)} ${voile(lueur, 0.55 * force(), '--bloub-glow')}`] : [])
  ]

  const style = (): JSX.CSSProperties => {
    const { ramp, rim, glow, ink } = couleurs()
    return {
      display: 'inline-flex',
      'align-items': 'center',
      'justify-content': 'center',
      'box-sizing': 'border-box',
      'flex-shrink': 0,
      'border-radius': part(0.5),
      ...(enPoints()
        ? {
            // juste les points : la couleur de la page derriere eux decoupe l'avatar, sans se voir ailleurs
            height: entier(BOULE),
            gap: entier(ECART),
            background: props.ring ?? 'transparent',
            'box-shadow': anneau().join() || 'none'
          }
        : {
            height: part(1),
            'min-width': part(1),
            background: degrade(ramp),
            'box-shadow': ombres(1, rim, glow, anneau()).join()
          }),
      padding: `0 ${part(props.kind === 'count' ? 0.2 : 0)}`,
      color: ink,
      'font-size': part(0.67),
      'font-weight': 800,
      'font-variant-numeric': 'tabular-nums',
      'line-height': part(1),
      'white-space': 'nowrap',
      ...props.style
    }
  }

  const boules: HTMLSpanElement[] = []
  createEffect(
    () => enPoints() && !props.paused,
    (vivant) => {
      if (!vivant || mouvementReduit()) return
      const animations = boules.flatMap((el, i) => {
        if (typeof el.animate !== 'function') return []
        const a = el.animate(PULSATION[i]!, { duration: PERIODE, iterations: Infinity })
        a.startTime = 0
        return [a]
      })
      return () => {
        for (const a of animations) a.cancel()
      }
    }
  )

  const signe = () => glowBadgeGlyph(props.kind)
  return (
    <span
      class={props.class}
      style={style()}
      role={props.ariaLabel ? 'img' : undefined}
      aria-label={props.ariaLabel}
      data-kind={props.kind}
    >
      <Show when={enPoints()}>
        <For each={couleurs().dots}>
          {(ramp, i) => (
            <span
              ref={(el) => (boules[untrack(i)] = el)}
              style={{
                'flex-shrink': 0,
                width: entier(BOULE),
                height: entier(BOULE),
                'border-radius': '50%',
                opacity: REPOS,
                // une boule de 7 px n'a pas la place d'une ombre profonde
                background: degrade(ramp, 7),
                'box-shadow': ombres(BOULE * 1.6, ramp[16]!, ramp[10]!).join()
              }}
            />
          )}
        </For>
      </Show>
      <Show when={contenu() == null && signe()}>
        {(s) => (
          <svg
            viewBox="0 0 24 24"
            style={{ 'flex-shrink': 0, width: cote(), height: cote() }}
            aria-hidden="true"
            fill={s().fill ? 'currentColor' : 'none'}
            stroke="currentColor"
            stroke-width={s().stroke}
            stroke-linecap="round"
            stroke-linejoin="round"
          >
            <path d={s().d} />
          </svg>
        )}
      </Show>
      {contenu()}
    </span>
  )
}

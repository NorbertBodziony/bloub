import { createEffect, createMemo, untrack, type Accessor } from 'solid-js'
import type { BotLayerContext } from '../components/BloubBot.js'
import { dotNodes, pulseDot, revealDot } from './dots.js'
import { THINK_X, THINK_Y, dotsVisibility, type DotsTrack } from './motion.js'

export interface DotsHostSource {
  context: BotLayerContext
  /** absent : les points restent dans le `<svg>` */
  host: Accessor<HTMLElement | undefined>
  /** l'image d'un point ; nulle, elle n'est pas encore prete */
  href: Accessor<string | null>
  track: Accessor<DotsTrack>
  /** le centre de la rangee, en unites de rayon */
  place?: () => readonly [number, number]
}

/**
 * Les points confies au navigateur (`dots.ts`). Montes tant qu'ils se voient, sortie comprise.
 * Partage par les rendus en images (`src/plush/`, `src/glow/`).
 */
export function dotsHtml({ context, host, href, track, place = () => [THINK_X, THINK_Y] }: DotsHostSource) {
  const vus = createMemo(() => {
    context.frame()
    return dotsVisibility(track(), context.time()) >= 1e-3
  })
  const surcouche = createMemo(() => {
    const h = host()
    return h && href() && vus() ? { host: h, dots: dotNodes(...place()) } : null
  })
  createEffect(surcouche, (s) => {
    if (!s) return
    s.host.append(...s.dots.map((d) => d.wrapper))
    return () => {
      for (const d of s.dots) d.wrapper.remove()
    }
  })
  createEffect(
    () => [surcouche(), href()] as const,
    ([s, url]) => {
      if (s && url) for (const d of s.dots) d.image.src = url
    }
  )
  const mouvement = createMemo(() => {
    const s = surcouche()
    const piste = track()
    if (!s) return null
    return untrack(() => {
      const t = context.time()
      return s.dots.flatMap((d, i) => [revealDot(d.wrapper, piste, t), pulseDot(d.image, t - piste.phase, i)])
    })
  })
  createEffect(mouvement, (animations) => {
    if (!animations) return
    return () => {
      for (const a of animations) a.cancel()
    }
  })
  // une animation finie reste finie : seules celles en cours s'arretent, seules les arretees repartent
  createEffect(
    () => [mouvement(), context.running()] as const,
    ([animations, running]) => {
      for (const a of animations ?? []) {
        if (running) {
          if (a.playState === 'paused') a.play()
        } else if (a.playState === 'running') a.pause()
      }
    }
  )
}

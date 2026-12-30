import { DOT_PEAK, DOT_R, DOT_X } from '../bot/decor.js'
import { DEMI_VIEWBOX, RAYON } from '../bot/repere.js'
import { EMERGE, THINK_SCALE, THINK_X, THINK_Y, type DotsTrack } from './motion.js'

/*
 * Les points de `thinking` en HTML, au-dessus du `<svg>`. Dessines dans le `<svg>`, ils ne
 * bougent qu'aux images du bot (`fps`) : a 12 images par seconde, la pulsation avance par
 * paliers. Ici le navigateur anime trois images par `transform` et `opacity`, a la cadence de
 * l'ecran, sans redessiner la peluche. Memes places, memes rayons, meme periode.
 */

/** la boule occupe 80 % de son image (`forme.py --boule`) */
export const BOULE = 0.8
/** periode de `dotPulse`, et retard d'un point sur le precedent (s) */
const PERIODE = 1.5
const RETARD = 0.5

const REPOS = { transform: 'scale(1)', opacity: 0.55 }
const HAUT = { transform: `scale(${DOT_PEAK})`, opacity: 1 }

/*
 * `dotPulse` monte sur un quart de periode, tient jusqu'a la moitie, puis retombe d'un coup :
 * une image de la video. A la cadence de l'ecran cette chute se voit comme un saut, elle
 * dure donc 0,18 s. CHOISI ; la montee suit la courbe mesuree.
 */
const PULSATION: Keyframe[] = [
  { ...REPOS, offset: 0, easing: 'cubic-bezier(.3333, 0, .6667, .4764)' },
  { ...HAUT, offset: 0.25 },
  { ...HAUT, offset: 0.5, easing: 'ease-in-out' },
  { ...REPOS, offset: 0.62 },
  { ...REPOS, offset: 1 }
]

export interface DotNode {
  /** la place, l'entree et la sortie */
  wrapper: HTMLSpanElement
  /** la pulsation */
  image: HTMLImageElement
}

/**
 * Les trois points, poses depuis le centre de l'hote : le `<svg>` centre son viewBox carre
 * dans sa boite, qui peut etre plus haute que large. Tout est en fraction de la largeur, les
 * marges en pourcentage le sont aussi.
 */
export function dotNodes(px = THINK_X, py = THINK_Y): DotNode[] {
  const cote = ((2 * DOT_R) / BOULE) * THINK_SCALE
  const part = (v: number) => `${((v * RAYON) / (2 * DEMI_VIEWBOX)) * 100}%`
  return DOT_X.map((x) => {
    const wrapper = document.createElement('span')
    const image = document.createElement('img')
    const gauche = part(px + x * THINK_SCALE - cote / 2)
    const haut = part(py - cote / 2)
    wrapper.style.cssText = `position:absolute;left:50%;top:50%;width:${part(cote)};aspect-ratio:1;margin:${haut} 0 0 ${gauche}`
    image.style.cssText = `display:block;width:100%;height:100%;opacity:${REPOS.opacity}`
    image.alt = ''
    image.draggable = false
    wrapper.append(image)
    return { wrapper, image }
  })
}

/** La pulsation du point `index`, prise a l'instant `t` de l'horloge du bot. */
export function pulseDot(image: Element, t: number, index: number): Animation {
  const animation = image.animate(PULSATION, { duration: PERIODE * 1000, iterations: Infinity })
  const p = (t - index * RETARD) % PERIODE
  animation.currentTime = (p < 0 ? p + PERIODE : p) * 1000
  return animation
}

/** L'entree ou la sortie d'une `DotsTrack` (`dotsVisibility`), prise a l'instant `t`. */
export function revealDot(wrapper: Element, track: DotsTrack, t: number): Animation {
  const duree = track.on ? EMERGE : track.exit
  const pose = (v: number): Keyframe => ({ transform: `scale(${0.5 + 0.5 * v})`, opacity: v })
  const animation = wrapper.animate([pose(track.from), pose(track.on ? 1 : 0)], {
    duration: duree * 1000,
    // easeOutCubic a l'entree, easeOutQuint a la sortie
    easing: track.on ? 'cubic-bezier(.3333, 1, .6667, 1)' : 'cubic-bezier(.22, 1, .36, 1)',
    fill: 'both'
  })
  // `at` vaut -Infinity pour un bot monte en `thinking` : deja entre
  animation.currentTime = Math.min(duree, Math.max(0, t - track.at)) * 1000
  return animation
}

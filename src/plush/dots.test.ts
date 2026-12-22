// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createComponent, createSignal, flush } from 'solid-js'
import { render } from '@solidjs/web'
import PlushBot from './PlushBot'
import type { PlushState } from './catalogue'
import { dotNodes } from './dots'
import { NO_DOTS, morphOf, thinkingDots } from './motion'
import { DOT_PEAK } from '../bot/decor'
import { DEMI_VIEWBOX, RAYON } from '../bot/repere'

vi.mock('./tint-image', () => ({ tinted: async (url: string) => `teinte:${url}` }))

/** Une animation du navigateur, reduite a ce que la couche en fait. */
class FausseAnimation {
  playState = 'running'
  currentTime = 0
  annulee = false
  constructor(
    readonly cible: Element,
    readonly images: Keyframe[],
    readonly options: KeyframeAnimationOptions
  ) {}
  play() {
    this.playState = 'running'
  }
  pause() {
    this.playState = 'paused'
  }
  cancel() {
    this.annulee = true
    this.playState = 'idle'
  }
}

let animations: FausseAnimation[] = []
let image: FrameRequestCallback | null = null
let instant = 0
const vivantes = () => animations.filter((a) => !a.annulee)
const pulsations = () => vivantes().filter((a) => a.options.iterations === Infinity)
const entrees = () => vivantes().filter((a) => a.options.iterations !== Infinity)

/** avance l'horloge du bot, image par image */
function avance(secondes: number) {
  for (let i = 0; i < Math.round(secondes * 60); i++) {
    const rappel = image
    image = null
    instant += 1000 / 60
    rappel?.(instant)
    flush()
  }
}

beforeEach(() => {
  animations = []
  image = null
  instant = 0
  vi.stubGlobal('requestAnimationFrame', (rappel: FrameRequestCallback) => {
    image = rappel
    return 1
  })
  vi.stubGlobal('cancelAnimationFrame', () => {
    image = null
  })
  Element.prototype.animate = function (this: Element, images: unknown, options: unknown) {
    const a = new FausseAnimation(this, images as Keyframe[], options as KeyframeAnimationOptions)
    animations.push(a)
    return a as unknown as Animation
  }
})
afterEach(() => {
  vi.unstubAllGlobals()
})

async function monte(depart: PlushState, avecHote = true, frozenAt?: number) {
  const racine = document.createElement('div')
  const hote = document.createElement('span')
  document.body.append(racine, hote)
  const [state, setState] = createSignal<PlushState>(depart)
  const [paused, setPaused] = createSignal(false)
  const dispose = render(
    () =>
      createComponent(PlushBot, {
        character: 'nexo',
        size: 40,
        autoPause: false,
        frozenAt,
        dotsHost: avecHote ? hote : undefined,
        get state() {
          return state()
        },
        get paused() {
          return paused()
        }
      }),
    racine
  )
  // les teintures repondent au tour suivant
  for (let i = 0; i < 5; i++) await Promise.resolve()
  flush()
  avance(0.1)
  return {
    hote,
    points: () => racine.querySelectorAll('svg image[href^="teinte:"]').length,
    etat: (s: PlushState) => (setState(s), flush()),
    pause: (p: boolean) => (setPaused(p), flush()),
    fin: () => {
      dispose()
      flush()
      racine.remove()
      hote.remove()
    }
  }
}

describe('points de `thinking` en HTML', () => {
  it('ont la place et la taille des points du svg', () => {
    const attendus = thinkingDots({ ...NO_DOTS, from: 1, on: true }, 1.2)
    const cote = 2 * DEMI_VIEWBOX
    dotNodes().forEach(({ wrapper }, i) => {
      const s = wrapper.style
      const [haut, , , gauche] = s.margin.split(' ').map(parseFloat) as [number, number, number, number]
      const largeur = parseFloat(s.width)
      expect(((gauche + largeur / 2) / 100) * cote).toBeCloseTo(attendus[i]!.x * RAYON, 6)
      expect(((haut + largeur / 2) / 100) * cote).toBeCloseTo(attendus[i]!.y * RAYON, 6)
      const repos = Math.min(...attendus.map((d) => d.r))
      expect(((largeur * 0.8) / 200) * cote).toBeCloseTo(repos * RAYON, 6)
    })
  })

  it('sans hote, restent dans le svg et n animent rien', async () => {
    const bot = await monte('thinking', false)
    expect(bot.points()).toBe(3)
    expect(animations).toHaveLength(0)
    bot.fin()
  })

  it('fige, restent dans le svg', async () => {
    const bot = await monte('thinking', true, 1)
    expect(bot.hote.childElementCount).toBe(0)
    expect(animations).toHaveLength(0)
    bot.fin()
  })

  it('avec un hote, quittent le svg et pulsent avec un tiers de periode d ecart', async () => {
    const bot = await monte('thinking')
    expect(bot.points()).toBe(0)
    expect(bot.hote.querySelectorAll('img[src^="teinte:"]')).toHaveLength(3)
    const [a, b, c] = pulsations().map((p) => p.currentTime)
    expect(pulsations()).toHaveLength(3)
    const ecart = (x: number, y: number) => (((x - y) % 1500) + 1500) % 1500
    expect(ecart(a!, b!)).toBeCloseTo(500, 6)
    expect(ecart(b!, c!)).toBeCloseTo(500, 6)
    expect(pulsations()[0]!.images[1]!.transform).toBe(`scale(${DOT_PEAK})`)
    bot.fin()
  })

  it('entrent, sortent sur la duree du svg, puis disparaissent', async () => {
    const bot = await monte('idle')
    expect(bot.hote.childElementCount).toBe(0)
    bot.etat('thinking')
    avance(0.1)
    expect(bot.hote.childElementCount).toBe(3)
    expect(entrees()[0]!.images.map((i) => i.opacity)).toEqual([0, 1])
    expect(entrees()[0]!.options.duration).toBe(300)
    avance(1)
    bot.etat('idle')
    expect(vivantes()).toHaveLength(6)
    expect(entrees()[0]!.images.map((i) => i.opacity)).toEqual([1, 0])
    expect(entrees()[0]!.options.duration).toBe(morphOf('idle') * 1000)
    expect(bot.hote.childElementCount).toBe(3)
    avance(1)
    expect(bot.hote.childElementCount).toBe(0)
    expect(vivantes()).toHaveLength(0)
    bot.fin()
  })

  it('repartent d ou ils sont si `thinking` revient pendant la sortie', async () => {
    const bot = await monte('thinking')
    avance(0.5)
    bot.etat('idle')
    avance(0.05)
    bot.etat('thinking')
    const depart = entrees()[0]!.images[0]!.opacity as number
    expect(depart).toBeGreaterThan(0)
    expect(depart).toBeLessThan(1)
    expect(bot.hote.childElementCount).toBe(3)
    bot.fin()
  })

  it('s arretent avec la boucle et repartent du meme instant', async () => {
    const bot = await monte('thinking')
    avance(2)
    bot.pause(true)
    avance(2)
    expect(pulsations().map((p) => p.playState)).toEqual(['paused', 'paused', 'paused'])
    const memes = pulsations()
    bot.pause(false)
    avance(0.1)
    expect(pulsations().every((a, i) => a === memes[i])).toBe(true)
    expect(pulsations().map((p) => p.playState)).toEqual(['running', 'running', 'running'])
    bot.fin()
  })

  it('demonte, ne laisse ni image ni animation', async () => {
    const bot = await monte('thinking')
    const { hote } = bot
    bot.fin()
    expect(hote.childElementCount).toBe(0)
    expect(vivantes()).toHaveLength(0)
  })
})

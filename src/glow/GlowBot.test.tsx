// @vitest-environment happy-dom
import { createSignal, flush } from 'solid-js'
import { render } from '@solidjs/web'
import { afterEach, describe, expect, it, vi } from 'vitest'
import GlowBot, { type GlowBotProps, type GlowBotRef } from './GlowBot'
import { GLOW_CHARACTERS, GLOW_STATES } from './catalogue'

/* L'horloge du composant est `requestAnimationFrame` : ici, on l'avance a la main. */
let attendue: FrameRequestCallback | null = null
let t = 0
function avance(s: number) {
  for (const fin = t + s * 1000; t < fin; ) {
    t += 50
    const rappel = attendue
    attendue = null
    rappel?.(t)
    flush()
  }
}

let defais: (() => void) | undefined
async function monte(props: GlowBotProps) {
  vi.stubGlobal('requestAnimationFrame', (f: FrameRequestCallback) => ((attendue = f), 1))
  vi.stubGlobal('cancelAnimationFrame', () => (attendue = null))
  // happy-dom cree la toile d'un foreignObject comme un element SVG : la surprise vit et finit sans dessiner
  Object.assign(Element.prototype, { getContext: () => null })
  // happy-dom ne charge aucune image : elles sont pretes tout de suite
  vi.stubGlobal('Image', class {
    onload?: () => void
    set src(_: string) {
      queueMicrotask(() => this.onload?.())
    }
  })
  const host = document.createElement('div')
  document.body.appendChild(host)
  let bot: GlowBotRef | undefined
  const dispose = render(() => <GlowBot {...props} autoPause={false} ref={(b) => (bot = b)} />, host)
  defais = () => {
    dispose()
    host.remove()
  }
  await Promise.resolve()
  flush()
  return { host, bot: bot! }
}
const images = (host: Element) => [...host.querySelectorAll('image')].map((i) => i.getAttribute('href') ?? '')

afterEach(() => {
  defais?.()
  defais = undefined
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
  attendue = null
  t = 0
})

describe('GlowBot', () => {
  it('rend chaque personnage dans chaque etat, fige', async () => {
    for (const { id } of GLOW_CHARACTERS) {
      for (const state of GLOW_STATES) {
        const { host } = await monte({ character: id, state, frozenAt: 1 })
        expect(images(host).some((h) => h.includes(`glow-corps-${id}`)), `${id} ${state}`).toBe(true)
        expect(host.innerHTML).not.toMatch(/NaN|undefined/)
        defais!()
      }
    }
  })

  it('pose le chapeau du bon cote du corps', async () => {
    const rang = (h: string[], sorte: string) => h.findIndex((x) => x.includes(`glow-${sorte}-`))
    for (const { id, chapeauDevant, cadre } of GLOW_CHARACTERS) {
      const { host } = await monte({ character: id, frozenAt: 1 })
      const h = images(host)
      if (cadre.chapeau) expect(rang(h, 'chapeau') > rang(h, 'corps'), id).toBe(chapeauDevant)
      else expect(rang(h, 'chapeau'), id).toBe(-1)
      // le bord arriere d'un chapeau ouvert passe derriere la tete
      if (cadre.fond) expect(rang(h, 'fond')).toBeLessThan(rang(h, 'corps'))
      defais!()
    }
  })

  it('sans lueur, ni halo ni filet', async () => {
    const { host } = await monte({ glow: false, frozenAt: 1 })
    expect(images(host).some((h) => /halo|lisere/.test(h))).toBe(false)
  })

  it('`glowFit` change le halo pour l aura, plus courte', async () => {
    for (const { id, cadre } of GLOW_CHARACTERS) {
      const { host } = await monte({ character: id, frozenAt: 1, glowFit: true })
      expect(images(host).filter((h) => /halo|aura/.test(h)).map((h) => /halo|aura/.exec(h)![0])).toEqual(['aura'])
      defais!()
      // plus courte que le halo de chaque cote
      const [[x, y, w, h], [X, Y, W, H]] = [cadre.aura, cadre.halo]
      expect(x > X && y > Y && x + w < X + W && y + h < Y + H, id).toBe(true)
    }
  })

  it('un clic joue une surprise, puis il n en reste rien', async () => {
    const vu = vi.fn()
    const { host, bot } = await monte({ character: 'cloud', surprises: true, onSurprise: vu })
    avance(0.5)
    expect(host.querySelector('canvas')).toBeNull()
    bot.poke()
    flush()
    avance(0.3)
    expect(vu).toHaveBeenCalledTimes(1)
    expect(host.querySelector('canvas')).not.toBeNull()
    // la meme ne se rejoue pas par-dessus elle-meme
    bot.poke()
    expect(vu).toHaveBeenCalledTimes(1)
    avance(8)
    expect(host.querySelector('canvas')).toBeNull()
  })

  it('ne bouge que si on le demande, corps, accessoire et yeux d un bloc ; la lueur reste en place', async () => {
    const bloc = (h: Element) => h.querySelector('image[href*="glow-corps"]')!.parentElement!.parentElement!
    const { host } = await monte({ character: 'cloud', motion: true })
    avance(1)
    const avant = bloc(host).getAttribute('transform')
    expect(avant).toContain('rotate(')
    expect(bloc(host).querySelector('image[href*="glow-chapeau"]')).not.toBeNull()
    expect(bloc(host).querySelectorAll('rect')).toHaveLength(2)
    expect(bloc(host).querySelector('[mask]')).toBeNull()
    avance(1)
    expect(bloc(host).getAttribute('transform')).not.toBe(avant)
    defais!()

    for (const props of [{}, { motion: false }, { motion: 0 }, { motion: NaN }, { motion: true, frozenAt: 1 }]) {
      const calme = await monte({ character: 'cloud', ...props })
      avance(1)
      expect(bloc(calme.host).getAttribute('transform')).toBeNull()
      defais!()
    }
  })

  it('une surprise reste a son personnage, et un bot fige n en joue aucune', async () => {
    const { bot } = await monte({ character: 'cloud' })
    expect(bot.play('ink')).toBe(false)
    defais!()
    const vu = vi.fn()
    const fige = await monte({ character: 'cloud', frozenAt: 1, onSurprise: vu })
    fige.bot.poke()
    expect(vu).not.toHaveBeenCalled()
  })

  it('OpenBot a deux yeux lisses : la couture du logo reste au feutre', async () => {
    for (const mood of ['neutre', 'fier', 'surpris'] as const) {
      const { host } = await monte({ character: 'openbot', expression: mood, frozenAt: 1 })
      expect(host.querySelectorAll('ellipse')).toHaveLength(2)
      expect(host.querySelector('polyline')).toBeNull()
      defais?.()
      defais = undefined
    }
  })

  it('change de personnage au milieu du passage, et ne garde que le dernier', async () => {
    const [id, setId] = createSignal<'openbot' | 'dino' | 'moon'>('openbot')
    const { host } = await monte({ get character() { return id() } })
    avance(0.2)
    setId('dino')
    flush()
    await vi.waitFor(() => {
      avance(0.05)
      expect(host.innerHTML).toMatch(/scale\(0\.\d+,1\)/)
    })
    setId('moon')
    flush()
    await vi.waitFor(() => {
      avance(0.3)
      expect(images(host).filter((h) => h.includes('glow-corps-'))).toEqual([expect.stringContaining('glow-corps-moon')])
    })
  })
})

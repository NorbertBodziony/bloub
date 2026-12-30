// @vitest-environment happy-dom
import { createSignal, flush } from 'solid-js'
import { render, type JSX } from '@solidjs/web'
import { afterEach, describe, expect, it, vi } from 'vitest'
import GlowBadge from './GlowBadge'
import { GLOW_BADGES, glowBadgeColors, glowBadgeGlyph } from './appearance'
import { lab } from './couleur'

let defais: (() => void) | undefined
function monte(quoi: () => JSX.Element) {
  const host = document.createElement('div')
  document.body.appendChild(host)
  const dispose = render(quoi, host)
  defais = () => {
    dispose()
    host.remove()
  }
  flush()
  return host
}
const animations: { startTime?: number; cancel: () => void }[] = []
const anime = () => {
  Element.prototype.animate = vi.fn(() => {
    const a = { cancel: vi.fn() }
    animations.push(a)
    return a as never
  })
}
afterEach(() => {
  defais?.()
  defais = undefined
  animations.length = 0
  vi.restoreAllMocks()
})

/** contraste WCAG */
const lum = (hex: string) => {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const v = parseInt(hex.slice(i, i + 2), 16) / 255
    return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4
  }) as [number, number, number]
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}
const contraste = (a: string, b: string) => {
  const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p) as [number, number]
  return (x + 0.05) / (y + 0.05)
}

describe('GlowBadge', () => {
  it("prend l'icone du client dans tous les etats, points compris", () => {
    for (const kind of GLOW_BADGES) {
      const el = monte(() => (
        <GlowBadge kind={kind}>
          <svg data-client width="1.15em" height="1.15em" />
        </GlowBadge>
      )).firstElementChild as HTMLElement
      expect(el.children, kind).toHaveLength(1)
      expect(el.querySelector('[data-client]'), kind).not.toBeNull()
      expect(el.style.height, kind).toBe('18px')
      defais?.()
    }
  })

  it("garde l'anneau propre : pas de lueur autour sans la demander", () => {
    const ombre = (p: { ring?: string; glow?: boolean }) => {
      const el = monte(() => <GlowBadge kind="failed" {...p} />).firstElementChild as HTMLElement
      const s = el.style.boxShadow
      defais?.()
      return s
    }
    expect(ombre({})).toContain('--bloub-glow')
    expect(ombre({ ring: '#121214' })).not.toContain('--bloub-glow')
    // demandee, elle passe sous l'anneau : la premiere ombre est dessus
    const deux = ombre({ ring: '#121214', glow: true })
    expect(deux.indexOf('#121214')).toBeGreaterThan(-1)
    expect(deux.indexOf('#121214')).toBeLessThan(deux.indexOf('--bloub-glow'))
  })

  it('rend chaque etat, avec son signe et sans avertissement de Solid', () => {
    const plainte = vi.spyOn(console, 'warn')
    for (const kind of GLOW_BADGES) {
      const host = monte(() => <GlowBadge kind={kind} size={18} ring="#121214" />)
      expect(host.innerHTML).not.toMatch(/NaN|undefined/)
      expect(host.querySelectorAll('svg')).toHaveLength(glowBadgeGlyph(kind) ? 1 : 0)
      expect(host.querySelectorAll('span > span')).toHaveLength(kind === 'working' ? 3 : 0)
      defais?.()
    }
    expect(plainte).not.toHaveBeenCalled()
  })

  it('laisse autour du signe une marge entiere : sinon il glisse d un pixel dans sa pastille', () => {
    for (const size of [12, 14, 16, 18, 20, 24, 32]) {
      const svg = monte(() => <GlowBadge kind="approval" size={size} />).querySelector('svg')!
      const marge = (size - parseFloat(svg.style.width)) / 2
      expect(marge).toBeGreaterThan(0)
      expect(marge % 1).toBe(0)
      expect(svg.style.height).toBe(svg.style.width)
      defais?.()
    }
  })

  it('prend une longueur CSS pour hauteur', () => {
    const el = monte(() => <GlowBadge kind="question" size="var(--h)" />).firstElementChild as HTMLElement
    expect(el.getAttribute('style')).toContain('min-width: calc(var(--h) * 1)')
    expect(el.innerHTML).not.toContain('NaN')
  })

  it('les points n ont de fond que la couleur de la page', () => {
    const points = (ring?: string) =>
      monte(() => <GlowBadge kind="working" ring={ring} />).firstElementChild as HTMLElement
    expect(points().style.background).toBe('transparent')
    defais?.()
    const el = points('#121214')
    expect(el.style.background).toBe('#121214')
    expect(el.style.boxShadow).toMatch(/^0 0 0 [\d.]+px #121214$/)
  })

  it('un signe se lit sur le milieu de sa pastille, et la rampe s eclaire', () => {
    for (const kind of GLOW_BADGES) {
      const { ramp, ink } = glowBadgeColors(kind)
      expect(lab(ramp[16]!)[0]).toBeGreaterThan(lab(ramp[0]!)[0])
      if (kind === 'count' || glowBadgeGlyph(kind)) expect(contraste(ramp[8]!, ink), kind).toBeGreaterThan(3)
    }
  })

  it('un contenu remplace le signe, et suit son signal', () => {
    const [n, setN] = createSignal(3)
    const host = monte(() => <GlowBadge kind="count">{n()}</GlowBadge>)
    expect(host.textContent).toBe('3')
    setN(12)
    flush()
    expect(host.textContent).toBe('12')
    defais?.()
    expect(monte(() => <GlowBadge kind="failed">!</GlowBadge>).querySelector('svg')).toBeNull()
  })

  it('les points battent ensemble, et s arretent avec `paused`', () => {
    anime()
    const [pause, setPause] = createSignal(false)
    monte(() => [1, 2].map(() => <GlowBadge kind="working" paused={pause()} />))
    expect(animations).toHaveLength(6)
    expect(animations.every((a) => a.startTime === 0)).toBe(true)
    setPause(true)
    flush()
    for (const a of animations) expect(a.cancel).toHaveBeenCalledOnce()
  })

  it('demarre les points quand l etat devient `working`', () => {
    anime()
    const [kind, setKind] = createSignal<'ready' | 'working'>('ready')
    monte(() => <GlowBadge kind={kind()} />)
    expect(animations).toHaveLength(0)
    setKind('working')
    flush()
    expect(animations).toHaveLength(3)
  })

  it('une couleur demandee est celle de la pastille, ou des points', () => {
    expect(glowBadgeColors('count', '#2d8cff').ramp).not.toEqual(glowBadgeColors('count').ramp)
    expect(glowBadgeColors('count', 'nimporte')).toEqual(glowBadgeColors('count'))
    const bleu = glowBadgeColors('working', '#2d8cff')
    expect(new Set(bleu.dots.map(String)).size).toBe(1)
    expect(new Set(glowBadgeColors('working').dots.map(String)).size).toBe(3)
    expect(glowBadgeColors('count').dots).toEqual([])
  })
})

import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { BotEngine } from '../bot/engine'
import { EXPRESSIONS } from '../bot/expressions'
import { RAYON } from '../bot/repere'
import { engineState, lookOf } from '../plush/motion'
import { GLOW_CHARACTERS, GLOW_STATES, glowColors, glowExpression, glowPieces, glowTable } from './appearance'
import { ASSET_URLS } from './assets'
import { CREME, lab } from './couleur'
import { PAUPIERE, PENCHE, SOUFFLE, appuiA, avance, balanceA, paupiereA, poidsDesRobes, regardA, regardFixe, remontee, versRegard, type Acte } from './scene'
import { SURPRISES, surpriseDe } from './surprises'

const dossier = fileURLToPath(new URL('./assets/', import.meta.url))
const HEX = /^#[0-9a-f]{6}$/

describe('les images', () => {
  it('ont chacune leur URL, et aucune ne manque', () => {
    expect(Object.keys(ASSET_URLS).sort()).toEqual(readdirSync(dossier).filter((f) => f.endsWith('.webp')).sort())
    for (const { id } of GLOW_CHARACTERS) {
      for (const { image, box } of glowPieces(id)) {
        expect(existsSync(`${dossier}${image}.webp`), image).toBe(true)
        expect(box.every(Number.isFinite)).toBe(true)
      }
      expect(existsSync(`${dossier}glow-gris-${id}.webp`)).toBe(true)
    }
  })

  it('restent ignorees de notre build, sinon la bibliotheque les incruste', () => {
    const source = readFileSync(new URL('./assets.ts', import.meta.url), 'utf8')
    expect(source.match(/@vite-ignore/g)?.length).toBeGreaterThanOrEqual(Object.keys(ASSET_URLS).length)
  })

  it('tiennent dans le cadre du bot, lueur a part', () => {
    for (const { id } of GLOW_CHARACTERS) {
      for (const { image, box: [x, y, w, h] } of glowPieces(id)) {
        if (/halo/.test(image)) continue
        expect(Math.min(x, y), image).toBeGreaterThan(-165)
        expect(Math.max(x + w, y + h), image).toBeLessThan(165)
      }
    }
  })
})

describe('les couleurs', () => {
  it('par defaut, un personnage porte celle de sa peinture, sans teinture', () => {
    for (const { id, looks } of GLOW_CHARACTERS) {
      expect(glowColors(id).painted).toBe(true)
      expect(glowColors(id, { look: looks[0]!.id })).toEqual(glowColors(id))
      expect(glowColors(id, { look: looks[1]!.id }).painted).toBe(false)
    }
  })

  it('un look passe avant une couleur, et un inconnu ne casse rien', () => {
    const sunset = glowColors('cloud', { look: 'sunset' })
    expect(glowColors('cloud', { look: 'sunset', color: '#00ff00' })).toEqual(sunset)
    expect(glowColors('cloud', { color: 'pas-une-couleur' })).toEqual(glowColors('cloud'))
    expect(glowColors('cloud', { look: 'grape' })).toEqual(glowColors('cloud'))
  })

  it('une rampe va du profond au lumineux, dans toutes les couleurs', () => {
    for (const color of ['#000000', '#ffffff', '#3b93f0', '#ff0000', '#ffff00', 'violet']) {
      const { ramp, glow, eyes } = glowColors('openbot', { color })
      expect(ramp).toHaveLength(17)
      expect([...ramp, glow, eyes].every((c) => HEX.test(c)), color).toBe(true)
      expect(lab(ramp[16]!)[0]).toBeGreaterThan(lab(ramp[0]!)[0])
      expect(glowTable(ramp)).toHaveLength(768)
    }
  })

  it('les yeux se lisent sur chaque look, clairs ou sombres', () => {
    for (const { id, looks, cadre } of GLOW_CHARACTERS) {
      for (const { id: look } of looks) {
        for (const eyes of ['auto', 'dark'] as const) {
          const c = glowColors(id, { look, eyes })
          const fond = lab(c.ramp[Math.round(cadre.oeil)]!)[0]
          expect(Math.abs(lab(c.eyes)[0] - fond), `${id} ${look} ${eyes}`).toBeGreaterThan(0.24)
        }
        expect(glowColors(id, { look, eyes: 'light' }).eyes).toBe(CREME)
      }
    }
  })
})

describe('le visage', () => {
  it('rend le meme objet a chaque appel : le moteur ne glisse que s il change', () => {
    expect(glowExpression('dino', 'colere')).toBe(glowExpression('dino', 'colere'))
  })

  it('garde les deux yeux sur le corps, dans chaque etat et chaque expression', () => {
    for (const { id, cadre, bas } of GLOW_CHARACTERS) {
      const menton = ((bas - cadre.visage[1]) / cadre.visage[2]) * RAYON
      for (const { id: humeur } of EXPRESSIONS) {
        for (const state of GLOW_STATES) {
          const moteur = new BotEngine()
          moteur.setExpression(glowExpression(id, humeur), 0)
          moteur.setLook(lookOf(state), 0)
          moteur.setState(engineState(state), 0)
          for (const t of [0.4, 1, 1.7, 2.6]) {
            const { eyes } = moteur.sample(t)
            const dy = remontee(eyes, menton)
            expect(dy).toBeLessThanOrEqual(0)
            for (const e of eyes) {
              const y = Number(e.matrix.match(/-?[\d.]+(?:e-?\d+)?/g)![5])
              expect(y + dy, `${id} ${humeur} ${state}`).toBeLessThan(menton)
            }
          }
        }
      }
    }
  })

  it('un clignement ne deplace pas le visage remonte', () => {
    const oeil = (open: number) => ({ matrix: `matrix(1,0,0,${open},0,70)`, w: 20, h: 60, open })
    expect(remontee([oeil(0.1)], 80)).toBeCloseTo(remontee([oeil(1)], 80))
    expect(remontee([oeil(1)], 80)).toBeLessThan(0)
    expect(remontee([oeil(1)], 200)).toBe(0)
  })

  it('change de couleur paupieres closes', () => {
    const blanc = { trait: 'oeil', couleur: '#ffffff' } as const
    const noir = { trait: 'oeil', couleur: '#000000' } as const
    const p = versRegard(regardFixe(blanc), noir, 10)
    expect(regardA(p, 10 + PAUPIERE * 0.49)).toBe(blanc)
    expect(regardA(p, 10 + PAUPIERE * 0.51)).toBe(noir)
    expect(paupiereA(p, 10 + PAUPIERE / 2)).toBeLessThan(0.05)
    expect(paupiereA(p, 10 + PAUPIERE)).toBeCloseTo(1)
    expect(versRegard(p, noir, 10.05)).toBe(p)
  })
})

describe('les surprises', () => {
  it('chaque partie de chaque personnage a la sienne', () => {
    for (const { id } of GLOW_CHARACTERS) {
      expect(surpriseDe(id, 'body'), id).toBeDefined()
      expect(surpriseDe(id, 'hat'), id).toBeDefined()
    }
    expect(new Set(SURPRISES.map((s) => s.id)).size).toBe(SURPRISES.length)
  })

  it('une robe arrive de rien et repart a rien', () => {
    for (const s of SURPRISES.filter((x) => x.tint)) {
      const acte: Acte = { s, at: 0, calme: false, images: () => null, robes: () => [] }
      const n = s.walk ? 4 : 1
      for (const t of [0, s.d]) {
        expect(Math.max(...poidsDesRobes(acte, t, n)), `${s.id} a ${t}`).toBeLessThan(0.02)
      }
      for (let t = 0; t <= s.d; t += 0.05) {
        for (const p of poidsDesRobes(acte, t, n)) expect(p >= 0 && p <= 1).toBe(true)
      }
    }
  })

  it('un corps efface revient toujours', () => {
    for (const s of SURPRISES.filter((x) => x.fade)) {
      expect(s.fade!(0, s.d), s.id).toBe(1)
      expect(s.fade!(s.d, s.d), s.id).toBe(1)
    }
  })

  it('en mouvements reduits, une image fixe qui se fond', () => {
    const s = SURPRISES[0]!
    const acte: Acte = { s, at: 0, calme: true, images: () => null, robes: () => [] }
    expect(avance(acte, 0.5).u).toBe(avance(acte, 1).u)
    expect(avance(acte, 0).fondu).toBe(0)
    expect(avance(acte, s.d).fondu).toBe(0)
  })

  it('le corps se balance un peu, a aire constante, et part du repos', () => {
    expect(balanceA(0)).toEqual({ angle: 0, sx: 1, sy: 1 })
    let angle = 0
    let large = 0
    for (let t = 0; t < 60; t += 0.05) {
      const b = balanceA(t)
      expect(Math.abs(b.sx * b.sy - 1)).toBeLessThan(2e-4)
      angle = Math.max(angle, Math.abs(b.angle))
      large = Math.max(large, b.sx - 1)
      const nul = balanceA(t, 0)
      expect(Math.abs(nul.angle) + nul.sx + nul.sy).toBe(2)
    }
    expect(angle).toBeCloseTo(PENCHE.degres, 2)
    expect(large).toBeCloseTo(SOUFFLE.part, 3)
  })

  it('un appui se rend sans jamais depasser', () => {
    let avant = 1
    for (let t = 0.07; t < 0.7; t += 0.01) {
      const k = appuiA(t)
      expect(k).toBeGreaterThanOrEqual(0)
      expect(k).toBeLessThanOrEqual(avant)
      avant = k
    }
    expect(appuiA(-1)).toBe(0)
    expect(appuiA(Infinity)).toBe(0)
  })
})

import { EXPRESSION_BY_ID, type BotExpression, type ExpressionId } from '../bot/expressions.js'
import { OPENBOT_EXPRESSION } from '../openbot/appearance.js'
import { GLOW_CHARACTER_BY_ID, type GlowCharacterId } from './catalogue.js'

/*
 * Les visages, sans DOM. Un personnage peint a deux grands yeux droits, tournes de son cote :
 * c'est son visage au repos. Une expression du catalogue garde ce qu'elle dit (tailles,
 * ecart, regard, inclinaison), agrandie a cette echelle. Deux expressions se dessinent en
 * arcs, comme sur les personnages de reference : `heureux` et `somnolent`.
 */

/** l'oeil dessine : la gelule du moteur, un arc joyeux ou endormi, ou un coeur (surprise) */
export type Trait = 'oeil' | 'joie' | 'sommeil' | 'coeur'
export type Humeur = ExpressionId | 'coeur'

/** les humeurs qui gardent les yeux du repos : le trait dit tout */
const DROITES = new Set<Humeur>(['neutre', 'heureux', 'somnolent', 'coeur'])

export const traitDe = (humeur: Humeur): Trait =>
  humeur === 'heureux' ? 'joie' : humeur === 'somnolent' ? 'sommeil' : humeur === 'coeur' ? 'coeur' : 'oeil'

const faces = new Map<string, BotExpression>()

/** Le visage d'un personnage dans une humeur. Le meme objet a chaque appel : le moteur ne glisse que s'il change. */
export function visage(personnage: GlowCharacterId, humeur: Humeur): BotExpression {
  const clef = `${personnage}|${humeur}`
  let face = faces.get(clef)
  if (!face) {
    face = creeVisage(personnage, humeur)
    faces.set(clef, face)
  }
  return face
}

function creeVisage(personnage: GlowCharacterId, humeur: Humeur): BotExpression {
  const { sens } = GLOW_CHARACTER_BY_ID.get(personnage)!
  const openbot = personnage === 'openbot'
  const source = EXPRESSION_BY_ID.get(humeur as ExpressionId)
  if (DROITES.has(humeur) || !source) {
    // deux coeurs sont plus larges que deux gelules : droits, et ecartes pour ne pas se toucher
    const coeur = humeur === 'coeur'
    if (openbot && !coeur) return { ...OPENBOT_EXPRESSION, gaze: { yaw: 6, pitch: 8, roll: -4 } }
    const oeil = { w: 0.27, h: 0.5, open: 1, tilt: coeur ? 0 : sens > 0 ? 16 : 3 }
    return {
      id: 'neutre',
      gaze: { yaw: 15 * sens, pitch: 13, roll: sens > 0 ? -5 : 7 },
      split: coeur ? 20 : 17,
      eyes: [oeil, { ...oeil }]
    }
  }
  // la marque d'OpenBot est plus large que ses yeux du catalogue : plus agrandie, et plafonnee
  const [gain, max] = openbot ? [2.1, 0.8] : [1.35, Infinity]
  const oeil = (i: 0 | 1) => {
    const eye = source.eyes[i]
    return { ...eye, w: Math.min(max, eye.w * gain), h: Math.min(max, eye.h * gain) }
  }
  return {
    ...source,
    gaze: { yaw: source.gaze.yaw + 8 * sens, pitch: source.gaze.pitch + 4, roll: source.gaze.roll - 4 * sens },
    split: source.split * 1.15,
    eyes: [oeil(0), oeil(1)]
  }
}

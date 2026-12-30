/*
 * `@norbert_bodziony/bloub/glow/appearance` : tout ce qu'il faut pour poser un personnage
 * lumineux ailleurs que dans un navigateur (React Native, une image rendue sur un serveur),
 * sans DOM ni Solid. Les images sont nommees sans extension ; elles sont dans
 * `dist/package/assets/`, en `.webp`.
 */
import type { BotExpression, ExpressionId } from '../bot/expressions.js'
import { COLOR_BY_ID } from '../bot/skins.js'
import {
  DEFAULT_GLOW_CHARACTER,
  GLOW_CHARACTER_BY_ID,
  type GlowCharacterId,
  type GlowLookId
} from './catalogue.js'
import { couleurDeLueur, couleurDesYeux, eclaircie, rampeDe, rampeDeTrois, type GlowEyes, type Rampe } from './couleur.js'
import { visage } from './visage.js'

export {
  DEFAULT_GLOW_CHARACTER,
  GLOW_CHARACTERS,
  GLOW_CHARACTER_BY_ID,
  GLOW_STATES,
  type GlowCharacter,
  type GlowCharacterId,
  type GlowLook,
  type GlowLookId,
  type GlowState
} from './catalogue.js'
export { table as glowTable, type GlowEyes } from './couleur.js'
export {
  GLOW_BADGES,
  glowBadgeColors,
  glowBadgeGlyph,
  type GlowBadgeColors,
  type GlowBadgeGlyph,
  type GlowBadgeKind
} from './badge.js'

export interface GlowColorOptions {
  /** un look du personnage ; prioritaire sur `color` */
  look?: GlowLookId
  /** un id du personnaliseur ou `#rrggbb` */
  color?: string
  eyes?: GlowEyes
}

export interface GlowColors {
  /** 17 couleurs `#rrggbb`, du haut du corps vers sa base : la valeur de gris de `glow-gris-*` indexe dedans */
  ramp: Rampe
  /** le corps est celui de la peinture : `glow-corps-*` se pose tel quel, sans teinture */
  painted: boolean
  eyes: string
  /** la teinte du halo (`glow-halo-*`, un masque blanc) */
  glow: string
  /** une seule couleur pour dire le personnage : le milieu du corps */
  ink: string
}

/** Les couleurs d'un personnage. Un look ou une couleur inconnus laissent ceux de la peinture. */
export function glowColors(character: GlowCharacterId, options: GlowColorOptions = {}): GlowColors {
  const { cadre, looks } = GLOW_CHARACTER_BY_ID.get(character) ?? GLOW_CHARACTER_BY_ID.get(DEFAULT_GLOW_CHARACTER)!
  const yeux = options.eyes ?? 'auto'
  const rang = options.look ? looks.findIndex((l) => l.id === options.look) : -1
  const demandee = options.color ?? ''
  const hex = COLOR_BY_ID.get(demandee)?.hex ?? (/^#[0-9a-f]{6}$/i.test(demandee) ? demandee : null)
  const base = rang > 0 ? rampeDeTrois(looks[rang]!.colors) : rang < 0 && hex ? rampeDe(hex) : cadre.rampe
  const ramp = yeux === 'dark' ? eclaircie(base, cadre.oeil) : base
  return {
    ramp,
    painted: ramp === cadre.rampe,
    eyes: couleurDesYeux(ramp, yeux),
    glow: couleurDeLueur(ramp),
    ink: ramp[8]!
  }
}

/** Le visage d'un personnage, au repos ou dans une expression du catalogue. */
export const glowExpression = (character: GlowCharacterId, id: ExpressionId = 'neutre'): BotExpression =>
  visage(character, id)

export interface GlowPiece {
  /** le nom de l'image, sans extension */
  image: string
  /** x, y, largeur, hauteur dans le repere du moteur : le carre de -158 a 158 */
  box: readonly [number, number, number, number]
}

/** Les images d'un personnage, de l'arriere vers l'avant ; les yeux se posent apres `corps`. */
export function glowPieces(character: GlowCharacterId): GlowPiece[] {
  const { id, cadre, pose, chapeauDevant } = GLOW_CHARACTER_BY_ID.get(character)!
  const piece = (sorte: 'halo' | 'fond' | 'chapeau' | 'corps' | 'lisere'): GlowPiece => {
    const [x, y, w, h] = cadre[sorte]!
    const { s } = pose
    return { image: `glow-${sorte}-${id}`, box: [(x - pose.x) * s, (y - pose.y) * s, w * s, h * s] }
  }
  return [
    piece('halo'),
    ...(cadre.fond ? [piece('fond')] : []),
    ...(cadre.chapeau && !chapeauDevant ? [piece('chapeau')] : []),
    piece('corps'),
    ...(cadre.chapeau && chapeauDevant ? [piece('chapeau')] : []),
    piece('lisere')
  ]
}

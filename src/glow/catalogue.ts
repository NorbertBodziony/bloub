import { CADRES, type Cadre } from './cadres.js'
import type { PlushState } from '../plush/catalogue.js'

/*
 * Les personnages lumineux : des corps peints a l'aerographe, dans le style de @fffabs et avec
 * son accord (`docs/glow.md`). Chaque personnage est fait de quelques images posees dans UN
 * cadre commun de 1254 px, celui de la peinture (`cadres.ts`, genere) ; `pose` place ce cadre
 * dans celui du moteur. L'accessoire, s'il y en a un, est colle au corps : il ne bouge jamais seul.
 */
export type GlowCharacterId = keyof typeof CADRES

/** Les memes etats que la peluche, donc les memes que ceux d'un avatar d'application. */
export type GlowState = PlushState
export const GLOW_STATES: readonly GlowState[] = ['idle', 'wink', 'wide', 'thinking', 'notify', 'asleep', 'failed']

type Trois = readonly [string, string, string]

/**
 * Les couleurs ou chaque personnage est le mieux, choisies contre son propre accessoire :
 * profond, milieu, lumineux. La premiere de chaque liste est celle des images ; sa rampe
 * complete est dans `tools/glow/cadres.json`, donc sans triplet ici.
 */
const LOOKS = {
  openbot: {
    violet: null,
    ocean: ['#0b2a8f', '#1f6bff', '#5fd8ff'],
    rose: ['#7a0a4a', '#e8368f', '#ffa3c0'],
    lagoon: ['#043f46', '#0b9c93', '#6ff0cf'],
    ink: ['#0d0d1a', '#2b2b45', '#7a78a8']
  },
  mushroom: {
    coral: null,
    cream: ['#d99a63', '#f5d3a3', '#fff0c9'],
    mint: ['#1f8f74', '#7fdcb5', '#dcf7c0'],
    lilac: ['#6a4bc4', '#b79af2', '#f3c6f2'],
    sky: ['#2f7fd0', '#8cc8f7', '#d3f3f5']
  },
  cloud: {
    blue: null,
    sunset: ['#5a1f8f', '#e0518f', '#ffb27a'],
    dusk: ['#1a1650', '#4a3fc0', '#c08cf5'],
    candy: ['#c23a8a', '#f58cc0', '#ffd6e0'],
    storm: ['#2b3548', '#66788f', '#c3d3df']
  },
  octopus: {
    teal: null,
    grape: ['#2d0c6e', '#7a35e8', '#d98bff'],
    'deep-sea': ['#081a5c', '#1f5eff', '#5fd0ff'],
    berry: ['#5a0838', '#d42a7a', '#ff9db0'],
    ink: ['#0e1020', '#30344f', '#8a90b8']
  },
  dino: {
    green: null,
    lagoon: ['#04464e', '#0fa3a0', '#7df0d0'],
    sky: ['#0d3aa0', '#2d8cff', '#86e6ff'],
    grape: ['#2f1080', '#7b4bf0', '#c9a0ff'],
    sunny: ['#c25a00', '#f7b500', '#ffee6a']
  },
  moon: {
    ember: null,
    cheese: ['#d08a00', '#ffd23a', '#fff3a0'],
    silver: ['#4e5a70', '#a9b6c9', '#eef3f7'],
    'blood-moon': ['#4a0612', '#c4213a', '#ff8a5a'],
    mint: ['#0a5f58', '#2cc4a0', '#c0f7c0']
  },
  star: {
    gold: null,
    candy: ['#b3165f', '#ff5fa8', '#ffc4de'],
    mint: ['#0c7a66', '#2fd1a0', '#c8f8c4'],
    night: ['#141f7a', '#3f6bff', '#9fd6ff'],
    lilac: ['#5a35c0', '#a784f7', '#ecc4ff']
  },
  king: {
    plum: null,
    ruby: ['#5c0420', '#d61a45', '#ff8f7a'],
    royal: ['#0b1d78', '#2a5bff', '#7fc8ff'],
    emerald: ['#04453a', '#0c9f6c', '#8bf0a8'],
    ink: ['#101020', '#333552', '#8f90bd']
  },
  flame: {
    fire: null,
    gas: ['#10209c', '#1f7bff', '#7cf0ff'],
    witch: ['#0a5a34', '#23c257', '#d8fb6a'],
    violet: ['#3b0f96', '#9340f5', '#f3a0ff'],
    ember: ['#2a0a0e', '#a3201c', '#ff8a3a']
  },
  drop: {
    water: null,
    honey: ['#a84800', '#f79a00', '#ffe27a'],
    berry: ['#5c0a4c', '#d3308c', '#ffaccc'],
    lagoon: ['#04504e', '#0fae98', '#a0f7cc'],
    grape: ['#2c0f86', '#7a48f0', '#d0a8ff']
  },
  ghost: {
    teal: null,
    mist: ['#6f7ba6', '#b9c6e6', '#f2f5fc'],
    lavender: ['#4a35a8', '#9a86f2', '#e0d0ff'],
    lime: ['#1f6b1a', '#6cc82f', '#e4f98a'],
    midnight: ['#0b1038', '#2c3a96', '#8fa4f5']
  },
  cat: {
    night: null,
    ginger: ['#a83a08', '#f58220', '#ffd08a'],
    rose: ['#8a1450', '#ee4f94', '#ffc0d4'],
    smoke: ['#23262f', '#5c6373', '#b8c0cc'],
    jade: ['#06504a', '#16a588', '#96efc4']
  },
  bunny: {
    rose: null,
    sky: ['#1a5ac0', '#5aa8fa', '#cdeefc'],
    lilac: ['#5a38b8', '#a688f0', '#ecd0fa'],
    mint: ['#127a66', '#4fcfa4', '#d2f8d0'],
    cocoa: ['#4a2018', '#a0583a', '#eab48a']
  },
  frog: {
    green: null,
    lagoon: ['#044a56', '#0ca5a8', '#86f2dc'],
    blue: ['#0c2c9c', '#2a78ff', '#84e0ff'],
    mango: ['#b84a00', '#fa9c08', '#ffe66e'],
    violet: ['#34128c', '#8248ee', '#d6a4ff']
  },
  planet: {
    cosmos: null,
    earth: ['#0a2f9a', '#1c8af0', '#66efc0'],
    mars: ['#6a1408', '#d8431c', '#ff9f62'],
    ice: ['#1b5a96', '#58b8ea', '#d8f7fb'],
    jungle: ['#04503c', '#14a566', '#a8f07a']
  },
  sprout: {
    terracotta: null,
    beet: ['#5a0640', '#c4206e', '#ff96b4'],
    sky: ['#10389c', '#2478f0', '#9adfff'],
    plum: ['#331070', '#7c3fdc', '#cfa0fa'],
    lemon: ['#c77c00', '#f9cb1c', '#fff39a']
  },
  heart: {
    red: null,
    blush: ['#c84878', '#f893b2', '#ffdce4'],
    violet: ['#3c1090', '#8e44f2', '#e8a4ff'],
    ocean: ['#0a2c98', '#1f7dff', '#74e4ff'],
    peach: ['#c84420', '#ff8f5e', '#ffdba4']
  },
  crystal: {
    sapphire: null,
    ruby: ['#5a0426', '#dc1c50', '#ff9a9a'],
    emerald: ['#034a38', '#0ca872', '#9cf5b0'],
    amethyst: ['#370f84', '#8b40ea', '#e6a6ff'],
    topaz: ['#a44c00', '#f7a50c', '#ffec8c']
  },
  flower: {
    poppy: null,
    daisy: ['#c98a10', '#ffd348', '#fff5b4'],
    bluebell: ['#2430b0', '#5c7cff', '#b8d4ff'],
    violet: ['#451a9e', '#9654ee', '#ecb0ff'],
    mint: ['#0c6e62', '#34c49c', '#c4f7c8']
  },
  bolt: {
    electric: null,
    steel: ['#0d1016', '#566981', '#aed6fd'],
    violet: ['#32108e', '#7e42f4', '#d49cff'],
    magenta: ['#640650', '#d8249c', '#ff9cd0'],
    teal: ['#04484e', '#0a9e9c', '#74f0d4']
  },
  wizard: {
    jade: null,
    moss: ['#2c5410', '#74ae24', '#e0f27a'],
    frost: ['#1c5c9c', '#62b4ee', '#dcf6fc'],
    apricot: ['#b84a1c', '#fa9a5a', '#ffe0ac'],
    rose: ['#8c1450', '#ee5a96', '#ffc6d6']
  },
  cactus: {
    green: null,
    teal: ['#04484c', '#0c9c94', '#84f0d0'],
    dusk: ['#1c1c70', '#5150d8', '#b4a8ff'],
    lime: ['#4c7a08', '#a4d41c', '#f2fb84'],
    sand: ['#a4642c', '#e2ae66', '#fae6b0']
  },
  cowboy: {
    sunset: null,
    prairie: ['#0f5428', '#3aa840', '#d0ee74'],
    denim: ['#10285c', '#2f62b8', '#98c4f0'],
    cream: ['#c08a50', '#f0cc98', '#fff2d4'],
    plum: ['#3c0c54', '#9430b4', '#f0a0ea']
  },
  pumpkin: {
    orange: null,
    ghostly: ['#a8a49c', '#e2ddd0', '#fffaf0'],
    midnight: ['#0e1034', '#34388c', '#9298ec'],
    witch: ['#2f0f7c', '#7c3ce4', '#d49cff'],
    crimson: ['#58060c', '#c81c24', '#ff8c62']
  }
} as const satisfies Record<GlowCharacterId, Record<string, Trois | null>>

/** Les looks d'un personnage, ou de tous. */
export type GlowLookId<C extends GlowCharacterId = GlowCharacterId> = {
  [K in C]: keyof (typeof LOOKS)[K]
}[C] & string

export interface GlowLook {
  id: GlowLookId
  /** profond, milieu, lumineux : de quoi peindre une pastille de choix */
  colors: Trois
}

export interface GlowCharacter {
  id: GlowCharacterId
  /** le premier est celui de la peinture, porte par defaut */
  looks: readonly GlowLook[]
  /** le cote ou va son regard au repos */
  sens: 1 | -1
  /** l'accessoire passe devant le corps et les yeux ; sinon le corps le recouvre */
  chapeauDevant: boolean
  /** le menton, dans le cadre de la peinture : les yeux restent au-dessus. Le bas du corps, sauf l'anneau de `planet` */
  bas: number
  /** l'echelle du cadre de la peinture dans celui du moteur, et le point de ce cadre pose au centre */
  pose: { s: number; x: number; y: number }
  /**
   * La place des trois points de `thinking`, en unites de rayon, la ou l'accessoire laisse du
   * vide ; les « z » et le regard qui reflechit vont du meme cote.
   */
  points: readonly [number, number]
  /** la pastille de `notify`, sur le bord du corps, dans le cadre de la peinture */
  pastille: readonly [number, number]
  cadre: Cadre
}

type Reglage = Pick<GlowCharacter, 'sens' | 'chapeauDevant' | 'bas' | 'pose' | 'points' | 'pastille'>

/* Les places sont CHOISIES, jugees a l'image : corps et accessoire tiennent dans le cadre du moteur. */
const REGLAGES: Record<GlowCharacterId, Reglage> = {
  openbot: { sens: 1, chapeauDevant: false, bas: 1134, pose: { s: 0.25, x: 626, y: 619 }, points: [-0.62, -1.02], pastille: [1010, 420] },
  mushroom: { sens: -1, chapeauDevant: true, bas: 1181, pose: { s: 0.22, x: 620, y: 646 }, points: [0.95, -1.25], pastille: [1090, 350] },
  cloud: { sens: -1, chapeauDevant: false, bas: 1037, pose: { s: 0.25, x: 626, y: 647 }, points: [-0.75, -1.05], pastille: [1090, 500] },
  octopus: { sens: 1, chapeauDevant: true, bas: 1198, pose: { s: 0.233, x: 617, y: 644 }, points: [0.98, -1.25], pastille: [950, 270] },
  dino: { sens: 1, chapeauDevant: false, bas: 1187, pose: { s: 0.233, x: 600, y: 633 }, points: [0.98, -1.2], pastille: [930, 400] },
  moon: { sens: -1, chapeauDevant: true, bas: 1123, pose: { s: 0.235, x: 640, y: 612 }, points: [-0.9, -1.15], pastille: [215, 520] },
  star: { sens: 1, chapeauDevant: false, bas: 1104, pose: { s: 0.25, x: 620, y: 619 }, points: [-0.88, -1.02], pastille: [907, 436] },
  king: { sens: 1, chapeauDevant: true, bas: 1200, pose: { s: 0.22, x: 624, y: 592 }, points: [-0.85, -1.08], pastille: [289, 472] },
  flame: { sens: -1, chapeauDevant: false, bas: 1113, pose: { s: 0.25, x: 627, y: 634 }, points: [1.12, -1.05], pastille: [937, 485] },
  drop: { sens: -1, chapeauDevant: false, bas: 1145, pose: { s: 0.25, x: 626, y: 630 }, points: [-0.8, -1.02], pastille: [951, 492] },
  ghost: { sens: 1, chapeauDevant: true, bas: 1189, pose: { s: 0.232, x: 626, y: 622 }, points: [-0.85, -1.08], pastille: [337, 430] },
  cat: { sens: -1, chapeauDevant: true, bas: 1129, pose: { s: 0.25, x: 627, y: 638 }, points: [-0.15, -1.42], pastille: [150, 520] },
  bunny: { sens: 1, chapeauDevant: true, bas: 1164, pose: { s: 0.25, x: 606, y: 646 }, points: [0.5, -1.32], pastille: [899, 601] },
  frog: { sens: -1, chapeauDevant: true, bas: 1128, pose: { s: 0.249, x: 627, y: 644 }, points: [0.9, -1.25], pastille: [1022, 383] },
  planet: { sens: 1, chapeauDevant: true, bas: 835, pose: { s: 0.245, x: 628, y: 654 }, points: [1.14, -1.08], pastille: [936, 322] },
  sprout: { sens: 1, chapeauDevant: true, bas: 1203, pose: { s: 0.234, x: 617, y: 640 }, points: [1.1, -1], pastille: [899, 638] },
  heart: { sens: -1, chapeauDevant: false, bas: 1091, pose: { s: 0.25, x: 622, y: 632 }, points: [-0.72, -1.22], pastille: [1056, 315] },
  crystal: { sens: -1, chapeauDevant: false, bas: 1178, pose: { s: 0.243, x: 622, y: 637 }, points: [1.08, -1.2], pastille: [966, 328] },
  flower: { sens: 1, chapeauDevant: false, bas: 1194, pose: { s: 0.237, x: 624, y: 638 }, points: [1, -1.18], pastille: [993, 307] },
  bolt: { sens: -1, chapeauDevant: true, bas: 1122, pose: { s: 0.25, x: 626, y: 612 }, points: [-0.75, -1.15], pastille: [247, 391] },
  wizard: { sens: 1, chapeauDevant: true, bas: 1205, pose: { s: 0.23, x: 628, y: 632 }, points: [-0.95, -1], pastille: [960, 720] },
  cactus: { sens: 1, chapeauDevant: true, bas: 1196, pose: { s: 0.23, x: 626, y: 624 }, points: [-0.9, -0.98], pastille: [1059, 393] },
  cowboy: { sens: -1, chapeauDevant: true, bas: 1197, pose: { s: 0.234, x: 620, y: 635 }, points: [-1.1, -1.2], pastille: [1005, 640] },
  pumpkin: { sens: -1, chapeauDevant: true, bas: 1100, pose: { s: 0.25, x: 622, y: 626 }, points: [-1, -1.1], pastille: [981, 427] }
}

export const GLOW_CHARACTERS: readonly GlowCharacter[] = (Object.keys(CADRES) as GlowCharacterId[]).map((id) => {
  const cadre: Cadre = CADRES[id]
  const peinture: Trois = [cadre.rampe[1]!, cadre.rampe[8]!, cadre.rampe[15]!]
  const looks = Object.entries(LOOKS[id]).map(([look, colors]) => ({
    id: look as GlowLookId,
    colors: (colors as Trois | null) ?? peinture
  }))
  return { id, looks, cadre, ...REGLAGES[id] }
})

export const GLOW_CHARACTER_BY_ID: ReadonlyMap<string, GlowCharacter> = new Map(GLOW_CHARACTERS.map((c) => [c.id, c]))
export const DEFAULT_GLOW_CHARACTER: GlowCharacterId = 'openbot'

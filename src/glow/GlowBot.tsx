import { createEffect, createMemo, createSignal, onCleanup, untrack } from 'solid-js'
import type { JSX } from '@solidjs/web'
import BloubBot, { type BloubBotRef, type BotLayerContext } from '../components/BloubBot.js'
import type { Block } from '../bot/cycles.js'
import { NOTIF_BLUE } from '../bot/decor.js'
import { BotEngine, type Look } from '../bot/engine.js'
import type { BotExpression, ExpressionId } from '../bot/expressions.js'
import { DEMI_VIEWBOX } from '../bot/repere.js'
import type { GazeScript } from '../ui/gaze.js'
import {
  EMERGE,
  NO_DOTS,
  SHAKE,
  dotsToggle,
  engineState,
  enter,
  lookOf,
  morphOf,
  type DotsTrack
} from '../plush/motion.js'
import { DUREE, rendu as etapeA } from '../plush/transition.js'
import { glowColors, type GlowColors } from './appearance.js'
import { ASSET_URLS } from './assets.js'
import {
  DEFAULT_GLOW_CHARACTER,
  GLOW_CHARACTER_BY_ID,
  type GlowCharacterId,
  type GlowLookId,
  type GlowState
} from './catalogue.js'
import { boule, rampeDe, type GlowEyes } from './couleur.js'
import { charge, corpsTeint, peintEn, silhouette, type Silhouette } from './images.js'
import GlowLayer from './layer.js'
import { mouvementReduit } from './calme.js'
import {
  APPUI_DUREE,
  PAUPIERE,
  regardFixe,
  versRegard,
  type Acte,
  type GlowPassage,
  type Habit,
  type ImagesScene,
  type Regard
} from './scene.js'
import { SURPRISES, surpriseDe, type GlowPart, type Surprise, type SurpriseId } from './surprises.js'
import { traitDe, visage, type Humeur } from './visage.js'

export const GLOW_TRANSITIONS = ['flip', 'pop', 'cut'] as const
/** Comment un personnage en remplace un autre ; une couleur, elle, se fond toujours (sauf `cut`). */
export type GlowTransition = (typeof GLOW_TRANSITIONS)[number]

export interface GlowBotRef extends BloubBotRef {
  /** Un clic, sans pointeur : l'appui et la surprise de cette partie. Pour un bouton au clavier. */
  poke(part?: GlowPart): void
  /** Joue une surprise du personnage a l'ecran ; `false` si elle n'est pas a lui ou court deja. */
  play(id: SurpriseId): boolean
}

export interface GlowBotProps {
  character?: GlowCharacterId
  /** une des couleurs ou le personnage est le mieux (`GLOW_CHARACTERS`) ; prioritaire sur `color` */
  look?: GlowLookId
  /** un id du personnaliseur ou `#rrggbb` */
  color?: string
  /** la couleur des yeux : `auto` les assombrit sur un corps pale */
  eyes?: GlowEyes
  /** la lueur autour du contour, allumee par defaut ; un nombre en regle la force, `false` l'eteint */
  glow?: boolean | number
  /** une lueur plus courte, qui tient dans le carre du bot : dans une liste, aucun parent ne la coupe */
  glowFit?: boolean
  /**
   * Le leger balancement du corps, eteint par defaut ; un nombre en regle la force. Un bot fige
   * (`frozenAt`) se tient droit.
   */
  motion?: boolean | number
  /** `asleep` et `failed` imposent leur visage ; `wink`, `wide` et `notify` ont le leur, mesure */
  state?: GlowState
  /** Le visage au repos. Un id est mis a l'echelle du personnage ; un objet est pris tel quel. */
  expression?: ExpressionId | BotExpression
  transition?: GlowTransition
  /** agrandit les yeux et leur ecart, pour les petites tailles */
  eyeScale?: number
  /** un clic sur le corps ou l'accessoire joue une surprise. Un avatar pose dans un bouton n'en veut pas. */
  surprises?: boolean
  onSurprise?: (id: SurpriseId) => void
  size?: number
  fps?: number
  autoPause?: boolean
  paused?: boolean
  frozenAt?: number
  follow?: boolean
  initialPhase?: number
  /** ou poser les trois points de `thinking` en HTML (cf. `PlushBot`) */
  dotsHost?: HTMLElement | undefined
  /** un prefixe d'URL, si le bundler n'a pas emis les images du paquet */
  assetBase?: string
  ariaLabel?: string
  class?: string
  style?: JSX.CSSProperties | string
  ref?: (value: GlowBotRef) => void
}

const BLOC = 2.4
/** trop de clics : autant, dans ce delai */
const RAGE = { clics: 4, delai: 2.2, duree: 1.8 }

/**
 * Un personnage lumineux : `BloubBot` avec le rendu peint branche dans `layer`. Le moteur, les
 * yeux et le clignement sont les siens ; cette enveloppe traduit les props, prepare les
 * images et date ce qui passe (couleur, personnage, regard, clics).
 */
export default function GlowBot(props: GlowBotProps) {
  const href = (file: string) => (props.assetBase ? `${props.assetBase}${file}` : (ASSET_URLS[file] ?? ''))
  const state = () => props.state ?? 'idle'
  const transition = () => props.transition ?? 'flip'
  const fige = () => props.frozenAt !== undefined
  let context: BotLayerContext | null = null
  let vivant = true
  onCleanup(() => {
    vivant = false
  })

  /* --- le corps ------------------------------------------------------------ */

  /** `teinte` : l'image grise a passer dans la rampe ; sinon `url` se pose telle quelle */
  const source = (perso: GlowCharacterId, couleurs: GlowColors) => ({
    url: href(`glow-${couleurs.painted ? 'corps' : 'gris'}-${perso}.webp`),
    teinte: !couleurs.painted
  })
  const prepare = (perso: GlowCharacterId, couleurs: GlowColors): Promise<string> => {
    const { url, teinte } = source(perso, couleurs)
    if (!teinte) return charge(url).then(() => url, () => url)
    // une teinture ratee laisse le personnage dans sa couleur de peinture, jamais absent
    return corpsTeint(url, couleurs.ramp).then(
      async (data) => {
        await charge(data).catch(() => {})
        return data
      },
      () => href(`glow-corps-${perso}.webp`)
    )
  }

  const demande = createMemo<Habit>(() => {
    const perso =
      GLOW_CHARACTER_BY_ID.get(props.character ?? DEFAULT_GLOW_CHARACTER) ??
      GLOW_CHARACTER_BY_ID.get(DEFAULT_GLOW_CHARACTER)!
    const couleurs = glowColors(perso.id, {
      ...(props.look ? { look: props.look } : {}),
      ...(props.color ? { color: props.color } : {}),
      ...(props.eyes ? { eyes: props.eyes } : {})
    })
    const { url, teinte } = source(perso.id, couleurs)
    return { clef: `${url}|${teinte ? couleurs.ramp.join('') : ''}`, perso, corps: teinte ? null : url, couleurs }
  })

  // la couleur de la peinture est une image toute prete : elle s'affiche des le rendu serveur
  const premier = untrack(demande)
  const [passage, setPassage] = createSignal<GlowPassage>({
    avant: premier,
    apres: premier,
    debut: -Infinity,
    fondu: false
  })
  const [bascule, setBascule] = createSignal(true)
  /** un corps arrive pendant une transition : il attend qu'elle finisse, le dernier gagne */
  let attente: Habit | null = null
  let enCours = false

  function arrive(habit: Habit) {
    const p = untrack(passage)
    if (p.apres.clef === habit.clef) {
      attente = null
      setPassage({ ...p, avant: p.avant.clef === habit.clef ? habit : p.avant, apres: habit })
      return
    }
    const passe = untrack(transition)
    if (enCours && passe !== 'cut') {
      attente = habit
      return
    }
    attente = null
    if (p.apres.perso !== habit.perso) finitActes()
    if (!context || untrack(fige) || p.apres.corps === null || passe === 'cut') {
      enCours = false
      setPassage({ avant: habit, apres: habit, debut: -Infinity, fondu: false })
      setBascule(true)
      return
    }
    const fondu = p.apres.perso === habit.perso
    enCours = true
    context.hold(DUREE[fondu ? 'dissolve' : passe])
    setPassage({ avant: p.apres, apres: habit, debut: context.clock(), fondu })
    setBascule(etapeA(fondu ? 'dissolve' : passe, 0).bascule)
  }
  function etape(step: { bascule: boolean; fini: boolean }) {
    setBascule(step.bascule)
    if (!step.fini) return
    enCours = false
    if (attente) arrive(attente)
  }

  let jeton = 0
  createEffect(demande, (d) => {
    const n = ++jeton
    // le meme corps, d'autres yeux : rien a charger
    if (untrack(passage).apres.clef === d.clef && untrack(passage).apres.corps !== null) {
      arrive({ ...d, corps: untrack(passage).apres.corps })
      return
    }
    if (typeof document === 'undefined') return
    const { id, cadre } = d.perso
    // le personnage entier avant de l'echanger : un chapeau en retard se verrait
    const pieces = ['lisere', ...(['chapeau', 'fond'] as const).filter((k) => cadre[k])]
    const autour = untrack(() => (passage().apres.perso === d.perso ? [] : pieces.map((k) => href(`glow-${k}-${id}.webp`))))
    void Promise.all([untrack(() => prepare(id, d.couleurs)), ...autour.map((u) => charge(u).catch(() => null))]).then(
      ([corps]) => {
        if (vivant && n === jeton) arrive({ ...d, corps: corps as string })
      }
    )
  })

  const montre = createMemo(() => (bascule() ? passage().apres : passage().avant))
  const personnage = createMemo(() => montre().perso)
  const cote = () => (personnage().points[0] < 0 ? -1 : 1)

  /* --- le visage ----------------------------------------------------------- */

  /** l'humeur d'une surprise, le temps qu'elle dure */
  const [breve, setBreve] = createSignal<{ humeur: Humeur; fin: number } | null>(null)
  const humeur = createMemo<Humeur | BotExpression>(() => {
    const s = state()
    if (s === 'asleep') return 'somnolent'
    if (s === 'failed') return 'triste'
    if (s === 'idle' && breve()) return breve()!.humeur
    return props.expression ?? 'neutre'
  })
  const expression = createMemo<BotExpression>(() => {
    const h = humeur()
    return typeof h === 'object' ? h : visage(personnage().id, h)
  })

  // les etats mesures (`wink`, `wide`, `notify`) ont leurs propres yeux : jamais d'arc par-dessus
  const regard = createMemo<Regard>(
    () => {
      const h = humeur()
      return {
        trait: typeof h === 'object' || engineState(state()) !== 'idle' ? 'oeil' : traitDe(h),
        couleur: montre().couleurs.eyes
      }
    },
    { equals: (a, b) => a.trait === b.trait && a.couleur === b.couleur }
  )
  const [piste, setPiste] = createSignal(regardFixe(untrack(regard)))
  let vuSur = untrack(personnage)
  createEffect(regard, (r, avant) => {
    if (avant === undefined) return
    const perso = untrack(personnage)
    // un autre personnage arrive avec ses yeux ; un bot fige n'a pas d'horloge pour cligner
    const net = !context || untrack(fige) || perso !== vuSur
    vuSur = perso
    if (net) return void setPiste(regardFixe(r))
    context!.hold(PAUPIERE)
    setPiste((p) => versRegard(p, r, context!.clock()))
  })

  /* Toujours un script : chaque changement repart du dernier regard rendu (cf. `PlushBot`). */
  const vise = (s: GlowState, c: number): Look => {
    const l = lookOf(s)
    return s === 'thinking' ? { ...l, yaw: l.yaw * c } : l
  }
  let vu: Look = untrack(() => vise(state(), cote()))
  const trace = (script: GazeScript) => ({ run: (t: number) => (vu = script(t)) })
  const [gaze, setGaze] = createSignal(trace(() => vu))
  createEffect(
    () => ({ s: state(), c: cote() }),
    ({ s, c }, avant) => {
      if (!avant || (avant.s === s && (avant.c === c || s !== 'thinking'))) return
      setGaze(trace(enter(vu, s, vise(s, c))))
    }
  )

  const plein = (on: boolean): DotsTrack => (on ? { ...NO_DOTS, from: 1, on: true } : NO_DOTS)
  const [dots, setDots] = createSignal(plein(untrack(state) === 'thinking'))
  const [zs, setZs] = createSignal(plein(untrack(state) === 'asleep'))
  createEffect(state, (s) => {
    if (!context) return
    context.hold(Math.max(morphOf(s), s === 'failed' ? SHAKE : 0, EMERGE, BotEngine.SHAPE_MORPH))
    setDots((track) => dotsToggle(track, s === 'thinking', context!.clock(), s))
    setZs((track) => dotsToggle(track, s === 'asleep', context!.clock(), s))
  })

  /* --- les clics ----------------------------------------------------------- */

  const [appui, setAppui] = createSignal(-Infinity)
  const [actes, setActes] = createSignal<readonly Acte[]>([])
  let clics: number[] = []
  let bot: BloubBotRef | null = null

  function finitActes() {
    setActes([])
    setBreve(null)
  }
  function fini() {
    const t = context!.clock()
    setActes((l) => l.filter((a) => t - a.at < a.s.d))
  }
  function ressent(h: Humeur, duree: number) {
    setBreve({ humeur: h, fin: context!.clock() + duree })
    context!.hold(duree + BotEngine.SHAPE_MORPH)
  }

  function joue(s: Surprise): boolean {
    if (!context || untrack(fige) || untrack(actes).some((a) => a.s === s)) return false
    const habit = untrack(montre)
    if (s.who !== habit.perso.id) return false
    const [images, setImages] = createSignal<ImagesScene | null>(null)
    const [robes, setRobes] = createSignal<{ url: string; couleurs: GlowColors }[]>([])
    const { id, looks, cadre } = habit.perso
    const lien = (sorte: string) => charge(untrack(() => href(`glow-${sorte}-${id}.webp`)))
    void Promise.all([charge(habit.corps!), cadre.chapeau ? lien('chapeau') : undefined, cadre.fond ? lien('fond') : undefined]).then(
      ([body, hat, back]) => vivant && setImages({ body, hat, back }),
      () => {}
    )
    if (s.tint) {
      const porte = untrack(() => props.look ?? (props.color ? null : looks[0]!.id))
      const choisis = s.walk ? looks.filter((l) => l.id !== porte).slice(0, 4) : [looks[s.tint(0, s.d).look]!]
      const yeux = untrack(() => props.eyes ?? 'auto')
      void Promise.all(
        choisis.map(async (l) => {
          const couleurs = glowColors(id, { look: l.id, eyes: yeux })
          return { url: await prepare(id, couleurs), couleurs }
        })
      ).then((r) => vivant && setRobes(r))
    }
    const acte: Acte = { s, at: context.clock(), calme: mouvementReduit(), images, robes }
    // deux robes a la fois se disputeraient le corps : la nouvelle remplace l'ancienne
    setActes((l) => [...(s.tint ? l.filter((a) => !a.s.tint) : l), acte])
    ressent(s.mood, s.d)
    untrack(() => props.onSurprise)?.(s.id)
    return true
  }

  function touche(part: GlowPart) {
    if (!context || untrack(fige)) return
    const t = context.clock()
    if (!mouvementReduit()) {
      setAppui(t)
      context.hold(APPUI_DUREE)
    }
    clics = [...clics.filter((c) => t - c < RAGE.delai), t]
    const { id } = untrack(personnage)
    if (clics.length < RAGE.clics) {
      const s = surpriseDe(id, part)
      if (s) joue(s)
      return
    }
    clics = []
    const rage = surpriseDe(id, 'rage')
    if (rage) joue(rage)
    else ressent('colere', RAGE.duree)
  }

  const [monte, setMonte] = createSignal(false)
  createEffect(
    () => monte() && !!props.surprises && !fige(),
    (actif) => {
      const svg = bot?.svg
      if (!actif || !svg) return
      let formes: { perso: GlowCharacterId; corps?: Silhouette; chapeau?: Silhouette; fond?: Silhouette } | null = null
      const lit = () => {
        const { id, cadre } = untrack(personnage)
        if (formes?.perso === id) return
        const f: NonNullable<typeof formes> = (formes = { perso: id })
        for (const k of ['corps', 'chapeau', 'fond'] as const) {
          if (!cadre[k]) continue
          silhouette(untrack(() => href(`glow-${k}-${id}.webp`))).then((s) => (f[k] = s), () => {})
        }
      }
      /** ce qui est vraiment peint sous le pointeur : le chapeau, le corps ou rien */
      const sous = (e: MouseEvent): GlowPart | null => {
        lit()
        const { pose, cadre, chapeauDevant } = untrack(personnage)
        const box = svg.getBoundingClientRect()
        const cote = Math.min(box.width, box.height) || 1
        const vers = (v: number, debut: number, l: number) =>
          ((v - debut - l / 2) / cote) * 2 * DEMI_VIEWBOX
        const x = vers(e.clientX, box.left, box.width) / pose.s + pose.x
        const y = vers(e.clientY, box.top, box.height) / pose.s + pose.y
        const corps = peintEn(formes?.corps, cadre.corps, x, y)
        const chapeau = cadre.chapeau && peintEn(formes?.chapeau, cadre.chapeau, x, y)
        if (chapeau && (chapeauDevant || !corps)) return 'hat'
        if (corps) return 'body'
        return cadre.fond && peintEn(formes?.fond, cadre.fond, x, y) ? 'hat' : null
      }
      const survol = (e: PointerEvent) => {
        svg.style.cursor = sous(e) ? 'pointer' : ''
      }
      const clic = (e: MouseEvent) => {
        const part = sous(e)
        if (part) touche(part)
      }
      svg.addEventListener('pointerenter', lit)
      svg.addEventListener('pointermove', survol)
      svg.addEventListener('click', clic)
      return () => {
        svg.style.cursor = ''
        svg.removeEventListener('pointerenter', lit)
        svg.removeEventListener('pointermove', survol)
        svg.removeEventListener('click', clic)
      }
    }
  )

  const cycle: Block[] = untrack(() => [{ state: engineState(state()), duration: BLOC }])
  /** une prop « oui, non ou combien » : allumee sans elle */
  const force = (v: boolean | number | undefined) =>
    typeof v === 'number' ? (Number.isFinite(v) ? Math.max(0, v) : 0) : v === false ? 0 : 1
  // la lueur et les surprises sortent de la boite du `<svg>`
  const style = (): JSX.CSSProperties | string =>
    typeof props.style === 'string' ? `overflow:visible;${props.style}` : { overflow: 'visible', ...props.style }
  const billes = createMemo(() => boule(montre().couleurs.ramp))
  const bleue = boule(rampeDe(NOTIF_BLUE))

  return (
    <BloubBot
      size={props.size}
      // le visage est peint pour CE corps : le moteur garde un rond, sans recaler les yeux
      shape=""
      color={montre().couleurs.ink}
      expression={expression()}
      state={engineState(state())}
      cycle={cycle}
      fps={props.fps}
      autoPause={props.autoPause}
      paused={props.paused}
      frozenAt={props.frozenAt}
      // le pointeur remplacerait le script : ni les points, ni le sommeil, ni le « non » ne tiendraient
      follow={props.follow && state() !== 'thinking' && state() !== 'asleep' && state() !== 'failed'}
      gaze={gaze().run}
      initialPhase={props.initialPhase}
      ariaLabel={props.ariaLabel ?? 'Animated glowing Bloub avatar'}
      class={props.class}
      style={style()}
      ref={(b) => {
        bot = b
        setMonte(true)
        props.ref?.({
          get svg() {
            return b.svg
          },
          seek: b.seek,
          renderAt: b.renderAt,
          poke: (part = 'body') => touche(part),
          play: (id) => {
            const s = SURPRISES.find((x) => x.id === id)
            return !!s && joue(s)
          }
        })
      }}
      layer={(ctx) => {
        context = ctx
        // l'humeur d'un clic finit sur l'horloge du bot, comme le reste
        createEffect(
          () => {
            ctx.frame()
            const b = breve()
            return b !== null && ctx.clock() >= b.fin
          },
          (passee) => {
            if (passee) setBreve(null)
          }
        )
        return (
          <GlowLayer
            context={ctx}
            passage={passage()}
            transition={transition()}
            frozen={fige()}
            onStep={etape}
            href={href}
            glow={force(props.glow)}
            glowFit={props.glowFit ?? false}
            eyeScale={props.eyeScale ?? 1}
            regard={piste()}
            appui={appui()}
            motion={force(props.motion ?? false)}
            actes={actes()}
            onFini={fini}
            boule={billes()}
            notif={bleue}
            dots={dots()}
            dotsHost={props.dotsHost}
            zs={zs()}
          />
        )
      }}
    />
  )
}

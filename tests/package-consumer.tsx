import { createSignal } from 'solid-js'
import { OPENBOT_AVATAR, OPENBOT_PLUSH_AVATAR } from '@norbert_bodziony/bloub/openbot'
import { OPENBOT_MARK, OPENBOT_FELT_EXPRESSION } from '@norbert_bodziony/bloub/openbot/appearance'
import {
  BloubBot,
  BotEngine,
  defaultCycle,
  type BloubBotRef,
  type StateId
} from '@norbert_bodziony/bloub'

const [playing, setPlaying] = createSignal(false)
let bot: BloubBotRef | undefined
const state: StateId = 'orbit'

export const packageConsumer = (
  <BloubBot
    ref={(value) => { bot = value }}
    state={state}
    cycle={defaultCycle().blocks}
    playing={playing()}
    onPlayingChange={setPlaying}
  />
)

export const frame = new BotEngine().sample(0)
export const controller = () => bot

// la peluche, par son sous-chemin : props typees, catalogues exportes
import { PLUSH_CHARACTERS, PLUSH_SHAPES, PlushBot, type PlushState } from '@norbert_bodziony/bloub/plush'
import { bodyTintRamp, plushExpression } from '@norbert_bodziony/bloub/plush/appearance'

export const fur = bodyTintRamp('#3b93f0')
const plushState: PlushState = 'thinking'
export const plushConsumer = (
  <>
    <PlushBot character={PLUSH_CHARACTERS[0]!.id} state={plushState} expression="heureux" size={96} />
    <PlushBot shape={PLUSH_SHAPES[0]!} color="#3b93f0" state="wink" transition="pop" />
    <PlushBot shape="cercle" state="thinking" fps={12} dotsHost={undefined} />
    <PlushBot shape="fantome" expression={plushExpression('neutre', 46)} frozenAt={0} />
  </>
)

// les personnages lumineux, par leur sous-chemin
import { GLOW_BADGES, GLOW_CHARACTERS, GlowBadge, GlowBot, type GlowBotRef } from '@norbert_bodziony/bloub/glow'
import { glowColors } from '@norbert_bodziony/bloub/glow/appearance'

export const glowColor = glowColors('cloud', { look: 'sunset' }).glow
let glowRef: GlowBotRef | undefined
export const pokeGlow = () => glowRef?.poke('hat')
export const glowConsumer = (
  <>
    <GlowBot character={GLOW_CHARACTERS[0]!.id} state="thinking" expression="heureux" size={96} />
    <GlowBot character="octopus" look="grape" eyes="dark" glow={0.6} surprises ref={(value) => { glowRef = value }} />
    <GlowBot character="moon" color="#3b93f0" transition="pop" fps={12} frozenAt={0} glow={false} />
    <GlowBadge kind={GLOW_BADGES[0]!} size={16} ring="#121214" />
    <GlowBadge kind="count" color="#3b93f0" glow={0.5}>{3}</GlowBadge>
  </>
)

export const openBotConsumer = (
  <>
    <BloubBot {...OPENBOT_AVATAR} size={OPENBOT_MARK.size} state="idle" />
    <BloubBot {...OPENBOT_PLUSH_AVATAR} expression={OPENBOT_FELT_EXPRESSION} state="wink" frozenAt={0.8} />
  </>
)

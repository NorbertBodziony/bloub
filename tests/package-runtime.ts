import {
  BloubBot,
  BotEngine,
  EXPRESSION_BY_ID,
  SEQUENCE,
  STATES,
  STATE_BY_ID,
  defaultCycle,
  totalDuration
} from '@norbert_bodziony/bloub'
import {
  DEFAULT_TRANSITION,
  PLUSH_CHARACTERS,
  PLUSH_SHAPES,
  PLUSH_STATES,
  PLUSH_TRANSITIONS,
  PlushBot,
  plushExpression,
  tintRamp
} from '@norbert_bodziony/bloub/plush'
import {
  BODY_EDGE_ALPHA,
  bodyTintRamp,
  plushExpression as nativeExpression
} from '@norbert_bodziony/bloub/plush/appearance'
import { GLOW_CHARACTERS, GLOW_STATES, GLOW_TRANSITIONS, GlowBadge, GlowBot } from '@norbert_bodziony/bloub/glow'
import { GLOW_BADGES, glowBadgeColors, glowColors, glowPieces, glowTable } from '@norbert_bodziony/bloub/glow/appearance'

function invariant(value: unknown, message: string): asserts value {
  if (!value) throw new Error(message)
}

const cycle = defaultCycle().blocks
invariant(typeof BloubBot === 'function', 'BloubBot is not exported')
invariant(cycle.length === 14, `Expected 14 avatar states, got ${cycle.length}`)
invariant(cycle.map((block) => block.state).join() === SEQUENCE.join(), 'Default cycle changed')
invariant(STATES.length >= cycle.length, 'The state catalogue is incomplete')
invariant(cycle.every((block) => STATE_BY_ID.has(block.state)), 'A transition state is missing')
invariant(totalDuration(cycle) > 0, 'The default cycle has no duration')

const engine = new BotEngine()
let seconds = 0
for (const block of cycle) {
  engine.setState(block.state, seconds)
  const frame = engine.sample(seconds + block.duration / 2)
  invariant(frame.bodyPath.length > 100, `State ${block.state} has no rendered body`)
  seconds += block.duration
}

invariant(typeof PlushBot === 'function', 'PlushBot is not exported')
invariant(PLUSH_CHARACTERS.length === 6, `Expected 6 plush characters, got ${PLUSH_CHARACTERS.length}`)
invariant(PLUSH_SHAPES.length === 14, `Expected 14 plush shapes, got ${PLUSH_SHAPES.length}`)
invariant(PLUSH_STATES.join() === 'idle,wink,wide,thinking,notify,asleep,failed', 'Plush states changed')
invariant(DEFAULT_TRANSITION === 'flip', `Expected the flip by default, got ${DEFAULT_TRANSITION}`)
invariant(PLUSH_TRANSITIONS.join() === 'flip,pop,warp,dissolve,cut', 'Plush transitions changed')
invariant(tintRamp('#3b93f0').length === 768, 'tintRamp is not a 256-colour ramp')

const base = tintRamp('#3b93f0')
const body = bodyTintRamp('#3b93f0')
invariant(body.length === base.length && body.some((value, i) => value < base[i]!), 'No body contrast')
invariant(body.every((value, i) => value <= base[i]!), 'A body colour got lighter')
invariant(BODY_EDGE_ALPHA > 0 && BODY_EDGE_ALPHA < 255, 'Expected a byte threshold for the fur edge')
const narrow = EXPRESSION_BY_ID.get('attentif')!
const small = plushExpression('attentif', 32)
invariant(small === nativeExpression('attentif', 32), 'The native and browser faces must match')
invariant(small.eyes[0].w > narrow.eyes[0].w, 'Small plush eyes did not widen')
invariant(small === plushExpression('attentif', 24), 'The same size range must keep the same face')
invariant(plushExpression('attentif', 96) === narrow, 'Large eyes changed')
invariant(plushExpression('surpris', 20) === EXPRESSION_BY_ID.get('surpris'), 'Wide eyes changed')
invariant(plushExpression().gaze.pitch < EXPRESSION_BY_ID.get('neutre')!.gaze.pitch, 'The plush gaze is too high')

invariant(typeof GlowBot === 'function', 'GlowBot is not exported')
invariant(GLOW_CHARACTERS.length === 24, `Expected 24 glow characters, got ${GLOW_CHARACTERS.length}`)
invariant(GLOW_CHARACTERS.every((c) => c.looks.length === 5), 'Every glow character has five looks')
invariant(GLOW_STATES.join() === PLUSH_STATES.join(), 'Glow and plush states must match')
invariant(GLOW_TRANSITIONS.join() === 'flip,pop,cut', 'Glow transitions changed')
invariant(glowTable(glowColors('dino').ramp).length === 768, 'glowTable is not a 256-colour table')
invariant(typeof GlowBadge === 'function', 'GlowBadge is not exported')
invariant(GLOW_BADGES.every((kind) => glowBadgeColors(kind).ramp.length === 17), 'A badge has no colours')
invariant(glowPieces('octopus').length > 0, 'A glow character has no images')

console.log(`bloub package runtime: ${cycle.length} states, ${seconds.toFixed(1)} seconds`)

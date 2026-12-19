import { BotEngine, type RenderedEye } from '../bot/engine.js'
import { DEMI_VIEWBOX, RAYON } from '../bot/repere.js'
import { SHAPE_BY_ID } from '../bot/skins.js'
import { POSES } from '../bot/states.js'
import { OPENBOT_FELT_EXPRESSION, OPENBOT_MARK as mark } from '../openbot/appearance.js'
import type { PlushPad } from './catalogue.js'
import { matrixOf } from './motion.js'
import { padPieces } from './slices.js'
import { loadImage, tinted } from './tint-image.js'

export type OpenBotFeltPiece = { image: HTMLImageElement | HTMLCanvasElement; x: number; y: number; size: number }
export type OpenBotFelt = { body: OpenBotFeltPiece; eyes: readonly [OpenBotFeltPiece, OpenBotFeltPiece] }

export const feltScale = 0.87
const units = mark.size / (2 * RAYON * feltScale)
const bodySize = 2 * DEMI_VIEWBOX * units
const eyeSize = 128

type Stitch = PlushPad & { image: HTMLImageElement }
type Fabric = readonly [Stitch, Stitch]

let stitches: Promise<Fabric> | undefined
let portrait: OpenBotFelt['eyes'] | undefined

async function stitch(url: string): Promise<Stitch> {
  const image = await loadImage(url)
  return {
    layout: 'stitch',
    file: url,
    images: { x: url, y: url },
    image,
    kw: eyeSize / mark.eyeWidth,
    kh: eyeSize / mark.eyeHeight,
    court: OPENBOT_FELT_EXPRESSION.eyes[0].w,
    dx: 0,
    dy: 0
  }
}

export function openBotMaterial(color: string) {
  stitches ??= Promise.all([
    stitch(new URL('../openbot/openbot-charcoal-left.webp?no-inline', import.meta.url).href),
    stitch(new URL('../openbot/openbot-charcoal-right.webp?no-inline', import.meta.url).href)
  ]).catch((error) => {
    stitches = undefined
    throw error
  })
  const square = new URL('./assets/forme-carre.webp?no-inline', import.meta.url).href
  return Promise.all([tinted(square, color, 'body'), stitches])
}

function eyePiece(pad: Stitch, eye: RenderedEye): OpenBotFeltPiece {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = eyeSize * 3
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('bloub: canvas unavailable')
  const [a = 1, b = 0, c = 0, d = 1, dx = 0, dy = 0] = matrixOf(eye.matrix)
  const scale = units * canvas.width / eyeSize
  const centre = canvas.width / 2
  ctx.setTransform(a * scale, b * scale, c * scale, d * scale, centre, centre)
  const piece = padPieces(pad, eye.w, eye.h)[0]!
  ctx.drawImage(pad.image, piece.x, piece.y, piece.w, piece.h)
  const inset = (mark.size - eyeSize) / 2
  return { image: canvas, size: eyeSize, x: inset + dx * units, y: inset + dy * units }
}

function portraitEyes(fabric: Fabric): OpenBotFelt['eyes'] {
  const [left, right] = new BotEngine(RAYON, 'idle', SHAPE_BY_ID.get('carre')!.radii, OPENBOT_FELT_EXPRESSION).sample(POSES.idle).eyes
  return [eyePiece(fabric[0], left!), eyePiece(fabric[1], right!)]
}

export async function openBotFelt(color: string = mark.color): Promise<OpenBotFelt> {
  const [url, fabric] = await openBotMaterial(color)
  const inset = (mark.size - bodySize) / 2
  const body = { image: await loadImage(url), x: inset, y: inset, size: bodySize }
  portrait ??= portraitEyes(fabric)
  return { body, eyes: portrait }
}

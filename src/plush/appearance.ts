import { DEFAULT_EXPRESSION, EXPRESSIONS, type BotExpression, type ExpressionId } from '../bot/expressions.js'

export { BODY_EDGE_ALPHA, bodyTintRamp, tintRamp } from './tint.js'

function plushSizes(expression: BotExpression) {
  const face = expression.id === DEFAULT_EXPRESSION
    ? { ...expression, gaze: { yaw: 12, pitch: 9, roll: -9 } }
    : expression
  const [left, right] = face.eyes
  const narrow = Math.max(left.w, right.w) <= 0.24
  function wider(gain: number): BotExpression {
    if (!narrow) return face
    const adjust = (eye: typeof left) => ({ ...eye, w: eye.w * (1 + gain), h: eye.h * (1 + 0.33 * gain) })
    return { ...face, eyes: [adjust(left), adjust(right)] }
  }
  return { tiny: wider(0.34), small: wider(0.22), medium: wider(0.15), large: face }
}

const plushFaces = new Map(EXPRESSIONS.map((face) => [face.id, plushSizes(face)]))

export function plushExpression(id: ExpressionId = DEFAULT_EXPRESSION, size?: number): BotExpression {
  const faces = plushFaces.get(id) ?? plushFaces.get(DEFAULT_EXPRESSION)!
  if (size === undefined || size > 70) return faces.large
  if (size <= 20) return faces.tiny
  if (size <= 32) return faces.small
  return faces.medium
}

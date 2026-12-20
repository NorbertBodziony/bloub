import type { BotExpression } from '../bot/expressions.js'

export const OPENBOT_MARK = {
  size: 240,
  corner: 50,
  color: '#d6adf2',
  ink: '#040007',
  stroke: 9.5,
  eyeWidth: 75.6,
  eyeHeight: 80.8,
  eyeY: 117,
  eyeX: [68.88, 170.88],
  eyes: {
    left: '43.55 93.61 64.69 81.41 36.48 108.04 79.67 83.11 35.93 122.88 91.58 90.74 38.9 132.69 97.66 98.76 42.44 138.88 100.43 105.4 46.9 143.83 101.97 112.04 55.08 149.51 101.83 122.52 73.01 152.43 94.14 140.23',
    right: '145.65 93.61 166.79 81.41 140.83 101.52 175.58 81.46 138.3 109.53 183.18 83.63 137.55 117.43 189.67 87.33 139.67 129.39 197.88 95.78 142.92 136.32 201.52 102.48 149.03 143.86 204.07 112.08 159.14 150.37 203.51 124.75 169.28 152.61 199.82 134.98'
  }
} as const

export const OPENBOT_EXPRESSION: BotExpression = {
  id: 'neutre',
  gaze: { yaw: 0, pitch: 1.75, roll: 0 },
  split: 27.55,
  eyes: [
    { w: 0.71, h: 0.674, open: 1 },
    { w: 0.71, h: 0.674, open: 1 }
  ]
}

export const OPENBOT_FELT_EXPRESSION: BotExpression = {
  id: 'neutre',
  gaze: { yaw: 0, pitch: 1.4, roll: -1.6 },
  split: 23.2,
  eyes: [
    { w: 0.53, h: 0.518, open: 1 },
    { w: 0.528, h: 0.515, open: 1 }
  ]
}

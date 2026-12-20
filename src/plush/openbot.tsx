import { For, Show, createEffect, createSignal } from 'solid-js'
import { NOTIF_BLUE } from '../bot/decor.js'
import { RAYON } from '../bot/repere.js'
import { SHAPE_BY_ID } from '../bot/skins.js'
import type { BloubBotProps, BotLayerContext } from '../components/BloubBot.js'
import { OPENBOT_EXPRESSION, OPENBOT_FELT_EXPRESSION, OPENBOT_MARK as mark } from '../openbot/appearance.js'
import PlushLayer from './layer.js'
import { NO_DOTS, REST_LOOK } from './motion.js'
import { feltScale, openBotMaterial } from './openbot-felt.js'
import { tinted } from './tint-image.js'

export { openBotFelt, type OpenBotFelt, type OpenBotFeltPiece } from './openbot-felt.js'

const diameter = 2 * RAYON
const corner = diameter * mark.corner / mark.size
const fullWidth = OPENBOT_EXPRESSION.eyes[0].w * RAYON

function flat(context: BotLayerContext, scale = 1) {
  const notification = () => context.frame().notif
  return (
    <g opacity={context.frame().bodyAlpha}>
      <g transform={scale === 1 ? undefined : `scale(${scale})`}>
        <rect x={-RAYON} y={-RAYON} width={diameter} height={diameter} rx={corner} fill={context.ink()} />
        <For each={context.frame().eyes} keyed={false}>
          {(eye, index) => {
            const cx = mark.eyeX[index === 0 ? 0 : 1]
            const transform = () => {
              const { w, h, matrix } = eye()
              const compression = Math.max(0, fullWidth - w)
              const offset = (index === 0 ? -1 : 1) * compression * 0.3
              const scaleX = (w + compression * 0.68) / mark.eyeWidth
              return `translate(${offset} 0) ${matrix} scale(${scaleX} ${h / mark.eyeHeight}) translate(${-cx} ${-mark.eyeY})`
            }
            return (
              <polyline
                points={index === 0 ? mark.eyes.left : mark.eyes.right}
                fill="none"
                stroke={mark.ink}
                stroke-width={mark.stroke}
                stroke-linecap="round"
                stroke-linejoin="round"
                transform={transform()}
                opacity={eye().alpha}
              />
            )
          }}
        </For>
      </g>
      <circle
        cx={notification()?.x}
        cy={notification()?.y}
        r={notification()?.r ?? 0}
        fill={mark.ink}
        stroke={context.ink()}
        stroke-width={mark.stroke / 2}
      />
    </g>
  )
}

async function plushParts(color: string) {
  const [url, pads] = await openBotMaterial(color)
  const body = { url, radii: SHAPE_BY_ID.get('carre')!.radii }
  return {
    passage: { avant: body, apres: body, debut: -Infinity },
    pads,
    padHref: (url: string) => url
  }
}

function plush(context: BotLayerContext) {
  const [parts, setParts] = createSignal<Awaited<ReturnType<typeof plushParts>>>()
  const [notification, setNotification] = createSignal<string | null>(null)
  createEffect(context.ink, (color) => {
    let active = true
    plushParts(color).then(
      (next) => { if (active) setParts(next) },
      () => { if (active) setParts(undefined) }
    )
    return () => { active = false }
  })
  createEffect(() => !!context.frame().notif, (visible) => {
    if (!visible) return
    const ball = new URL('./assets/boule.webp?no-inline', import.meta.url).href
    let active = true
    tinted(ball, NOTIF_BLUE, 'ball').then(
      (url) => { if (active) setNotification(url) },
      () => { if (active) setNotification(null) }
    )
    return () => { active = false }
  })
  return (
    <Show when={parts()} fallback={flat(context, feltScale)}>
      {(ready) => (
        <PlushLayer
          context={context}
          passage={ready().passage}
          transition="cut"
          frozen
          pads={ready().pads}
          padHref={ready().padHref}
          dot={null}
          notif={notification()}
          dots={NO_DOTS}
          zs={NO_DOTS}
        />
      )}
    </Show>
  )
}

export const OPENBOT_AVATAR = {
  color: mark.color,
  shape: 'carre',
  expression: OPENBOT_EXPRESSION,
  layer: (context: BotLayerContext) => flat(context)
} as const satisfies BloubBotProps

export const OPENBOT_PLUSH_AVATAR = {
  ...OPENBOT_AVATAR,
  expression: OPENBOT_FELT_EXPRESSION,
  gaze: () => REST_LOOK,
  layer: plush
} as const satisfies BloubBotProps

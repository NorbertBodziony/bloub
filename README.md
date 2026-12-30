# bloub

[Live demo](https://bloub-app.pages.dev) ·
[npm](https://www.npmjs.com/package/@norbert_bodziony/bloub) ·
[![CI](https://github.com/NorbertBodziony/bloub/actions/workflows/ci.yml/badge.svg)](https://github.com/NorbertBodziony/bloub/actions/workflows/ci.yml)

Animated bot avatars for SolidJS. A flat SVG bot that morphs between 14 states, a felt
plush bot with six characters and 14 shapes in any colour, and 24 glowing characters. No
animation library.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/avatars-dark.webp">
  <img src="docs/avatars.webp" width="752" alt="Top row: flat bots in five shapes and colours, and the OpenBot face. Middle row: the six plush characters nexo, vita, cloe, malu, yoshi and fred. Bottom row: tinted plush shapes and the OpenBot plush.">
</picture>

## Install

```bash
npm install @norbert_bodziony/bloub solid-js@2.0.0-rc.0 @solidjs/web@2.0.0-rc.0
```

`solid-js` and `@solidjs/web` are peer dependencies. Bloub supports SolidJS 2, from
`2.0.0-rc.0`.

## Flat bot

```tsx
import { BloubBot } from '@norbert_bodziony/bloub'

<BloubBot />
<BloubBot shape="fantome" color="violet" state="wink" size={64} />
<BloubBot shape="losange" color="#ffab31" expression="heureux" frozenAt={1.4} />
```

![The flat bot going through idle, wink, orbit and burst](docs/demo.gif)

- `state`: `idle`, `thinking`, `wink`, `wide`, `alert`, `notify`, `exclaim`, `sleep`,
  `egg`, `hexagon`, `play`, `orbit`, `burst` or `comet`.
- `shape`, `color` and `expression`: 14 shapes, 12 colours (or any `#rrggbb`) and 16
  rest faces. Open the [live demo](https://bloub-app.pages.dev) to see them all.
- `frozenAt`: draw one frame at that time, in seconds, with no animation loop.
- `cycle`, `playing`, `block`: play a timeline of states, for example
  `cycle={defaultCycle().blocks}`.
- `fps`, `autoPause`, `paused`: limit the cost of many bots on one page.
- `follow`: the eyes follow the pointer.

[BloubBot.tsx](src/components/BloubBot.tsx) has all the props.

## Plush bot

```tsx
import { PlushBot } from '@norbert_bodziony/bloub/plush'

<PlushBot character="nexo" />
<PlushBot shape="fantome" color="#8b5cf6" size={46} />
<PlushBot shape="losange" color="#3b93f0" expression="heureux" state="wink" />
<PlushBot shape={shape()} transition="pop" />
```

- `character`: `nexo`, `vita`, `cloe`, `malu`, `yoshi` or `fred`.
- Or `shape` and `color`: any of the 14 shapes, in any colour.
- `state`: `idle`, `wink`, `wide`, `thinking`, `notify`, `asleep` or `failed`. Only the
  eyes move.
- `transition`: how the body changes. The default turns it like a coin. Also `pop`,
  `warp`, `dissolve` and `cut`.
- `size`: the display width in pixels.

The plush entry has its own code and images, so they stay out of the main bundle. The
browser loads only the images that a bot shows. [docs/plush.md](docs/plush.md) has the
details.

## Glow bot

```tsx
import { GlowBot } from '@norbert_bodziony/bloub/glow'

<GlowBot character="octopus" />
<GlowBot character="octopus" look="grape" state="thinking" size={46} />
<GlowBot character="cloud" color="#3b93f0" eyes="dark" surprises />
```

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/glow-dark.webp">
  <img src="docs/glow.webp" width="752" alt="The 24 glowing characters, from the OpenBot face to a star, a king with a crown, a ghost, a planet and a pumpkin.">
</picture>

- `character`: `openbot`, `mushroom`, `cloud`, `octopus`, `dino`, `moon`, `star`, `king`, `flame`,
  `drop`, `ghost`, `cat`, `bunny`, `frog`, `planet`, `sprout`, `heart`, `crystal`, `flower`,
  `bolt`, `wizard`, `cactus`, `cowboy` or `pumpkin`.
- `look`: one of the character's five colour sets. Or `color`: any colour.
- `eyes`: `auto`, `light` or `dark`.
- `glow`: the halo, on by default. `false` removes it and a number scales it. `glowFit` keeps it
  inside the bot's square, for a list or a sidebar.
- `state`: the same seven states as the plush bot.
- `surprises`: a click on the body or the accessory plays an easter egg.

`GlowBadge` is a matching status badge to put on an avatar: `<GlowBadge kind="question" />`, or
`<GlowBadge kind="count">{3}</GlowBadge>`.

This entry also has its own code and images. [docs/glow.md](docs/glow.md) has the details.

## OpenBot avatar

```tsx
import { BloubBot } from '@norbert_bodziony/bloub'
import { OPENBOT_AVATAR, OPENBOT_PLUSH_AVATAR } from '@norbert_bodziony/bloub/openbot'

<BloubBot {...OPENBOT_AVATAR} size={80} />
<BloubBot {...OPENBOT_PLUSH_AVATAR} state="wink" size={96} />
```

Use `idle`, `wink`, `wide` or `notify` to keep the square face. For a canvas or a
native renderer, see [OpenBot in docs/plush.md](docs/plush.md#openbot).

The plush, glow and OpenBot entries use the PolyForm Noncommercial License 1.0.0, not MIT.
See [License](#license).

## Run the demo app

```bash
bun install
bun run dev      # http://localhost:5190
bun run test
bun run build    # type check, demo build and package build
```

The app lets you change the bot, make timelines of states and export them as SVG, PNG,
GIF or MP4. `#planche` shows the 14 states side by side.

## Docs

| | |
|---|---|
| [docs/plush.md](docs/plush.md) | The plush bot and the OpenBot face |
| [docs/glow.md](docs/glow.md) | The glow bot: colours, halo, surprises, use in an app |
| [docs/architecture.md](docs/architecture.md) | The engine, morphing and performance |
| [docs/measurements.md](docs/measurements.md) | Why the numbers are what they are |
| [docs/export.md](docs/export.md) | Export to SVG, PNG, GIF and MP4 |
| [docs/interface.md](docs/interface.md) | The demo app layout |
| [docs/intro.md](docs/intro.md) | The arrival sequence |
| [docs/i18n.md](docs/i18n.md) | Translations |
| [CHANGELOG.md](CHANGELOG.md) | One entry per release |

## License

Bloub has two licenses. [LICENSE](LICENSE) lists the files of each part.

- The plush, glow and OpenBot parts use the [PolyForm Noncommercial License 1.0.0](LICENSE-PLUSH.md):
  the `/plush`, `/glow` and `/openbot` entries, their `/appearance` entries, their images,
  the felt workshop, the glow gallery and the plush and glow tools. You may not use them, or
  copies or changed versions of them, for a commercial purpose. For a commercial
  license, contact licenses@openbot.run. The plush characters, their textures and
  the OpenBot face are copyright 2026 Synthetify Labs.
- All other code uses the [MIT License](LICENSE).

Not affiliated with, endorsed by or connected to x.ai. It recreates the visual
behaviour of their bot avatar as an exercise; "Grok" and "x.ai" belong to their
owners. The licences cover the code in this repository, not the design it
imitates.

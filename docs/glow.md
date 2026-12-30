# The glow bot

The glow code and images use the PolyForm Noncommercial License 1.0.0, not MIT.
See [LICENSE-PLUSH.md](../LICENSE-PLUSH.md) and [LICENSE](../LICENSE). The look follows
the glowing characters of [@fffabs](https://x.com/fffabs).

`@norbert_bodziony/bloub/glow` draws the bot as one of 24 soft, luminous characters, most
of them with their own accessory. The engine of the flat bot drives the eyes. It is a separate
entry, so its code and images never reach those who only use `BloubBot` or `PlushBot`.

```tsx
import { GlowBot } from '@norbert_bodziony/bloub/glow'

<GlowBot character="octopus" look="grape" />
<GlowBot character="cloud" color="#3b93f0" eyes="dark" state="thinking" size={46} />
```

## Characters and colours

| `character` | Accessory | `look`, default first |
|---|---|---|
| `openbot` | an antenna | `violet`, `ocean`, `rose`, `lagoon`, `ink` |
| `mushroom` | a cap | `coral`, `cream`, `mint`, `lilac`, `sky` |
| `cloud` | a sun behind it | `blue`, `sunset`, `dusk`, `candy`, `storm` |
| `octopus` | headphones | `teal`, `grape`, `deep-sea`, `berry`, `ink` |
| `dino` | back spikes | `green`, `lagoon`, `sky`, `grape`, `sunny` |
| `moon` | a nightcap | `ember`, `cheese`, `silver`, `blood-moon`, `mint` |
| `star` | — | `gold`, `candy`, `mint`, `night`, `lilac` |
| `king` | a crown | `plum`, `ruby`, `royal`, `emerald`, `ink` |
| `flame` | — | `fire`, `gas`, `witch`, `violet`, `ember` |
| `drop` | — | `water`, `honey`, `berry`, `lagoon`, `grape` |
| `ghost` | a party hat | `teal`, `mist`, `lavender`, `lime`, `midnight` |
| `cat` | a bow | `night`, `ginger`, `rose`, `smoke`, `jade` |
| `bunny` | a daisy | `rose`, `sky`, `lilac`, `mint`, `cocoa` |
| `frog` | a water lily | `green`, `lagoon`, `blue`, `mango`, `violet` |
| `planet` | a ring | `cosmos`, `earth`, `mars`, `ice`, `jungle` |
| `sprout` | two leaves | `terracotta`, `beet`, `sky`, `plum`, `lemon` |
| `heart` | — | `red`, `blush`, `violet`, `ocean`, `peach` |
| `crystal` | — | `sapphire`, `ruby`, `emerald`, `amethyst`, `topaz` |
| `flower` | — | `poppy`, `daisy`, `bluebell`, `violet`, `mint` |
| `bolt` | a lightning bolt | `electric`, `steel`, `violet`, `magenta`, `teal` |
| `wizard` | a wizard hat | `jade`, `moss`, `frost`, `apricot`, `rose` |
| `cactus` | a flower | `green`, `teal`, `dusk`, `lime`, `sand` |
| `cowboy` | a cowboy hat | `sunset`, `prairie`, `denim`, `cream`, `plum` |
| `pumpkin` | a stem and a leaf | `orange`, `ghostly`, `midnight`, `witch`, `crimson` |

The looks were chosen by eye against the character's own accessory, whose colour never
changes. A character without an accessory is all body. `color` takes a customiser id or any `#rrggbb` instead; `look` wins if both are
set. An unknown value leaves the default colours. `GLOW_CHARACTERS` lists every character
with its looks, and each look has three colours for a picker swatch.

`eyes` is `auto` (the default), `light` or `dark`. `auto` turns the eyes dark on a pale
body. `dark` also lightens a body that is too deep to carry dark eyes.

## The halo

The halo is on by default. It is steady: it does not pulse. `glow={false}` removes it and a
number scales it. It extends beyond the `<svg>` box, so:

- a parent with `overflow: hidden` cuts it;
- a CSS filter that traces the avatar's alpha, such as a ring around stacked avatars,
  traces the halo too. Use `glow={false}` there.

In a list, a sidebar or a dock, add `glowFit`: a shorter halo that follows the same outline and
stays inside the bot's own square, so a parent that clips cannot cut it. The body and the
accessory do not change.

On a light page, soften the halo and the bright inner rim with two CSS variables:

```css
.light { --bloub-glow: 0.55; --bloub-rim: 0.7 }
```

## States and faces

`state` is `idle`, `wink`, `wide`, `thinking`, `notify`, `asleep` or `failed`, the same as
`PlushBot`. `asleep` and `failed` set their own face. At rest, `expression` takes an id of
the expression catalogue, scaled to the character, or a `BotExpression` used as it is.

The body is one still image, and only the eyes move. `motion` makes it breathe by 1.4 % every
4.2 s and lean 1.15° to each side on its base every 7.5 s, as measured on the reference clip. The
body, the accessory and the eyes then move as one block, and the halo stays in place. A number sets
the strength: `motion={1.5}` moves 1.5 times as far. A frozen bot (`frozenAt`) stands upright. Give
bots side by side different `initialPhase` values, spread over 7.5 s, or they all lean the same way
together. Like the blink, this motion does not stop with `prefers-reduced-motion`: leave `motion`
out for that.

`src/glow/scene.ts` moves both eyes up by the same amount when a tall face would slide off
the bottom of a low body.

## Changes

- A new colour crossfades.
- A new character uses `transition`: `flip` (the default), `pop` or `cut`. `cut` also makes
  a colour change immediate.
- New eyes, by colour or by shape, are swapped behind a blink.

A change that arrives during another one waits for it to end, and the last one wins.

## Surprises

With `surprises`, a click on the body or on the accessory plays a short easter egg, and
four fast clicks annoy the character. Only painted pixels count: a click in an empty corner
does nothing. It is off by default, because an avatar inside a button must not take clicks.

```tsx
let bot: GlowBotRef | undefined
<GlowBot character="cloud" surprises onSurprise={(id) => console.log(id)} ref={(b) => (bot = b)} />
<button onClick={() => bot?.poke('hat')}>Poke</button>
```

The first six characters have several surprises each. The other 18 have one signature act, made of
what they are, which answers a click on the accessory too:

| `character` | Act | What happens |
|---|---|---|
| `star` | `supernova` | rays turn behind it and stars shoot out |
| `king` | `treasure` | coins and gems pile up at its feet |
| `flame` | `blaze` | it burns blue, like gas |
| `drop` | `splash` | it lands in a puddle |
| `ghost` | `vanish` | it turns see-through, then returns with confetti |
| `cat` | `prowl` | glowing paw prints walk around it |
| `bunny` | `carrots` | carrots jump out of the ground |
| `frog` | `bubbles` | large bubbles rise and pop |
| `planet` | `orbit` | three moons pass in front and behind |
| `sprout` | `jungle` | vines grow and flower on both sides |
| `heart` | `heartbeat` | its outline beats twice |
| `crystal` | `prism` | a beam goes in and a rainbow comes out |
| `flower` | `whirl` | petals spiral around it |
| `bolt` | `tesla` | three electric discharges |
| `wizard` | `spell` | a magic circle opens and changes its colour |
| `cactus` | `blooms` | it flowers all over, and two butterflies pass |
| `cowboy` | `lasso` | a lasso turns above the hat |
| `pumpkin` | `lantern` | it lights up at night, with bats |

An act extends beyond the bot, about as far as 0.6 of its body on each side, so leave room around it.
`poke('body' | 'hat')` is a click without a pointer. `play(id)` plays one surprise, and
returns `false` if it belongs to another character or is already running. A canvas exists
only while a surprise plays. With `prefers-reduced-motion`, a surprise plays a calmer
version and the body does not squash.

## Status badges

`GlowBadge` is a small status badge in the same style, to put on an avatar. It is CSS only: it
loads no image, and its width follows its text.

```tsx
<span style={{ position: 'relative', display: 'inline-flex' }}>
  <GlowBot character="cloud" size={46} glowFit />
  <GlowBadge kind="count" ring="var(--sidebar)" style={{ position: 'absolute', right: '-6px', bottom: '-3px' }}>
    {3}
  </GlowBadge>
</span>
```

| `kind` | Shows |
|---|---|
| `working` | three dots that beat like the bot's `thinking` dots, without a background |
| `question`, `approval`, `takeover` | an amber question mark, shield or pointer |
| `queued` | a slate clock |
| `count` | its children, on violet |
| `failed` | a red cross |
| `done`, `ready` | a green check, or a plain green ball |

- `size`: the height, in pixels or as a CSS length, 18 by default. `color`: a customiser id or `#rrggbb` instead of
  the colour of the kind. On `working` it colours the dots,
  and the badge is only as tall as they are: 0.39 of `size`.
- `ring`: the colour of the page behind, for a ring that separates the badge from the avatar.
  `ringWidth` is in pixels.
- `glow`, `--bloub-glow` and `--bloub-rim` work as on `GlowBot`, with one difference: a badge
  with a `ring` has no glow unless you ask for it, because the ring already separates it.
- Children replace the sign, including the dots of `working`. See below.
- `ariaLabel`: without it, a screen reader reads only the children.

Badges are optional: `GlowBot` never draws one. To use your own icon, pass it as a child and
size it in `em`; `1.15em` matches the built-in signs. It takes the badge's text colour through
`currentColor`. `color` changes the badge itself.

```tsx
<GlowBadge kind="approval" color="#2d8cff" ariaLabel="Needs a key">
  <KeyIcon width="1.15em" height="1.15em" />
</GlowBadge>
```

The dots move in 24 fixed poses per 1.5 s, and all badges change pose at the same moment, so
many badges do not make the page draw more often than one. `paused` stops them, and they stay
still with `prefers-reduced-motion`.

## In an app

`size`, `fps`, `autoPause`, `paused`, `frozenAt`, `follow`, `initialPhase`, `eyeScale`,
`dotsHost`, `ariaLabel`, `class` and `style` work as on `PlushBot`, so replacing one with the
other is a change of `shape` to `character`, and of `expression` if it used felt sizes.

- **Vite.** Exclude the entry from dependency pre-bundling, as for the plush, or the image
  URLs break in dev:

  ```ts
  optimizeDeps: { exclude: ['@norbert_bodziony/bloub', '@norbert_bodziony/bloub/glow'] }
  ```

- **Other bundlers.** If yours does not emit the images, copy `dist/package/assets/` and
  pass its URL as `assetBase`. It must end with `/`.
- **Content Security Policy.** Allow `img-src 'self' data:`. A tinted body is a `data:`
  image. With `assetBase` on another origin, allow that origin and send CORS headers,
  since the tint reads the pixels.
- **Server rendering.** The default colours render on the server. Any other colour needs a
  canvas, so its body appears in the browser.

## Without a browser

`@norbert_bodziony/bloub/glow/appearance` has no DOM and no Solid, for React Native or an
image rendered on a server:

- `glowPieces(character)`: the images from back to front, with their boxes in the engine's
  frame, the square from -158 to 158. The eyes go right after `glow-corps-*`.
- `glowColors(character, { look, color, eyes })`: the 17-step ramp, and the colours of the
  eyes and of the halo. When `painted` is true, use `glow-corps-*` as it is. Otherwise tint
  `glow-gris-*`: `glowTable(ramp)` gives the colour of each grey level.
- `glowExpression(character, id)`: the face to give to the engine.
- `glowBadgeColors(kind, color)` and `glowBadgeGlyph(kind)`: the colours of a status badge, and
  its sign as a path in a square of 24.

`glow-halo-*` is a white mask to tint with `glow`, and `glow-aura-*` is the shorter one. `glow-lisere-*` is drawn as it is.

## Cost

Measured in Chrome with 30 avatars of 46 px at 30 fps, on one machine: the renderer
process used about the same CPU as with 30 `PlushBot`, and the GPU process used about half
as much. The halo adds 4 to 5 points of GPU process time.

## Images

`src/glow/assets/` holds 143 WebP images, 1.8 MB in all. A bot loads only its own
character's. How they are made: [tools/glow/README.md](../tools/glow/README.md).

## The gallery

`bun run dev`, then `/glow.html` (dev only) shows every character, look and size.
`#state=thinking&eyes=dark&clair&fige` opens one case: `clair` is the light page, `fige`
freezes the bots, and `t` sets the instant. `sans` removes the halo.

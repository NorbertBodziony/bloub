# tools/glow

What makes the images in `src/glow/assets/`. Nothing here runs at build time: the package
ships the finished `.webp` files.

| Image | What it is | Made by |
|---|---|---|
| `glow-gris-*` | the body in neutral grey, tinted at runtime | painted, then cut out |
| `glow-chapeau-*` | the accessory, when there is one | painted, then cut out |
| `glow-fond-*` | the part of the accessory behind the body, when there is one | painted, then cut out |
| `glow-corps-*` | the body in its default colours, shown without a canvas | `images.py` |
| `glow-halo-*` | the light around the outline, a white mask | `images.py` |
| `glow-aura-*` | the same light, shorter: it stays in the bot's square (`glowFit`). Chosen, not measured | `images.py` |
| `glow-lisere-*` | the bright line just inside the outline, a white mask | `images.py` |

```bash
python3 -I tools/glow/images.py   # needs numpy, scipy and pillow; also writes src/glow/cadres.ts
python3 -I tools/glow/images.py king bolt   # only these characters
bun tools/glow/assets.ts          # lists the images in src/glow/assets.ts
```

`cadres.json` holds what cannot be computed: where each painted piece sits in its 1254 px
source image, the colour ramp of its default look, and the box of the face. The ramp was measured on
the painted body, except for `king`, `planet`, `crystal`, `cat`, `bolt`, `heart`, `wizard`, `ghost`
and `bunny`: theirs was chosen, with more hues.

The halo's profile was measured on the reference video, in body widths. Those constants are
at the top of `images.py`.

## A new character

1. Paint the body with no face and the accessory, if any, on its own, both on white, then cut them out.
2. Add the pieces to `src/glow/assets/` and their entry to `cadres.json`.
3. Run the two commands above.
4. In `src/glow/catalogue.ts`, add its looks and its placement; the compiler asks for both. Its
   face comes from `src/glow/visage.ts`, turned to the side given by `sens`. Surprises are
   optional, in `src/glow/numeros.ts`.
5. Look at it in `/glow.html`, with every state, dark eyes and the light page.

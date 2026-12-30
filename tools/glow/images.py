"""Fabrique les images derivees des personnages lumineux, et `src/glow/cadres.ts`.

  <python avec numpy, scipy et pillow> -I tools/glow/images.py [id...]

Avec des ids, seuls ces personnages sont refaits ; les autres gardent leurs images et leur entree.

Entrees : `src/glow/assets/glow-{gris,chapeau,fond}-<id>.webp`, les pieces peintes, et
`cadres.json`, leur place dans l'image d'origine (1254 px de cote).
Sorties, dans le meme dossier :
- `glow-corps-<id>.webp`  : le corps dans sa couleur d'origine, pret a afficher sans canvas ;
- `glow-halo-<id>.webp`   : la lumiere autour, un masque blanc a teindre ;
- `glow-aura-<id>.webp`   : la meme, plus courte, qui tient dans le carre du bot (`glowFit`) ;
- `glow-lisere-<id>.webp` : le filet clair juste a l'interieur du contour.
"""
import json
import re
import sys
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path

import numpy as np
from PIL import Image
from scipy.ndimage import distance_transform_edt, uniform_filter

ICI = Path(__file__).resolve().parent
RACINE = ICI.parents[1] / 'src/glow'
IMAGES = RACINE / 'assets'

# Releve sur la video de reference, en largeurs de corps : 0,46 au contour, puis exp(-d / 0,19),
# eteint vers 0,55. Le filet, a l'interieur, tombe en exp(-d / 0,03).
BORD, CHUTE, FIN = 0.46, 0.19, 0.58
# L'aura, elle, est choisie : la place qui reste entre le contour et le bord du carre du bot.
AURA_CHUTE, AURA_FIN = 0.09, 0.14
LISERE, LISERE_CHUTE = 0.62, 0.03
# pixels d'image par pixel du cadre d'origine
ECHELLE_HALO, ECHELLE_AURA, ECHELLE_LISERE, ECHELLE_COUPE = 1 / 6, 1 / 4, 1 / 3, 0.5


def lin(v):
    v = np.asarray(v, float) / 255
    return np.where(v <= 0.04045, v / 12.92, ((v + 0.055) / 1.055) ** 2.4)


def enc(v):
    v = np.clip(v, 0, None)
    return 255 * np.clip(np.where(v <= 0.0031308, v * 12.92, 1.055 * v ** (1 / 2.4) - 0.055), 0, 1)


M1 = np.array([[0.4122214708, 0.5363325363, 0.0514459929], [0.2119034982, 0.6806995451, 0.1073969566], [0.0883024619, 0.2817188376, 0.6299787005]])
M2 = np.array([[0.2104542553, 0.793617785, -0.0040720468], [1.9779984951, -2.428592205, 0.4505937099], [0.0259040371, 0.7827717662, -0.808675766]])


def lab(rgb):
    return np.cbrt(lin(rgb) @ M1.T) @ M2.T


def rgb(l):
    return enc((l @ np.linalg.inv(M2).T) ** 3 @ np.linalg.inv(M1).T)


def feuille(boite, k, pieces):
    """les pieces posees dans `boite`, l'alpha seul, a l'echelle `k`"""
    x0, y0, w, h = boite
    W, H = round(w * k), round(h * k)
    a = np.zeros((H, W))
    for im, (x, y, pw, ph) in pieces:
        kx, ky = im.width / pw, im.height / ph
        t = im.getchannel('A').transform((W, H), Image.AFFINE, (kx / k, 0, (x0 - x) * kx, 0, ky / k, (y0 - y) * ky), Image.BICUBIC)
        p = np.asarray(t, float) / 255
        a = p + a * (1 - p)
    return a


def flou(a, r):
    return uniform_filter(a, 2 * r + 1, mode='nearest')


def blanc(a, nom):
    px = np.full((*a.shape, 4), 255, np.uint8)
    px[..., 3] = np.round(np.clip(a, 0, 1) * 255)
    Image.fromarray(px).save(IMAGES / nom, quality=80, method=6)


r1 = lambda b: '[' + ', '.join(f'{v:g}' for v in np.round(b, 2)) + ']'


def personnage(ident, c):
    """les images derivees d'un personnage, et son entree de `cadres.ts`"""
    ouvre = lambda genre: Image.open(IMAGES / f'glow-{genre}-{ident}.webp').convert('RGBA')
    gris = ouvre('gris')
    x, y, w, h = c['gris']
    # le corps d'origine : le gris passe par la rampe relevee sur la peinture
    px = np.asarray(gris).copy()
    rampe = lab(np.array([[int(s[i:i + 2], 16) for i in (1, 3, 5)] for s in c['rampe']]))
    q = np.arange(256) / 255 * 16
    n = np.minimum(15, q.astype(int))
    table = rgb(rampe[n] + (rampe[n + 1] - rampe[n]) * (q - n)[:, None])
    g = px[..., 0].copy()
    px[..., :3] = np.round(table[g])
    Image.fromarray(px).save(IMAGES / f'glow-corps-{ident}.webp', quality=92, method=6)
    # la hauteur des yeux sur la rampe : le gris moyen au milieu du visage
    fx, fy = c['visage'][:2]
    oeil = np.mean([g[round((fy - y) / h * g.shape[0]), round((fx + d - x) / w * g.shape[1])] for d in (-60, 0, 60)]) / 255 * 16
    # le personnage entier, coiffe comprise
    genres = [k for k in ('gris', 'chapeau', 'fond') if k in c]
    pieces = [(ouvre(k), c[k]) for k in genres]
    x0, y0 = min(c[k][0] for k in genres), min(c[k][1] for k in genres)
    x1, y1 = max(c[k][0] + c[k][2] for k in genres), max(c[k][1] + c[k][3] for k in genres)
    def lumiere(nom, chute, fin, fondu, k, r):
        m = fin * w + 24
        boite = [x0 - m, y0 - m, x1 - x0 + 2 * m, y1 - y0 + 2 * m]
        d = distance_transform_edt(feuille(boite, k, pieces) <= 127 / 255) / k / w
        e = np.clip((fin - d) / fondu, 0, 1)
        blanc(flou(flou(BORD * np.exp(-d / chute) * e * e * (3 - 2 * e), r), r), f'glow-{nom}-{ident}.webp')
        return boite

    halo = lumiere('halo', CHUTE, FIN, 0.3, ECHELLE_HALO, 2)
    aura = lumiere('aura', AURA_CHUTE, AURA_FIN, AURA_FIN, ECHELLE_AURA, 1)
    # une marge autour, sinon le bord de l'image compte comme du plein
    lisere = [x0 - 12, y0 - 12, x1 - x0 + 24, y1 - y0 + 24]
    d = distance_transform_edt(feuille(lisere, ECHELLE_LISERE, pieces) >= 128 / 255) / ECHELLE_LISERE
    a = flou(LISERE * np.exp(-np.clip(d - 4, 0, None) / w / LISERE_CHUTE), 1)
    # coupe par le vrai contour, plus fin : la lumiere ne sort jamais du personnage
    coupe = feuille(lisere, ECHELLE_COUPE, pieces)
    a = np.asarray(Image.fromarray(a.astype(np.float32)).resize(coupe.shape[::-1], Image.BICUBIC)) * coupe
    blanc(a, f'glow-lisere-{ident}.webp')
    champs = [f'corps: {r1(c["gris"])}'] + [f'{k}: {r1(c[k])}' for k in ('chapeau', 'fond') if k in c]
    champs += [f'halo: {r1(halo)}', f'aura: {r1(aura)}', f'lisere: {r1(lisere)}', f'visage: {r1(c["visage"])}', f'oeil: {oeil:.3f}']
    champs.append('rampe: [' + ', '.join(f"'{v}'" for v in c['rampe']) + ']')
    return f'  {ident}: {{\n    ' + ',\n    '.join(champs) + '\n  }'


def main():
    cadres = json.loads((ICI / 'cadres.json').read_text())
    # un personnage par coeur, sans prendre toute la machine
    choisis = sys.argv[1:] or list(cadres)
    with ProcessPoolExecutor(5) as pool:
        faits = dict(zip(choisis, pool.map(personnage, choisis, [cadres[k] for k in choisis])))
    if len(faits) < len(cadres):
        avant = (RACINE / 'cadres.ts').read_text()
        faits = {k: v for v, k in re.findall(r'^(  (\w+): \{\n.*?\n  \})', avant, re.S | re.M)} | faits
    lignes = [faits[k] for k in cadres]
    (RACINE / 'cadres.ts').write_text(
        '// Genere par tools/glow/images.py : ne pas editer a la main.\n'
        '// La place de chaque image dans le cadre d\'origine (x, y, largeur, hauteur), le milieu du\n'
        '// visage et son rayon, la hauteur des yeux sur la rampe, et la rampe relevee sur la peinture.\n'
        'type Boite = readonly [number, number, number, number]\n'
        'export interface Cadre {\n  corps: Boite\n  chapeau?: Boite\n  fond?: Boite\n  halo: Boite\n  aura: Boite\n  lisere: Boite\n'
        '  visage: readonly [number, number, number]\n  oeil: number\n  rampe: readonly string[]\n}\n'
        'export const CADRES = {\n' + ',\n'.join(lignes) + '\n} satisfies Record<string, Cadre>\n'
    )


if __name__ == '__main__':
    main()

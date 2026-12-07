"""Découpe les six poses de la planche HD détourée du personnage (envoyée par le porteur le 07/12/2026)
dans app/assets/personnage/hd/. Découpage seul : aucune mise à l'échelle, aucune retouche du dessin.
Usage : python3 outils/poses_hd.py"""
from PIL import Image
import numpy as np
SRC = 'design/personnage-hd/planche-six-poses-detouree.png'
NOMS = [['salut', 'tend', 'montre'], ['pouce-ok', 'paquet', 'barquette']]
im = np.array(Image.open(SRC).convert('RGBA'))
a = im[:, :, 3].astype(int)
a[a >= 250] = 255; a[a < 6] = 0  # la planche est opaque à 253 : on la rend vraiment opaque
im[:, :, 3] = a
H, W = a.shape
for r, ligne in enumerate(NOMS):
    for k, nom in enumerate(ligne):
        y0, y1, x0, x1 = r * H // 2, (r + 1) * H // 2, k * W // 3, (k + 1) * W // 3
        cel = a[y0:y1, x0:x1] > 128
        ys, xs = np.where(cel)
        b = (max(0, x0 + xs.min() - 4), max(0, y0 + ys.min() - 4), min(W, x0 + xs.max() + 5), min(H, y0 + ys.max() + 5))
        Image.fromarray(im).crop(b).save(f'app/assets/personnage/hd/{nom}.png', optimize=True)
        print(nom, b[2] - b[0], 'x', b[3] - b[1])

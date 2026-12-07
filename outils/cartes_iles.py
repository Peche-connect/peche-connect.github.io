"""Dessine les cartes maison de la Guadeloupe, de Saint-Martin et de Saint-Barthélemy
(même style que la carte de la Martinique : île blanche, mer #ddeaf2).
Source : trait de côte OpenStreetMap (© contributeurs OSM, ODbL), via le paquet npm
@geo-maps/countries-land-100m (fichier map.geo.json, résolution 100 m).
Saint-Barthélemy : contour plus fin de geoBoundaries (gbOpen BLM ADM0, issu d'OSM).
Usage : python3 outils/cartes_iles.py /chemin/map.geo.json /chemin/geoBoundaries-BLM-ADM0.geojson
Affiche, pour chaque île, les réglages à recopier dans src/components/CarteIle.tsx."""
import json, math, sys
from PIL import Image, ImageDraw, ImageFilter

ILES = {  # (bornes), fichier source (0 ou 1), lissage
    'guadeloupe': ((-61.86, -60.95, 15.80, 16.54), 0, 1),
    'saint-martin': ((-63.17, -62.99, 17.99, 18.135), 0, 3),
    'saint-barthelemy': ((-62.885, -62.785, 17.865, 17.94), 1, 1),
}
MER, TERRE, LONG = (221, 234, 242), (255, 255, 255), 2000  # côté le plus long, en pixels

def chaikin(pts, n=3):
    for _ in range(n):
        q = []
        for i in range(len(pts)):
            a, b = pts[i], pts[(i + 1) % len(pts)]
            q += [(0.75 * a[0] + 0.25 * b[0], 0.75 * a[1] + 0.25 * b[1]), (0.25 * a[0] + 0.75 * b[0], 0.25 * a[1] + 0.75 * b[1])]
        pts = q
    return pts

def anneaux_de(chemin):
    out = []
    for f in json.load(open(chemin))['features']:
        g = f['geometry']
        for p in (g['coordinates'] if g['type'] == 'MultiPolygon' else [g['coordinates']]):
            out.append(p[0])
    return out
sources = [anneaux_de(x) for x in sys.argv[1:3]]

for nom, ((lo0, lo1, la0, la1), src, lisse) in ILES.items():
    anneaux = sources[src]
    c = math.cos(math.radians((la0 + la1) / 2))
    w_deg, h_deg = (lo1 - lo0) * c, la1 - la0
    k = LONG / max(w_deg, h_deg)  # pixels par degré de latitude
    W, H = round(w_deg * k), round(h_deg * k)
    S = 3  # suréchantillonnage pour des bords lisses
    im = Image.new('RGB', (W * S, H * S), MER); dr = ImageDraw.Draw(im)
    for r in anneaux:
        if not any(lo0 - .05 < x < lo1 + .05 and la0 - .05 < y < la1 + .05 for x, y in r): continue
        pts = [((x - lo0) * c * k * S, (la1 - y) * k * S) for x, y in r[:-1]]
        dr.polygon(chaikin(pts, lisse), fill=TERRE, outline=TERRE, width=3 * S)  # le contour bouche la couture entre parties française et néerlandaise
    im = im.resize((W, H), Image.LANCZOS)
    im.save(f'app/assets/cartes/{nom}.png', optimize=True)
    # repère en unités = pixels / 2 (fichier en double résolution, comme la Martinique)
    a, b = c * k / 2, k / 2
    print(f"{nom}: W={W/2:.0f}, H={H/2:.0f}, proj x = {a:.3f} * (lon - ({lo0})), y = {b:.3f} * ({la1} - lat)")

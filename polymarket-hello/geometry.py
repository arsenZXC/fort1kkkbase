"""Turns the official Polymarket SVG into geometry.json: icon, its six strokes, inner triangles, letters.
Units: 1 = 80 svg px, origin = icon centre, y up."""
import re, json
from shapely.geometry import Polygon, MultiPolygon
S = 1/80; CX, CY = 68.07, 84.0
src = open('brand-wordmark.svg').read()
paths = re.findall(r'<path[^>]*?\bd="([^"]+)"', src)

def flatten(d, n=10):
    tok = re.findall(r'[MLHVCZ]|-?\d*\.?\d+(?:e-?\d+)?', d); i = 0; cur = (0, 0); out = []; ring = []; cmd = ''
    def num():
        nonlocal i; i += 1; return float(tok[i-1])
    while i < len(tok):
        if tok[i] in 'MLHVCZ': cmd = tok[i]; i += 1
        if cmd == 'Z': out.append(ring); continue
        if cmd == 'M': cur = (num(), num()); ring = [cur]; cmd = 'L'; continue
        if cmd == 'C':
            a, b, c = [(num(), num()) for _ in range(3)]
            for k in range(1, n+1):
                u = k/n; w = 1-u
                ring.append(tuple(w**3*cur[j]+3*w*w*u*a[j]+3*w*u*u*b[j]+u**3*c[j] for j in (0, 1)))
            cur = c; continue
        cur = (num(), num()) if cmd == 'L' else (num(), cur[1]) if cmd == 'H' else (cur[0], num())
        ring.append(cur)
    return [r for r in out if len(r) > 2]

def evenodd(rings):
    g = Polygon()
    for r in rings: g = g.symmetric_difference(Polygon(r).buffer(0))
    return g
def pack(g):
    g = g.simplify(.02)
    f = lambda r: [[round((x-CX)*S, 5), round(-(y-CY)*S, 5)] for x, y in list(r.coords)[:-1]]
    return {'outer': f(g.exterior), 'holes': [f(r) for r in g.interiors], 'c': [round((g.centroid.x-CX)*S, 5), round(-(g.centroid.y-CY)*S, 5)]}
def biggest(g): return max(g.geoms, key=lambda a: a.area) if isinstance(g, MultiPolygon) else g

rings = flatten(paths[1]); icon = evenodd(rings)
xl, xr, B = 15.1738, 120.966, 400
cut = {'cap': [(-9, -B), (xl, -B), (xl, B), (-9, B)], 'base': [(xr, -B), (150, -B), (150, B), (xr, B)],
 'd1': [(xl, -B), (xr, -B), (xr, 19.6553), (27.9033, 45.7725), (xl, 45.7725)],
 'd2': [(xl, 45.7725), (27.9033, 45.7725), (xr, 71.8877), (xr, 84), (108.217, 84), (xl, 57.8887)],
 'd3': [(xl, 122.228), (27.9043, 122.228), (xr, 96.1133), (xr, 84), (108.217, 84), (xl, 110.111)],
 'd4': [(xl, B), (xr, B), (xr, 148.345), (27.9043, 122.228), (xl, 122.228)]}
bars = {k: biggest(Polygon(v).intersection(icon)) for k, v in cut.items()}
from shapely.ops import unary_union
print('strokes vs icon, area diff:', unary_union([b.buffer(1e-4) for b in bars.values()]).symmetric_difference(icon).area)
eye = {k: Polygon(r).buffer(-5.5).buffer(2.5) for k, r in zip(('top', 'mid', 'bot'), (rings[3], rings[2], rings[1]))}
w = evenodd(flatten(paths[0])); letters = sorted(w.geoms, key=lambda g: g.bounds[0]); print('letters', len(letters))
# on-curve anchor points of every letter, for the 'pen tool' look
def anchors(d):
    tok = re.findall(r'[MLHVCZ]|-?\d*\.?\d+(?:e-?\d+)?', d); i = 0; cur = (0, 0); out = []; c = ''
    while i < len(tok):
        if tok[i] in 'MLHVCZ': c = tok[i]; i += 1
        if c == 'Z': continue
        n = {'M': 2, 'L': 2, 'H': 1, 'V': 1, 'C': 6}[c]; v = [float(q) for q in tok[i:i+n]]; i += n
        cur = (v[0], cur[1]) if c == 'H' else (cur[0], v[0]) if c == 'V' else (v[-2], v[-1]); out.append(cur)
        if c == 'M': c = 'L'
    return out
from shapely.geometry import Point
pts = anchors(paths[0]); pen = [[[round((x-CX)*S, 5), round(-(y-CY)*S, 5)] for x, y in pts if g.buffer(1).contains(Point(x, y))] for g in letters]
print({k: [round(q) for q in v.bounds] for k, v in eye.items()})
json.dump({'icon': pack(icon), 'plate': pack(Polygon(rings[0]).buffer(-3)), 'bars': {k: pack(v) for k, v in bars.items()},
 'eyes': {k: pack(v) for k, v in eye.items()}, 'letters': [dict(pack(g), pen=pen[i]) for i, g in enumerate(letters)]}, open('geometry.json', 'w'))

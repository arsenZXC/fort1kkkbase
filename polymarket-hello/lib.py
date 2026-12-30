"""Shared helpers: exact Polymarket geometry from the official SVG, materials, easing, render setup."""
import bpy, re, math, os, sys
import numpy as np
from mathutils import Vector, Euler, Quaternion
from shapely.geometry import Polygon, MultiPolygon
from shapely.ops import unary_union

HERE = os.path.dirname(os.path.abspath(__file__))
S = 1/80.0            # svg units -> scene units
CX, CY = 68.07, 84.0  # icon centre in svg units

# ---------- easing ----------
def clamp(x, a=0., b=1.): return max(a, min(b, x))
def seg(t, a, b): return clamp((t-a)/(b-a))
def smooth(x): x = clamp(x); return x*x*x*(x*(6*x-15)+10)
def out3(x): x = clamp(x); return 1-(1-x)**3
def out5(x): x = clamp(x); return 1-(1-x)**5
def in3(x): x = clamp(x); return x**3
def back(x, s=1.4): x = clamp(x)-1; return 1+(s+1)*x**3+s*x**2
def lerp(a, b, k): return a+(b-a)*k
def spring(t, f=2.2, d=5.0):
    """0 -> 1 with an overshoot; t in seconds"""
    return 0. if t <= 0 else 1-math.exp(-d*t)*math.cos(2*math.pi*f*t)
def ring(t, f=3., d=6.):
    """impulse response, 0 at t=0"""
    return 0. if t <= 0 else math.exp(-d*t)*math.sin(2*math.pi*f*t)
def pchip(keys):
    from scipy.interpolate import PchipInterpolator, CubicSpline
    ts = [k[0] for k in keys]; v = np.array([k[1] for k in keys], float)
    f = CubicSpline(ts, v, bc_type='clamped')
    return lambda t: f(clamp(t, ts[0], ts[-1]))
def track(keys):
    from scipy.interpolate import PchipInterpolator
    ts = [k[0] for k in keys]; v = np.array([k[1] for k in keys], float)
    f = PchipInterpolator(ts, v)
    return lambda t: f(clamp(t, ts[0], ts[-1]))

# ---------- svg ----------
def svg_paths():
    s = open(os.path.join(HERE, 'brand-wordmark.svg')).read()
    return re.findall(r'<path[^>]*?\bd="([^"]+)"', s)

def flatten(d, n=14):
    tok = re.findall(r'[MLHVCZ]|-?\d*\.?\d+(?:e-?\d+)?', d)
    i = 0; cur = (0, 0); out = []; ring_ = []; cmd = None
    def num():
        nonlocal i; v = float(tok[i]); i += 1; return v
    while i < len(tok):
        if tok[i] in 'MLHVCZ': cmd = tok[i]; i += 1
        if cmd == 'Z':
            out.append(ring_); ring_ = []; continue
        if cmd == 'M': cur = (num(), num()); ring_ = [cur]; cmd = 'L'
        elif cmd == 'L': cur = (num(), num()); ring_.append(cur)
        elif cmd == 'H': cur = (num(), cur[1]); ring_.append(cur)
        elif cmd == 'V': cur = (cur[0], num()); ring_.append(cur)
        elif cmd == 'C':
            a = (num(), num()); b = (num(), num()); c = (num(), num())
            for k in range(1, n+1):
                u = k/n; w = 1-u
                ring_.append(tuple(w**3*cur[j]+3*w*w*u*a[j]+3*w*u*u*b[j]+u**3*c[j] for j in (0, 1)))
            cur = c
    return [r for r in out if len(r) > 2]

def evenodd(rings):
    g = Polygon()
    for r in rings: g = g.symmetric_difference(Polygon(r).buffer(0))
    return g

def icon_shape(): return evenodd(flatten(svg_paths()[1]))
def outer_shape(): return Polygon(flatten(svg_paths()[1])[0])
HOLES = {  # official inner triangles
    'top': [(27.9033, 45.7725), (120.966, 71.8877), (120.966, 19.6553)],
    'mid': [(15.1738, 110.111), (108.217, 84), (15.1738, 57.8887)],
    'bot': [(27.9043, 122.228), (120.966, 148.345), (120.966, 96.1133)]}

def bars():
    """icon cut into its six strokes; the union is the official icon"""
    xl, xr = 15.1738, 120.966; B = 400
    cut = {
     'cap':  [(-9, -B), (xl, -B), (xl, B), (-9, B)],
     'base': [(xr, -B), (150, -B), (150, B), (xr, B)],
     'd1':   [(xl, -B), (xr, -B), (xr, 19.6553), (27.9033, 45.7725), (xl, 45.7725)],
     'd2':   [(xl, 45.7725), (27.9033, 45.7725), (xr, 71.8877), (xr, 84), (108.217, 84), (xl, 57.8887)],
     'd3':   [(xl, 122.228), (27.9043, 122.228), (xr, 96.1133), (xr, 84), (108.217, 84), (xl, 110.111)],
     'd4':   [(xl, B), (xr, B), (xr, 148.345), (27.9043, 122.228), (xl, 122.228)]}
    ic = icon_shape()
    r = {k: Polygon(v).intersection(ic) for k, v in cut.items()}
    return {k: max(g.geoms, key=lambda a: a.area) if isinstance(g, MultiPolygon) else g for k, g in r.items()}

# ---------- mesh ----------
def shape_obj(name, g, depth=.14, bevel=.02, inset=0., center=(CX, CY), origin=None, mat=None, res=3):
    """extrude a shapely shape (svg coords) into a bevelled mesh facing -Y, Z up. origin = svg point used as pivot"""
    if inset: g = g.buffer(-inset, join_style='mitre')
    o = origin or center
    cu = bpy.data.curves.new(name, 'CURVE'); cu.dimensions = '2D'; cu.fill_mode = 'BOTH'
    cu.extrude = depth-bevel; cu.bevel_depth = bevel; cu.bevel_resolution = res; cu.offset = -bevel
    for p in (g.geoms if isinstance(g, MultiPolygon) else [g]):
        p = p.simplify(.03)
        for r in [p.exterior, *p.interiors]:
            c = list(r.coords)[:-1]
            sp = cu.splines.new('POLY'); sp.points.add(len(c)-1); sp.use_cyclic_u = True
            for q, (x, y) in zip(sp.points, c): q.co = ((x-o[0])*S, -(y-o[1])*S, 0, 1)
    tmp = bpy.data.objects.new(name+'_c', cu); bpy.context.collection.objects.link(tmp)
    me = bpy.data.meshes.new_from_object(tmp.evaluated_get(bpy.context.evaluated_depsgraph_get()))
    bpy.data.objects.remove(tmp)
    v = np.empty(len(me.vertices)*3, 'f'); me.vertices.foreach_get('co', v); v = v.reshape(-1, 3)
    v = np.stack([v[:, 0], -v[:, 2], v[:, 1]], 1)      # stand it up in XZ
    me.vertices.foreach_set('co', v.ravel()); me.update()
    ob = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(ob)
    ob.location = ((o[0]-center[0])*S, 0, -(o[1]-center[1])*S)
    if mat:
        me.materials.clear(); me.materials.append(mat)
    for p in me.polygons: p.use_smooth = False
    return ob

def empty(name, parent=None):
    e = bpy.data.objects.new(name, None); bpy.context.collection.objects.link(e)
    if parent: e.parent = parent
    return e

def srgb(h):
    h = h.lstrip('#'); c = [int(h[i:i+2], 16)/255 for i in (0, 2, 4)]
    return tuple(x/12.92 if x <= .04045 else ((x+.055)/1.055)**2.4 for x in c)
BLUE = srgb('2E5CFF')

def area(name, loc, target, size, power, color, sy=None):
    l = bpy.data.lights.new(name, 'AREA'); l.energy = power; l.color = color; l.size = size
    if sy: l.shape = 'RECTANGLE'; l.size_y = sy
    o = bpy.data.objects.new(name, l); bpy.context.collection.objects.link(o)
    aim(o, loc, target); return o

def aim(o, loc, target, roll=0.):
    o.location = loc
    q = (Vector(target)-Vector(loc)).to_track_quat('-Z', 'Y')
    o.rotation_mode = 'QUATERNION'; o.rotation_quaternion = q @ Quaternion((0, 0, 1), roll)

# ---------- scene ----------
def new_scene(w, h, spp, fps):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene; sc.render.engine = 'CYCLES'; c = sc.cycles
    c.device = 'CPU'; c.samples = spp; c.use_adaptive_sampling = True; c.adaptive_threshold = .03
    c.use_denoising = True; c.denoiser = 'OPENIMAGEDENOISE'
    c.max_bounces = 4; c.diffuse_bounces = 1; c.glossy_bounces = 3; c.transmission_bounces = 2; c.transparent_max_bounces = 6
    c.caustics_reflective = False; c.caustics_refractive = False; c.sample_clamp_indirect = 4
    sc.render.use_persistent_data = True
    sc.render.resolution_x, sc.render.resolution_y = w, h; sc.render.fps = fps
    sc.render.use_motion_blur = True; sc.render.motion_blur_shutter = .5
    sc.view_settings.view_transform = 'Standard'
    im = sc.render.image_settings; im.file_format = 'OPEN_EXR'; im.color_depth = '16'; im.color_mode = 'RGB'; im.exr_codec = 'DWAA'
    wd = bpy.data.worlds.new('w'); sc.world = wd; wd.use_nodes = True
    cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); bpy.context.collection.objects.link(cam); sc.camera = cam
    cam.data.sensor_width = 36
    return sc, cam

def mat_new(name):
    m = bpy.data.materials.new(name); m.use_nodes = True
    return m, m.node_tree.nodes, m.node_tree.links

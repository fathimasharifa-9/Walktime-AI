"""
Virupaksha Temple complex, Hampi: parametric architectural model.

Run headless:
    blender -b --factory-startup -P tools/blender/hampi_virupaksha/build.py -- [--render preview.png]

Writes:
    frontend/public/models/hampi-virupaksha.glb
    reference/hampi-virupaksha/model_manifest.json

Coordinates
-----------
All geometry is authored in the temple's own frame, in metres:
    +X = along the temple axis towards the east gopuram ("east")
    +Y = "north", +Z = up, origin = centre of the OpenStreetMap enclosure outline.
The whole model is then rotated by AXIS_DEG so that +Y is true north. The
temple axis is 4.84 degrees off true east-west, measured from the OSM outline
of the north enclosure wall (way 84012652).

Basis of each dimension
-----------------------
"OSM"   measured from OpenStreetMap footprints (reference/.../osm_footprints.json)
"PUB"   published figure (see reference/hampi-virupaksha/SOURCES.md)
"PHOTO" proportion read from photographs on Wikimedia Commons
"INF"   inferred; no source found. These are flagged in the component data.
"""
import bpy
import bmesh
import json
import math
import os
import sys
from mathutils import Matrix, Vector

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, "..", "..", ".."))
OUT_GLB = os.path.join(ROOT, "frontend", "public", "models", "hampi-virupaksha.glb")
OUT_MANIFEST = os.path.join(ROOT, "reference", "hampi-virupaksha", "model_manifest.json")

AXIS_DEG = -4.84  # OSM

# ---------------------------------------------------------------------------
# Geometry kit: every primitive is appended to a bmesh keyed by
# (component id, material), so each component exports as a few merged meshes.
# ---------------------------------------------------------------------------
_stack = [Matrix.Rotation(math.radians(AXIS_DEG), 4, "Z")]
_parts = {}


class frame:
    """Local coordinate frame: translate, then rotate about Z (degrees)."""

    def __init__(self, x=0.0, y=0.0, z=0.0, rot=0.0):
        self.m = Matrix.Translation((x, y, z)) @ Matrix.Rotation(math.radians(rot), 4, "Z")

    def __enter__(self):
        _stack.append(_stack[-1] @ self.m)

    def __exit__(self, *exc):
        _stack.pop()


def M():
    return _stack[-1]


def bm_of(cid, mat):
    key = (cid, mat)
    if key not in _parts:
        _parts[key] = bmesh.new()
    return _parts[key]


def box(cid, mat, x0, x1, y0, y1, z0, z1):
    m = (
        M()
        @ Matrix.Translation(((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2))
        @ Matrix.Diagonal((abs(x1 - x0), abs(y1 - y0), abs(z1 - z0), 1))
    )
    bmesh.ops.create_cube(bm_of(cid, mat), size=1.0, matrix=m)


def cbox(cid, mat, cx, cy, z0, sx, sy, sz):
    box(cid, mat, cx - sx / 2, cx + sx / 2, cy - sy / 2, cy + sy / 2, z0, z0 + sz)


def cyl(cid, mat, cx, cy, z0, h, r1, r2=None, segs=8, smooth=False):
    m = M() @ Matrix.Translation((cx, cy, z0 + h / 2)) @ Matrix.Rotation(math.pi / segs, 4, "Z")
    res = bmesh.ops.create_cone(
        bm_of(cid, mat), cap_ends=True, cap_tris=False, segments=segs,
        radius1=r1, radius2=(r1 if r2 is None else r2), depth=h, matrix=m,
    )
    if smooth:
        for v in res["verts"]:
            for f in v.link_faces:
                if len(f.verts) == 4:
                    f.smooth = True


def disc_y(cid, mat, cx, cy, cz, r, thick, segs=14):
    """Upright disc whose axis runs along Y (gable-end arch of a barrel roof)."""
    m = M() @ Matrix.Translation((cx, cy, cz)) @ Matrix.Rotation(math.pi / 2, 4, "X")
    bmesh.ops.create_cone(bm_of(cid, mat), cap_ends=True, cap_tris=False, segments=segs,
                          radius1=r, radius2=r, depth=thick, matrix=m)


def frustum(cid, mat, cx, cy, z0, h, ax, ay, bx, by):
    """Rectangular frustum: ax*ay at the bottom, bx*by at the top."""
    bm, m = bm_of(cid, mat), M()
    vs = []
    for sx, sy, z in ((ax, ay, z0), (bx, by, z0 + h)):
        for dx, dy in ((-1, -1), (1, -1), (1, 1), (-1, 1)):
            vs.append(bm.verts.new(m @ Vector((cx + dx * sx / 2, cy + dy * sy / 2, z))))
    b, t = vs[:4], vs[4:]
    bm.faces.new(b[::-1])
    bm.faces.new(t)
    for i in range(4):
        bm.faces.new((b[i], b[(i + 1) % 4], t[(i + 1) % 4], t[i]))


def dome(cid, mat, cx, cy, z0, rx, ry, rz, segs=10):
    bm = bm_of(cid, mat)
    m = M() @ Matrix.Translation((cx, cy, z0)) @ Matrix.Diagonal((rx, ry, rz, 1))
    res = bmesh.ops.create_uvsphere(bm, u_segments=segs, v_segments=8, radius=1.0, matrix=m)
    inv = m.inverted()
    low = [v for v in res["verts"] if (inv @ v.co).z < -1e-4]
    keep = [v for v in res["verts"] if v not in low]
    bmesh.ops.delete(bm, geom=low, context="VERTS")
    for v in keep:
        if v.is_valid:
            for f in v.link_faces:
                f.smooth = True


def barrel(cid, mat, cx, cy, z0, length, width, height, segs=8, axis="y"):
    """Half-elliptical vault. `length` runs along `axis`."""
    bm, m = bm_of(cid, mat), M()
    prof = [(-math.cos(math.pi * i / segs) * width / 2, math.sin(math.pi * i / segs) * height)
            for i in range(segs + 1)]
    ends = []
    for s in (-1, 1):
        ring = []
        for u, z in prof:
            p = (cx + u, cy + s * length / 2, z0 + z) if axis == "y" else (cx + s * length / 2, cy + u, z0 + z)
            ring.append(bm.verts.new(m @ Vector(p)))
        ends.append(ring)
    a, b = ends
    for i in range(segs):
        bm.faces.new((a[i], a[i + 1], b[i + 1], b[i])).smooth = True
    bm.faces.new(a)
    bm.faces.new(b[::-1])


# ---------------------------------------------------------------------------
# Architectural modules
# ---------------------------------------------------------------------------
def pillar(cid, mat, x, y, z0, h=3.4, s=0.55):
    """Vijayanagara composite pillar: square blocks alternating with octagonal
    sections, under a bracket capital. Proportions from photographs (PHOTO)."""
    k = h / 3.4
    cbox(cid, mat, x, y, z0, s * 1.15, s * 1.15, 0.25 * k)
    cbox(cid, mat, x, y, z0 + 0.25 * k, s, s, 0.75 * k)
    cyl(cid, mat, x, y, z0 + 1.0 * k, 0.55 * k, s * 0.5)
    cbox(cid, mat, x, y, z0 + 1.55 * k, s, s, 0.45 * k)
    cyl(cid, mat, x, y, z0 + 2.0 * k, 0.5 * k, s * 0.48)
    cbox(cid, mat, x, y, z0 + 2.5 * k, s, s, 0.4 * k)
    cbox(cid, mat, x, y, z0 + 2.9 * k, s * 1.5, s * 1.5, 0.2 * k)
    cbox(cid, mat, x, y, z0 + 3.1 * k, s * 2.4, s * 0.7, 0.3 * k)
    cbox(cid, mat, x, y, z0 + 3.1 * k, s * 0.7, s * 2.4, 0.3 * k)


def kuta(cid, mat, x, y, z0, s, h):
    """Square miniature shrine with a domed roof (corner element of a parapet)."""
    cbox(cid, mat, x, y, z0, s, s, h * 0.5)
    cbox(cid, mat, x, y, z0 + h * 0.5, s * 1.2, s * 1.2, h * 0.08)
    dome(cid, mat, x, y, z0 + h * 0.58, s * 0.55, s * 0.55, h * 0.36, segs=8)
    cyl(cid, mat, x, y, z0 + h * 0.92, h * 0.16, s * 0.09, 0.0, segs=6)


def shala(cid, mat, x, y, z0, length, s, h, axis):
    """Oblong miniature shrine with a barrel roof (centre element of a parapet)."""
    if axis == "y":
        cbox(cid, mat, x, y, z0, s, length, h * 0.5)
        cbox(cid, mat, x, y, z0 + h * 0.5, s * 1.2, length * 1.04, h * 0.08)
    else:
        cbox(cid, mat, x, y, z0, length, s, h * 0.5)
        cbox(cid, mat, x, y, z0 + h * 0.5, length * 1.04, s * 1.2, h * 0.08)
    barrel(cid, mat, x, y, z0 + h * 0.58, length, s * 1.05, h * 0.36, segs=6, axis=axis)


def hara(cid, mat, z, sx, sy, s, h):
    """Parapet of miniature shrines around a rectangle sx (along X) by sy (along Y)."""
    ex, ey = sx / 2 - s / 2, sy / 2 - s / 2
    for dx in (-1, 1):
        for dy in (-1, 1):
            kuta(cid, mat, dx * ex, dy * ey, z, s, h)
    for dx in (-1, 1):  # faces at +/-X, running along Y
        shala(cid, mat, dx * ex, 0, z, sy * 0.3, s, h * 1.1, "y")
        if sy > 6 * s:
            off = sy * 0.15 + (ey - sy * 0.15) / 2
            for dy in (-1, 1):
                kuta(cid, mat, dx * ex, dy * off, z, s * 0.85, h * 0.9)
    for dy in (-1, 1):  # faces at +/-Y, running along X
        shala(cid, mat, 0, dy * ey, z, sx * 0.34, s, h * 1.1, "x")


def pilasters(cid, mat, z0, z1, sx, sy, spacing=1.6, w=0.24, proud=0.11, skip_y=0.0):
    """Shallow pilaster strips on all four faces of a block sx by sy."""
    ny = max(3, int(sy / spacing))
    for i in range(ny + 1):
        y = -sy / 2 + sy * i / ny
        if abs(y) < skip_y:
            continue
        for dx in (-1, 1):
            cbox(cid, mat, dx * (sx / 2 + proud / 2), y, z0, proud, w, z1 - z0)
    nx = max(2, int(sx / spacing))
    for i in range(nx + 1):
        x = -sx / 2 + sx * i / nx
        for dy in (-1, 1):
            cbox(cid, mat, x, dy * (sy / 2 + proud / 2), z0, w, proud, z1 - z0)


def gopuram(cid, w, d, total_h, base_storeys, storey_h, n_tiers, pass_w, pass_h, body,
            top_w=0.33, top_d=0.30, finials=3):
    """Gateway tower. Local frame: passage along X, width `w` along Y, depth `d` along X.

    A stone base of `base_storeys` vertical storeys carries `n_tiers` diminishing
    brick-and-stucco storeys, each ringed by a parapet of miniature shrines, and a
    barrel-vaulted crown with horseshoe gable ends.
    """
    g = "granite"
    hw, hd = w / 2, d / 2
    base_h = base_storeys * storey_h

    # Stone base: two piers either side of a real passage, bridged above it.
    for sgn in (-1, 1):
        ya, yb = sorted((sgn * pass_w / 2, sgn * hw))
        oa = 0.45 if sgn < 0 else 0.0
        ob = 0.45 if sgn > 0 else 0.0
        box(cid, g, -hd - 0.45, hd + 0.45, ya - oa, yb + ob, 0, 0.5)
        box(cid, g, -hd - 0.25, hd + 0.25, ya - oa * 0.55, yb + ob * 0.55, 0.5, 1.0)
        box(cid, g, -hd, hd, ya, yb, 1.0, base_h)
        for s in range(1, base_storeys):  # intermediate cornices stop at the passage
            z = s * storey_h
            box(cid, g, -hd - 0.4, hd + 0.4, ya - oa * 0.9, yb + ob * 0.9, z - 0.3, z)
    box(cid, g, -hd, hd, -pass_w / 2, pass_w / 2, pass_h, base_h)
    box(cid, g, -hd - 0.5, hd + 0.5, -hw - 0.5, hw + 0.5, base_h - 0.35, base_h)
    pilasters(cid, g, 1.0, base_h - 0.35, d, w, spacing=1.9, w=0.36, proud=0.14, skip_y=pass_w / 2 + 0.9)
    for dx in (-1, 1):  # door frame on both faces
        x = dx * (hd + 0.1)
        for dy in (-1, 1):
            cbox(cid, g, x, dy * (pass_w / 2 + 0.3), 0, 0.5, 0.6, pass_h)
        cbox(cid, g, x, 0, pass_h, 0.5, pass_w + 1.8, 0.7)

    # Diminishing storeys.
    crown_w, crown_d = w * top_w, d * top_d
    k = crown_d / 5.0
    neck_h, crown_h, finial_h = 1.0 * k, crown_d * 0.62, 1.5 * k
    tiers_h = total_h - base_h - neck_h - crown_h - finial_h
    r = 0.93
    h0 = tiers_h * (1 - r) / (1 - r ** n_tiers)
    w0, d0 = w - 1.2, d - 1.2
    w1, d1 = crown_w * 1.18, crown_d * 1.25

    def dims(i):
        t = i / max(1, n_tiers - 1)
        return w0 + (w1 - w0) * t, d0 + (d1 - d0) * t

    z = base_h
    for i in range(n_tiers):
        hi = h0 * r ** i
        wi, di = dims(i)
        wn, dn = dims(i + 1) if i + 1 < n_tiers else (crown_w, crown_d * 0.9)
        cs = hi / 4.0
        with frame(0, 0, z):
            box(cid, body, -di / 2, di / 2, -wi / 2, wi / 2, 0, hi)
            box(cid, body, -di / 2 - 0.35 * cs, di / 2 + 0.35 * cs, -wi / 2 - 0.35 * cs, wi / 2 + 0.35 * cs,
                hi - 0.28 * cs, hi)
            box(cid, body, -di / 2 - 0.15 * cs, di / 2 + 0.15 * cs, -wi / 2 - 0.15 * cs, wi / 2 + 0.15 * cs,
                0, 0.22 * cs)
            pilasters(cid, body, 0.22 * cs, hi - 0.28 * cs, di, wi, spacing=1.5 * max(0.6, cs),
                      w=0.22 * cs, proud=0.1 * cs)
            # Central projecting bay with a window on the two faces the passage runs through.
            bay_w = 0.26 * wi
            win_w = min(1.4, 0.07 * wi + 0.45)
            for dx in (-1, 1):
                cbox(cid, body, dx * (di / 2 + 0.22 * cs), 0, 0, 0.44 * cs, bay_w, hi)
                cbox(cid, "void", dx * (di / 2 + 0.44 * cs + 0.02), 0, hi * 0.26, 0.06, win_w, hi * 0.46)
            for dy in (-1, 1):
                cbox(cid, body, 0, dy * (wi / 2 + 0.22 * cs), 0, 0.3 * di, 0.44 * cs, hi)
            # Parapet of miniature shrines on the ledge left by the next, narrower storey.
            ledge = min((wi - wn) / 2, (di - dn) / 2)
            s = max(0.45, min(1.15, ledge * 1.05))
            next_h = h0 * r ** (i + 1) if i + 1 < n_tiers else neck_h + crown_h * 0.5
            hara(cid, body, hi, di + 0.2 * cs, wi + 0.2 * cs, s, next_h * 0.6)
        z += hi

    # Crown: neck, barrel vault along Y, horseshoe gable ends, ridge finials.
    with frame(0, 0, z):
        box(cid, body, -crown_d * 0.42, crown_d * 0.42, -crown_w * 0.46, crown_w * 0.46, 0, neck_h)
        box(cid, body, -crown_d * 0.62, crown_d * 0.62, -crown_w * 0.53, crown_w * 0.53, neck_h, neck_h + 0.25 * k)
        zb = neck_h + 0.25 * k
        barrel(cid, body, 0, 0, zb, crown_w, crown_d * 1.15, crown_h, segs=12, axis="y")
        for dy in (-1, 1):
            disc_y(cid, body, 0, dy * crown_w / 2, zb + crown_h * 0.5, crown_h * 0.66, 0.45 * k)
            cyl(cid, body, 0, dy * crown_w / 2, zb + crown_h * 1.12, 0.9 * k, 0.28 * k, 0.0, segs=6)
        for i in range(finials):
            y = 0 if finials == 1 else (-0.5 + i / (finials - 1)) * crown_w * 0.62
            dome(cid, "metal", 0, y, zb + crown_h, 0.3 * k, 0.3 * k, 0.45 * k, segs=8)
            cyl(cid, "metal", 0, y, zb + crown_h + 0.4 * k, 0.9 * k, 0.1 * k, 0.0, segs=6)


def wall(cid, mat, x0, y0, x1, y1, h, t=1.5, coping=True):
    length = math.hypot(x1 - x0, y1 - y0)
    with frame((x0 + x1) / 2, (y0 + y1) / 2, 0, math.degrees(math.atan2(y1 - y0, x1 - x0))):
        box(cid, mat, -length / 2 - t / 2, length / 2 + t / 2, -t / 2, t / 2, 0, h)
        if coping:
            box(cid, mat, -length / 2 - t / 2 - 0.12, length / 2 + t / 2 + 0.12, -t / 2 - 0.12, t / 2 + 0.12, h, h + 0.25)


def pavilion(cid, x0, x1, y0, y1, nx, ny, plinth=0.9, ph=3.4, mat="granite", parapet=True, skip=None, eave=0.8):
    """Open pillared hall on a moulded plinth with a flat stone roof."""
    box(cid, mat, x0 - 0.5, x1 + 0.5, y0 - 0.5, y1 + 0.5, 0, plinth * 0.35)
    box(cid, mat, x0 - 0.25, x1 + 0.25, y0 - 0.25, y1 + 0.25, plinth * 0.35, plinth * 0.7)
    box(cid, mat, x0, x1, y0, y1, plinth * 0.7, plinth)
    for i in range(nx):
        for j in range(ny):
            if skip and skip(i, j):
                continue
            px = x0 + 0.6 + (x1 - x0 - 1.2) * (i / (nx - 1) if nx > 1 else 0.5)
            py = y0 + 0.6 + (y1 - y0 - 1.2) * (j / (ny - 1) if ny > 1 else 0.5)
            pillar(cid, mat, px, py, plinth, h=ph)
    zr = plinth + ph
    box(cid, mat, x0 - 0.1, x1 + 0.1, y0 - 0.1, y1 + 0.1, zr, zr + 0.4)
    frustum(cid, mat, (x0 + x1) / 2, (y0 + y1) / 2, zr - 0.05, 0.3,
            x1 - x0 + 2 * eave + 0.2, y1 - y0 + 2 * eave + 0.2, x1 - x0 + 0.3, y1 - y0 + 0.3)
    if parapet:
        for a, b, c, d2 in ((x0, x1, y0, y0 + 0.3), (x0, x1, y1 - 0.3, y1), (x0, x0 + 0.3, y0, y1), (x1 - 0.3, x1, y0, y1)):
            box(cid, mat, a, b, c, d2, zr + 0.4, zr + 0.95)
    return zr + 0.4


def cloister_x(cid, x0, x1, y_wall, depth, toward, h=3.3, spacing=2.7, mat="granite"):
    """Pillared verandah running along X against a wall at y_wall; `toward` is +1/-1 (open side)."""
    y_open = y_wall + toward * depth
    ya, yb = sorted((y_wall, y_open))
    box(cid, mat, x0, x1, ya, yb, 0, 0.45)
    n = max(2, int((x1 - x0) / spacing))
    for i in range(n + 1):
        pillar(cid, mat, x0 + 0.4 + (x1 - x0 - 0.8) * i / n, y_open - toward * 0.45, 0.45, h=h, s=0.45)
    z = 0.45 + h
    box(cid, mat, x0, x1, ya - (0.5 if toward < 0 else 0), yb + (0.5 if toward > 0 else 0), z, z + 0.35)
    box(cid, mat, x0, x1, y_open - toward * 0.3 - 0.15, y_open - toward * 0.3 + 0.15, z + 0.35, z + 0.9)


def cloister_y(cid, y0, y1, x_wall, depth, toward, h=3.3, spacing=2.7, mat="granite"):
    x_open = x_wall + toward * depth
    xa, xb = sorted((x_wall, x_open))
    box(cid, mat, xa, xb, y0, y1, 0, 0.45)
    n = max(2, int((y1 - y0) / spacing))
    for i in range(n + 1):
        pillar(cid, mat, x_open - toward * 0.45, y0 + 0.4 + (y1 - y0 - 0.8) * i / n, 0.45, h=h, s=0.45)
    z = 0.45 + h
    box(cid, mat, xa - (0.5 if toward < 0 else 0), xb + (0.5 if toward > 0 else 0), y0, y1, z, z + 0.35)
    box(cid, mat, x_open - toward * 0.3 - 0.15, x_open - toward * 0.3 + 0.15, y0, y1, z + 0.35, z + 0.9)


def small_tower(cid, mat, cx, cy, z0, base, tiers, tier_h):
    """Small dravida superstructure: diminishing square storeys, octagonal neck, dome."""
    s = base
    z = z0
    for i in range(tiers):
        cbox(cid, mat, cx, cy, z, s, s, tier_h)
        cbox(cid, mat, cx, cy, z + tier_h - 0.2, s + 0.5, s + 0.5, 0.2)
        nxt = s * 0.78
        with frame(cx, cy, z + tier_h):
            hara(cid, mat, 0, s + 0.2, s + 0.2, max(0.4, (s - nxt) / 2 * 1.05), tier_h * 0.55)
        s = nxt
        z += tier_h
    cyl(cid, mat, cx, cy, z, tier_h * 0.5, s * 0.42, segs=8)
    dome(cid, mat, cx, cy, z + tier_h * 0.5, s * 0.6, s * 0.6, s * 0.62, segs=12)
    cyl(cid, "metal", cx, cy, z + tier_h * 0.5 + s * 0.6, s * 0.3, s * 0.08, 0.0, segs=6)
    return z + tier_h * 0.5 + s * 0.9


# ---------------------------------------------------------------------------
# The complex (temple frame, metres). Footprints: OSM unless noted.
# ---------------------------------------------------------------------------
AXIS_Y = 12.4            # OSM: centreline through the east and inner gopurams
WALL_OUT, WALL_IN = 7.0, 6.0   # PHOTO: enclosure wall about 1.4x the hall height


def build():
    # 1. East (main) gopuram. Footprint 18.0 x 25.0 m (OSM). Height 50 m (PUB; sources
    #    give 49-52.6 m). Nine storeys, lower two of stone (PUB) => 2 + 7. Crown PHOTO.
    with frame(81.4, 12.5):
        gopuram("east-gopuram", w=25.0, d=18.0, total_h=50.0, base_storeys=2, storey_h=5.75,
                n_tiers=7, pass_w=5.0, pass_h=8.2, body="stucco_cream", finials=5,
                top_w=0.27, top_d=0.27)

    # 2. Outer courtyard: paving, enclosure walls (OSM outline), kalyana mandapa (INF position).
    c = "outer-courtyard"
    box(c, "paving", 7.8, 72.4, -28.2, 32.7, 0, 0.06)
    wall(c, "granite", 90.45, 32.72, 7.8, 32.72, WALL_OUT)
    wall(c, "granite", 21.3, -28.18, 90.4, -28.18, WALL_OUT)
    wall(c, "granite", 90.42, -28.18, 90.44, 0.0, WALL_OUT)
    wall(c, "granite", 90.46, 25.0, 90.47, 32.72, WALL_OUT)
    pavilion(c, 10.5, 24.5, 19.5, 31.0, 5, 4, plinth=0.8, ph=3.2)

    # 3. Hundred-column hall. Footprint about 33 x 19 m (OSM). 12 x 8 + 4 porch = 100 (grid INF).
    h = "hundred-column-hall"
    pavilion(h, 0.8, 33.4, -27.4, -9.2, 12, 8, plinth=1.1, ph=3.6)
    pavilion(h, 12.0, 21.0, -9.2, -6.6, 4, 1, plinth=1.1, ph=3.6, parapet=False)

    # 4. Kitchen: the block that projects from the south wall (OSM outline). Massing INF.
    k = "kitchen"
    box(k, "granite", -17.5, 21.3, -46.0, -28.6, 0, 3.8)
    box(k, "granite", -17.9, 21.7, -46.4, -28.2, 3.8, 4.1)
    for x in (-14, -7, 0, 7, 14):
        cbox(k, "void", x, -28.55, 0.3, 1.6, 0.12, 2.4)
    box(k, "water", -8.0, 12.0, -28.2, -27.7, 0.02, 0.1)   # river-fed channel (PUB, position INF)

    # 5. Inner (Raya) gopuram. Footprint 7.5 x 10.2 m (OSM). Three storeys (PUB), 1510.
    #    Height about 17 m (PHOTO). Whitewashed ranges either side (PHOTO).
    ig = "inner-gopuram"
    with frame(4.05, AXIS_Y):
        gopuram(ig, w=10.2, d=7.5, total_h=17.0, base_storeys=1, storey_h=5.5, n_tiers=3,
                pass_w=2.6, pass_h=4.0, body="stucco_white", finials=3)
    for ya, yb in ((-6.4, 7.2), (17.6, 32.0)):
        box(ig, "stucco_white", 0.6, 7.6, ya, yb, 0, 4.4)
        box(ig, "stucco_white", 0.3, 7.9, ya - 0.2, yb + 0.2, 4.4, 4.7)
        box(ig, "stucco_white", 0.5, 0.8, ya, yb, 4.7, 5.3)
        box(ig, "stucco_white", 7.4, 7.7, ya, yb, 4.7, 5.3)

    # 6. Inner courtyard: paving, walls (OSM outline), cloisters (PUB: pillared verandahs),
    #    and the small shrine behind the sanctum (OSM footprint 8.4 m square).
    ic = "inner-courtyard"
    box(ic, "paving", -96.1, 0.3, -17.8, 32.7, 0, 0.06)
    box(ic, "paving", -96.1, -47.4, 32.7, 41.3, 0, 0.06)
    wall(ic, "granite", 0.3, 32.72, -39.4, 32.72, WALL_IN)
    wall(ic, "granite", -47.44, 38.02, -47.43, 41.34, WALL_IN)
    wall(ic, "granite", -47.43, 41.34, -96.08, 41.34, WALL_IN)
    wall(ic, "granite", -96.08, 41.34, -96.15, -17.79, WALL_IN)
    wall(ic, "granite", -96.15, -17.79, -21.33, -17.79, WALL_IN)
    wall(ic, "granite", -21.33, -17.79, -21.33, -21.72, WALL_IN)
    wall(ic, "granite", -21.33, -21.72, -10.91, -21.71, WALL_IN)
    wall(ic, "granite", -10.91, -21.71, -10.92, -27.5, WALL_IN)
    cloister_x(ic, -38.0, -0.5, 31.9, 3.4, -1)
    cloister_x(ic, -94.5, -23.0, -17.0, 3.4, 1)
    cloister_y(ic, -13.0, 27.0, -95.3, 3.4, 1)
    box(ic, "granite", -91.0, -82.6, 7.8, 16.2, 0, 4.0)
    box(ic, "granite", -91.3, -82.3, 7.5, 16.5, 4.0, 4.3)
    small_tower(ic, "stucco_white", -86.8, 12.0, 4.3, 4.6, 2, 1.5)

    # 7. Court furniture on the axis: lamp pillar, flagstaff, altar, Nandi pavilion.
    #    All recorded in the inner court (PUB); positions along the axis are INF.
    f = "nandi-pavilion"
    with frame(-29.0, AXIS_Y):
        top = pavilion(f, -2.6, 2.6, -2.6, 2.6, 2, 2, plinth=1.0, ph=3.0, mat="stucco_white")
        small_tower(f, "stucco_white", 0, 0, top, 3.4, 1, 1.3)
    with frame(-20.0, AXIS_Y):       # flagstaff (dhvaja stambha)
        cbox(f, "granite", 0, 0, 0, 2.6, 2.6, 0.6)
        cbox(f, "granite", 0, 0, 0.6, 2.0, 2.0, 0.7)
        cyl(f, "metal", 0, 0, 1.3, 9.2, 0.22, 0.16, segs=12, smooth=True)
        for i, zz in enumerate((9.6, 10.0, 10.4)):
            cbox(f, "metal", 0.35, 0, zz, 1.3 - i * 0.15, 0.12, 0.1)
    with frame(-15.0, AXIS_Y):       # altar (balipitha)
        cbox(f, "granite", 0, 0, 0, 2.0, 2.0, 0.5)
        cbox(f, "granite", 0, 0, 0.5, 1.5, 1.5, 0.5)
        cbox(f, "granite", 0, 0, 1.0, 1.0, 1.0, 0.4)
        dome(f, "granite", 0, 0, 1.4, 0.45, 0.45, 0.35, segs=10)
    with frame(-10.5, AXIS_Y):       # lamp pillar (dipa stambha)
        cbox(f, "granite", 0, 0, 0, 1.6, 1.6, 0.6)
        cyl(f, "granite", 0, 0, 0.6, 6.4, 0.3, 0.2, segs=8)
        cbox(f, "granite", 0, 0, 7.0, 0.8, 0.8, 0.25)

    # 8-10, 12. Main temple. Footprint 25.8 x 15.7 m plus east porch (OSM).
    #    Ranga mandapa: five aisles, 38 pillars (PUB) => 6 x 7 grid less the central four (INF).
    rm = "ranga-mandapa"
    X0, X1, Y0, Y1 = -53.0, -39.6, 5.4, 21.1

    box(rm, "granite", X0 - 0.5, X1 + 0.5, Y0 - 0.5, Y1 + 0.5, 0, 0.42)
    box(rm, "granite", X0 - 0.25, X1 + 0.25, Y0 - 0.25, Y1 + 0.25, 0.42, 0.84)
    box(rm, "granite", X0, X1, Y0, Y1, 0.84, 1.2)
    for i in range(7):
        for j in range(6):
            if i in (2, 3) and j in (2, 3):
                continue
            pillar(rm, "granite", X0 + 0.7 + (X1 - X0 - 1.4) * i / 6, Y0 + 0.7 + (Y1 - Y0 - 1.4) * j / 5, 1.2, h=3.8, s=0.6)
    zr = 5.0
    box(rm, "granite", X0 - 0.1, X1 + 0.1, Y0 - 0.1, Y1 + 0.1, zr, zr + 0.4)
    frustum(rm, "granite", (X0 + X1) / 2, (Y0 + Y1) / 2, zr - 0.05, 0.3, X1 - X0 + 1.9, Y1 - Y0 + 1.9, X1 - X0 + 0.3, Y1 - Y0 + 0.3)
    # stucco parapet with niches (PHOTO: roof-line figures in arched niches)
    with frame((X0 + X1) / 2, (Y0 + Y1) / 2, zr + 0.4):
        hara(rm, "stucco_cream", 0, X1 - X0, Y1 - Y0, 0.62, 1.15)
        for i in range(-2, 3):
            if i:
                kuta(rm, "stucco_cream", i * 2.2, (Y1 - Y0) / 2 - 0.4, 0, 0.7, 1.25)
                kuta(rm, "stucco_cream", i * 2.2, -(Y1 - Y0) / 2 + 0.4, 0, 0.7, 1.25)
    box(rm, "granite", -39.6, -37.6, 9.0, 18.8, 0, 0.5)          # east steps
    box(rm, "granite", -39.6, -38.4, 9.4, 18.4, 0.5, 0.9)

    # 9. Ceiling paintings: the central roof panel above the open bay stands in for the
    #    painted ceiling beneath it, which cannot be seen from outside.
    box("ceiling-paintings", "stucco_cream", -49.6, -43.0, 9.6, 16.9, zr + 0.4, zr + 0.62)

    # 10. Sanctum and closed halls, with the vimana tower over the sanctum (height PHOTO).
    s = "sanctum"
    box(s, "granite", -67.8, -53.0, 5.4, 21.1, 0, 1.2)
    box(s, "granite", -67.6, -53.0, 5.6, 20.9, 1.2, 5.0)
    box(s, "granite", -68.0, -53.0, 5.2, 21.3, 5.0, 5.4)
    with frame(-60.4, 13.25, 1.2):
        pilasters(s, "granite", 0, 3.8, 14.4, 15.3, spacing=2.0, w=0.4, proud=0.14)
    with frame(-60.4, 13.25, 5.4):
        hara(s, "stucco_cream", 0, 14.6, 15.5, 0.9, 1.5)
    small_tower(s, "stucco_cream", -63.5, 13.25, 5.4, 6.4, 3, 2.3)

    # 12. Pinhole chamber: recorded as a dark room near the rear exit (PUB). Position INF.
    p = "pinhole-chamber"
    box(p, "granite", -72.6, -67.9, 15.6, 21.1, 0, 3.9)
    box(p, "granite", -72.9, -67.9, 15.3, 21.4, 3.9, 4.2)
    cbox(p, "void", -72.66, 18.3, 1.6, 0.1, 0.5, 0.5)

    # 11. North shrines (Pampa and Bhuvaneshvari). Footprint 22.4 x 11.6 m (OSM, tagged
    #     "Vara Durgadevi Temple"). Sources place both shrines north of the main temple.
    n = "north-shrines"
    for cx in (-65.6, -54.4):
        box(n, "granite", cx - 4.4, cx + 4.4, 33.6, 40.3, 0, 4.2)
        box(n, "granite", cx - 4.7, cx + 4.7, 33.3, 40.6, 4.2, 4.5)
        small_tower(n, "stucco_white", cx, 37.0, 4.5, 3.6, 1, 1.4)
    pavilion(n, -70.8, -49.2, 28.9, 33.4, 9, 2, plinth=0.7, ph=3.0, parapet=False)

    # 13. North (Kanakagiri) gopuram. Position from the OSM wall outline; the mapped
    #     footprint (about 6 m) is smaller than the tower in photographs, so the base
    #     (9.0 x 8.0 m), five storeys and 24 m height are PHOTO.
    with frame(-44.4, 35.4, 0, 90):
        gopuram("north-gopuram", w=9.0, d=8.0, total_h=24.0, base_storeys=1, storey_h=5.2, n_tiers=5,
                pass_w=2.4, pass_h=3.8, body="stucco_cream", finials=3)

    # 14. Manmatha tank. Outline about 57 x 37 m (OSM); Haak 2022 gives 50 x 37 m.
    #     Steps and the two shrines to its west (PUB) are schematic.
    t = "manmatha-tank"
    tx0, tx1, ty0, ty1 = -39.5, 17.5, 43.2, 80.0
    for i in range(5):
        o = i * 1.0
        zt = -i * 0.38
        for a, b, c2, d2 in ((tx0 + o, tx1 - o, ty0 + o, ty0 + o + 1.0), (tx0 + o, tx1 - o, ty1 - o - 1.0, ty1 - o),
                             (tx0 + o, tx0 + o + 1.0, ty0 + o, ty1 - o), (tx1 - o - 1.0, tx1 - o, ty0 + o, ty1 - o)):
            box(t, "granite", a, b, c2, d2, zt - 0.5, zt + 0.02)
    box(t, "water", tx0 + 5, tx1 - 5, ty0 + 5, ty1 - 5, -1.75, -1.7)
    for cy in (52.0, 66.0):
        box(t, "granite", -52.5, -45.5, cy - 3.2, cy + 3.2, 0, 3.6)
        box(t, "granite", -52.8, -45.2, cy - 3.5, cy + 3.5, 3.6, 3.9)
        small_tower(t, "granite", -49.0, cy, 3.9, 3.2, 1, 1.2)

    # 15. Bazaar street: first 130 m of the colonnades east of the gopuram. Length about
    #     730-750 m in all (PUB); width disputed (10.6 m vs about 32 m). Modelled at 30 m. Context.
    b = "bazaar"
    bx0, bx1 = 96.0, 226.0
    for sgn in (-1, 1):
        y_in = AXIS_Y + sgn * 15.0
        y_out = y_in + sgn * 5.0
        ya, yb = sorted((y_in, y_out))
        box(b, "context", bx0, bx1, ya, yb, 0, 0.5)
        nb = int((bx1 - bx0) / 2.6)
        for i in range(nb + 1):
            x = bx0 + 0.4 + (bx1 - bx0 - 0.8) * i / nb
            pillar(b, "context", x, y_in + sgn * 0.5, 0.5, h=3.0, s=0.45)
            pillar(b, "context", x, y_out - sgn * 0.5, 0.5, h=3.0, s=0.45)
        box(b, "context", bx0, bx1, ya - 0.3, yb + 0.3, 3.5, 3.85)
        # upper storey survives on the stretch nearest the temple (PUB: "partly two-storeyed")
        nu = int(40 / 2.6)
        for i in range(nu + 1):
            x = bx0 + 0.4 + 39.2 * i / nu
            pillar(b, "context", x, y_in + sgn * 0.5, 3.85, h=2.4, s=0.4)
            pillar(b, "context", x, y_out - sgn * 0.5, 3.85, h=2.4, s=0.4)
        box(b, "context", bx0, bx0 + 40, ya - 0.3, yb + 0.3, 6.25, 6.55)

    terrain()


def terrain():
    """Ground, the Hemakuta slope to the south and the river to the north. Schematic context."""
    bm = bm_of("context", "ground")
    size, n = 760.0, 96
    res = bmesh.ops.create_grid(bm, x_segments=n, y_segments=n, size=size / 2, matrix=M())
    inv = M().inverted()
    for v in res["verts"]:
        p = inv @ v.co
        hill = 30.0 * math.exp(-(((p.x - 15) / 150.0) ** 2 + ((p.y + 215) / 82.0) ** 2))
        fade = min(1.0, max(0.0, (-52.0 - p.y) / 40.0))
        bank = -3.2 * min(1.0, max(0.0, (p.y - 125.0) / 60.0))
        local = Vector((p.x, p.y, -0.06 + hill * fade * fade * (3 - 2 * fade) + bank))
        v.co = M() @ local
    for f in bm.faces:
        f.smooth = True
    box("context", "water", -2600, 2600, 190, 410, -2.6, -2.5)


# ---------------------------------------------------------------------------
# Scene assembly and export
# ---------------------------------------------------------------------------
MATERIALS = {
    #  name           base colour (linear-ish sRGB)     rough  metal
    "granite":      ((0.56, 0.52, 0.46), 0.92, 0.0),
    "paving":       ((0.66, 0.63, 0.57), 0.95, 0.0),
    "stucco_cream": ((0.80, 0.70, 0.50), 0.88, 0.0),
    "stucco_white": ((0.86, 0.84, 0.78), 0.88, 0.0),
    "metal":        ((0.72, 0.56, 0.26), 0.35, 0.9),
    "void":         ((0.07, 0.06, 0.05), 1.0, 0.0),
    "water":        ((0.30, 0.40, 0.40), 0.12, 0.0),
    "ground":       ((0.78, 0.74, 0.66), 1.0, 0.0),
    "context":      ((0.76, 0.73, 0.67), 0.95, 0.0),
}


def assemble():
    for ob in list(bpy.data.objects):
        bpy.data.objects.remove(ob, do_unlink=True)
    mats = {}
    for name, (col, rough, metal) in MATERIALS.items():
        m = bpy.data.materials.new(name)
        m.use_nodes = True
        bsdf = m.node_tree.nodes.get("Principled BSDF")
        bsdf.inputs["Base Color"].default_value = (*col, 1.0)
        bsdf.inputs["Roughness"].default_value = rough
        bsdf.inputs["Metallic"].default_value = metal
        mats[name] = m

    coll = bpy.context.scene.collection
    roots, manifest = {}, {}
    for (cid, mat), bm in sorted(_parts.items()):
        if cid not in roots:
            e = bpy.data.objects.new(f"cmp_{cid}", None)
            e["component_id"] = cid
            coll.objects.link(e)
            roots[cid] = e
            manifest[cid] = {"triangles": 0, "min": [1e9] * 3, "max": [-1e9] * 3}
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
        bmesh.ops.triangulate(bm, faces=[f for f in bm.faces if len(f.verts) > 4])
        me = bpy.data.meshes.new(f"{cid}__{mat}")
        bm.to_mesh(me)
        info = manifest[cid]
        info["triangles"] += sum(len(f.verts) - 2 for f in bm.faces)
        for v in bm.verts:
            for i in range(3):
                info["min"][i] = round(min(info["min"][i], v.co[i]), 2)
                info["max"][i] = round(max(info["max"][i], v.co[i]), 2)
        bm.free()
        me.materials.append(mats[mat])
        ob = bpy.data.objects.new(f"{cid}__{mat}", me)
        ob.parent = roots[cid]
        coll.objects.link(ob)
    return manifest


def render_preview(path):
    """Two check renders: an overview and a close view of the east gopuram."""
    scene = bpy.context.scene
    cam = bpy.data.objects.new("cam", bpy.data.cameras.new("cam"))
    scene.collection.objects.link(cam)
    cam.data.clip_end = 3000
    scene.camera = cam
    sun = bpy.data.objects.new("sun", bpy.data.lights.new("sun", "SUN"))
    sun.data.energy = 3.0
    sun.rotation_euler = (math.radians(52), 0, math.radians(125))
    scene.collection.objects.link(sun)
    scene.world = bpy.data.worlds.new("w")
    scene.world.use_nodes = True
    bg = scene.world.node_tree.nodes["Background"]
    bg.inputs[0].default_value = (0.9, 0.87, 0.8, 1)
    bg.inputs[1].default_value = 0.6
    scene.view_settings.view_transform = "Standard"
    scene.render.engine = "BLENDER_EEVEE"
    scene.render.resolution_x, scene.render.resolution_y = 1600, 1000
    rot = Matrix.Rotation(math.radians(AXIS_DEG), 4, "Z")
    views = (("", (175, -150, 110), (-5, 8, 8), 38), ("_gopuram", (150, -28, 22), (81, 12.5, 24), 30),
             ("_inner", (-2, -22, 16), (-45, 14, 4), 30))
    for suffix, eye, target, lens in views:
        cam.location = rot @ Vector(eye)
        cam.data.lens = lens
        cam.rotation_euler = ((rot @ Vector(target)) - cam.location).to_track_quat("-Z", "Y").to_euler()
        scene.render.filepath = path.replace(".png", suffix + ".png")
        bpy.ops.render.render(write_still=True)
    for ob in (cam, sun):
        bpy.data.objects.remove(ob, do_unlink=True)


def main():
    argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    build()
    manifest = assemble()
    if "--render" in argv:
        try:
            render_preview(os.path.abspath(argv[argv.index("--render") + 1]))
        except Exception as exc:  # preview is optional
            print("PREVIEW_FAILED", repr(exc))
    os.makedirs(os.path.dirname(OUT_GLB), exist_ok=True)
    bpy.ops.export_scene.gltf(
        filepath=OUT_GLB, export_format="GLB", export_extras=True, export_apply=True,
        export_yup=True, export_cameras=False, export_lights=False, export_texcoords=False,
        export_meshopt_compression_enable=True,
    )
    total = sum(c["triangles"] for c in manifest.values())
    os.makedirs(os.path.dirname(OUT_MANIFEST), exist_ok=True)
    with open(OUT_MANIFEST, "w", encoding="utf-8") as fh:
        json.dump({"model": "hampi-virupaksha", "units": "metres", "axis_deg": AXIS_DEG,
                   "total_triangles": total, "glb_bytes": os.path.getsize(OUT_GLB),
                   "components": manifest}, fh, indent=1)
    print("BUILD_OK triangles", total, "bytes", os.path.getsize(OUT_GLB))
    for cid, info in manifest.items():
        print(f"  {cid:22s} {info['triangles']:7d} tris  z {info['min'][2]:6.1f}..{info['max'][2]:5.1f}")


main()

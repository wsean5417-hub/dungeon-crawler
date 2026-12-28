"""Sculpting with distances: smooth unions of round cones and ellipsoids on a grid, then a skin over them. x ahead, y up, z to the side."""
import numpy as np
from skimage import measure
class Clay:
    def __init__(s, lo, hi, step):
        s.lo, s.step = np.array(lo, 'f4'), step; n = np.ceil((np.array(hi) - lo) / step).astype(int); s.n = n
        s.ax = [np.arange(n[i], dtype='f4') * step + lo[i] for i in range(3)]; s.d = np.full(n, 9, 'f4')
    def box(s, lo, hi, pad):
        a = [slice(max(0, int((lo[i] - pad - s.lo[i]) / s.step)), min(s.n[i], int((hi[i] + pad - s.lo[i]) / s.step) + 2)) for i in range(3)]
        return tuple(a), np.meshgrid(*[s.ax[i][a[i]] for i in range(3)], indexing='ij', sparse=True)
    def put(s, sl, d, k, cut=False):
        o = s.d[sl]
        if cut: h = np.clip(.5 - .5 * (o + d) / k, 0, 1); s.d[sl] = o * (1 - h) - d * h + k * h * (1 - h)
        else: h = np.clip(.5 + .5 * (o - d) / k, 0, 1); s.d[sl] = o * (1 - h) + d * h - k * h * (1 - h)
    def cone(s, a, b, ra, rb, k=.03, cut=False, both=False):
        if both: s.cone(a, b, ra, rb, k, cut); return s.cone([a[0], a[1], -a[2]], [b[0], b[1], -b[2]], ra, rb, k, cut)
        a, b = np.array(a, 'f4'), np.array(b, 'f4'); r = max(ra, rb); sl, (x, y, z) = s.box(np.minimum(a, b) - r, np.maximum(a, b) + r, k * 1.5 + .02)
        v = b - a; L = max(1e-6, float(v @ v)); t = np.clip(((x - a[0]) * v[0] + (y - a[1]) * v[1] + (z - a[2]) * v[2]) / L, 0, 1)
        s.put(sl, np.sqrt((x - a[0] - t * v[0]) ** 2 + (y - a[1] - t * v[1]) ** 2 + (z - a[2] - t * v[2]) ** 2) - (ra + (rb - ra) * t), k, cut)
    def path(s, pts, rs, k=.02, cut=False, both=False):
        for i in range(len(pts) - 1): s.cone(pts[i], pts[i + 1], rs[i], rs[i + 1], k, cut, both)
    def egg(s, c, r, k=.03, cut=False, both=False, tilt=0, roll=0):
        """tilt turns it nose down, roll sideways."""
        if both: s.egg(c, r, k, cut, tilt=tilt, roll=roll); return s.egg([c[0], c[1], -c[2]], r, k, cut, tilt=tilt, roll=-roll)
        c, r = np.array(c, 'f4'), np.array(r, 'f4'); m = r.max(); sl, (x, y, z) = s.box(c - m, c + m, k * 1.5 + .02); x, y, z = x - c[0], y - c[1], z - c[2]
        x, y = x * np.cos(tilt) - y * np.sin(tilt), x * np.sin(tilt) + y * np.cos(tilt); y, z = y * np.cos(roll) - z * np.sin(roll), y * np.sin(roll) + z * np.cos(roll)
        q = np.sqrt((x / r[0]) ** 2 + (y / r[1]) ** 2 + (z / r[2]) ** 2); g = np.sqrt((x / r[0] ** 2) ** 2 + (y / r[1] ** 2) ** 2 + (z / r[2] ** 2) ** 2) + 1e-6; s.put(sl, q * (q - 1) / g, k, cut)
    def skin(s):
        v, f, n, _ = measure.marching_cubes(s.d, 0, spacing=(s.step,) * 3); return v + s.lo, f[:, ::-1]
def curve(a, b, bend, n=8):
    a, b, m = map(np.array, (a, b, bend)); t = np.linspace(0, 1, n)[:, None]; return ((1 - t) ** 2 * a + 2 * t * (1 - t) * m + t * t * b)

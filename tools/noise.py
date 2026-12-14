"""Small vectorised 2D gradient (Perlin) noise + fbm / ridged helpers for the terrain builder."""
import numpy as np


class Perlin2D:
    def __init__(self, seed=0):
        rng = np.random.default_rng(seed)
        p = rng.permutation(256)
        self.p = np.concatenate([p, p]).astype(np.int32)
        ang = rng.uniform(0, 2 * np.pi, 256)
        self.g = np.stack([np.cos(ang), np.sin(ang)], 1)

    def __call__(self, x, y):
        x = np.asarray(x, np.float64)
        y = np.asarray(y, np.float64)
        xi = np.floor(x).astype(np.int64)
        yi = np.floor(y).astype(np.int64)
        xf = x - xi
        yf = y - yi
        xi &= 255
        yi &= 255
        p, g = self.p, self.g

        def grad(ix, iy, dx, dy):
            h = p[p[ix] + iy] & 255
            return g[h, 0] * dx + g[h, 1] * dy

        n00 = grad(xi, yi, xf, yf)
        n10 = grad(xi + 1, yi, xf - 1, yf)
        n01 = grad(xi, yi + 1, xf, yf - 1)
        n11 = grad(xi + 1, yi + 1, xf - 1, yf - 1)
        u = xf * xf * xf * (xf * (xf * 6 - 15) + 10)
        v = yf * yf * yf * (yf * (yf * 6 - 15) + 10)
        a = n00 + u * (n10 - n00)
        b = n01 + u * (n11 - n01)
        return (a + v * (b - a)) * 1.41  # roughly [-1, 1]


def fbm(noise, x, y, octaves=5, lac=2.0, gain=0.5):
    amp, freq, s, norm = 1.0, 1.0, 0.0, 0.0
    for i in range(octaves):
        s = s + amp * noise(x * freq + i * 17.13, y * freq - i * 9.71)
        norm += amp
        amp *= gain
        freq *= lac
    return s / norm


def ridged(noise, x, y, octaves=5, lac=2.0, gain=0.5):
    """Ridged multifractal in [0, 1]: sharp crests, good for mountain crests."""
    amp, freq, s, norm, w = 1.0, 1.0, 0.0, 0.0, 1.0
    for i in range(octaves):
        n = 1.0 - np.abs(noise(x * freq + i * 31.7, y * freq + i * 11.3))
        n = n * n
        n = n * w
        w = np.clip(n * 2.0, 0, 1)
        s = s + amp * n
        norm += amp
        amp *= gain
        freq *= lac
    return s / norm

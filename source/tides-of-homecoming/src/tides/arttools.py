"""Build source artwork for the illustrated daylight world."""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont, ImageFilter
import numpy as np
from scipy.ndimage import map_coordinates
from math import sin, cos, pi

BASE = Path(__file__).parent
ASSETS = BASE / 'assets'
STUDIES = BASE.parent.parent / 'output' / 'playwright' / 'tides'

def colour(value):
    value = value.lstrip('#')
    return np.array([int(value[k:k+2],16) for k in (0,2,4)], dtype=np.float32)

def mix(a,b,t):
    if np.ndim(t) == 2:
        t = t[...,None]
    return a + (b-a)*t

def sat(a):
    return np.clip(a, 0, 1)

def smooth(v, start=0, end=1):
    t = sat((v-start)/(end-start))
    return t*t*(3-2*t)

def palette(t, stops):
    out = np.empty((*t.shape, 3), dtype=np.float32)
    positions = [s[0] for s in stops]
    rgb = np.array([colour(s[1]) for s in stops])
    for j in range(3):
        out[...,j] = np.interp(t, positions, rgb[:,j])
    return out

def to_image(rgb):
    return Image.fromarray(np.clip(rgb,0,255).astype('uint8'))

def noise(rng, shape, size, stretch=1):
    small = rng.uniform(-1,1,(int(shape[0]/size*stretch)+2,int(shape[1]/size)+2)).astype(np.float32)
    return np.asarray(Image.fromarray(small).resize((shape[1],shape[0]), Image.Resampling.BICUBIC))

def fbm(rng, shape, size, octaves=6, persistence=.59, stretch=1):
    field = np.zeros(shape, np.float32)
    for i in range(octaves):
        field += noise(rng, shape, size * (0.51**i),stretch) * persistence**i
    return field

def sample(img, x, y):
    return map_coordinates(img,[y,x],order=1,mode='nearest')

def store(img,name,quality=92):
    img.save(ASSETS/(name+'.webp'),quality=quality,method=6)

# Art Rig 2 (2026-12-27): cuts art/meera.png into rig layers WITH ROUND JOINT CAPS, so a limb turning on its joint never
# opens a gap (shoulder / elbow / wrist / ankle: parent and child both carry the same disc around the pivot), and the
# body + skirt is filled behind the arms and hands (nothing transparent shows when an arm moves away).
# Run from the repo root: python3 art/rig2/cut_meera2.py  ->  art/rig2/meera/*.png + art/rig2/meera/layers.json
import numpy as np, cv2, json, os
from PIL import Image, ImageDraw
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
SRC = os.path.join(ROOT, "art/meera.png"); OUT = os.path.join(ROOT, "art/rig2/meera/")
im = np.array(Image.open(SRC).convert('RGBA')); H, W = im.shape[:2]
r, g, b, a = [im[..., i].astype(int) for i in range(4)]
def poly(pts):
    m = Image.new('L', (W, H), 0); ImageDraw.Draw(m).polygon(pts, fill=255); return np.array(m) > 0
def box(x0, y0, x1, y1): return poly([(x0, y0), (x1, y0), (x1, y1), (x0, y1)])
yy, xx = np.mgrid[0:H, 0:W]
def disk(c, rad): return (xx - c[0]) ** 2 + (yy - c[1]) ** 2 <= rad * rad
skin = (r > g) & (g > b) & (g > 0.42 * r) & (r > 90)
dark = (r + g + b < 330) & (r >= b) & (g <= r + 5)
warm = (r > g); op = a > 20
P = {}
P['legL'] = box(240, 1250, 345, 1410) & warm & op
P['legR'] = box(355, 1250, 460, 1410) & warm & op
P['armUL'] = poly([(232, 408), (258, 418), (274, 470), (276, 640), (178, 642), (170, 580), (184, 500), (204, 440)]) & op
P['armUR'] = poly([(440, 405), (470, 418), (502, 480), (527, 580), (518, 642), (448, 642), (423, 600), (420, 470)]) & op
P['armLL'] = poly([(180, 630), (247, 627), (242, 662), (212, 740), (204, 770), (204, 872), (138, 872), (148, 760), (163, 718), (178, 650)]) & op & (skin | ((r > g) & (g >= b - 10)))
P['armLL'] |= box(145, 728, 208, 765) & op
P['armLR'] = poly([(452, 630), (518, 627), (527, 700), (537, 758), (555, 800), (555, 878), (492, 878), (493, 780), (478, 722), (458, 662)]) & op & (skin | ((r > g) & (g >= b - 10)))
P['braid'] = poly([(240, 372), (322, 372), (320, 560), (304, 648), (282, 650), (258, 565), (240, 450)]) & dark & op
P['head'] = (yy < 398) & op
for k in ('armUL', 'armUR'): P[k] &= ~P['braid']
P['armUL'] &= ~P['armLL']; P['armUR'] &= ~P['armLR']
P['handL'] = P['armLL'] & (yy >= 760); P['armLL'] = P['armLL'] & (yy < 772)
P['handR'] = P['armLR'] & (yy >= 756); P['armLR'] = P['armLR'] & (yy < 768)
P['footL'] = P['legL'] & (yy >= 1300); P['shinL'] = P['legL'] & (yy < 1310); del P['legL']
P['footR'] = P['legR'] & (yy >= 1300); P['shinR'] = P['legR'] & (yy < 1310); del P['legR']
J = {'shoulderL': (245, 450), 'elbowL': (212, 632), 'wristL': (180, 760), 'shoulderR': (452, 450), 'elbowR': (486, 632), 'wristR': (512, 756),
     'ankleL': (292, 1312), 'ankleR': (410, 1312), 'neck': (348, 392)}
rem = np.zeros((H, W), bool)
for k in P: rem |= P[k]
orig = {k: v.copy() for k, v in P.items()}
# --- joint caps: both sides of a joint carry the disc around the pivot (rotation-invariant => no gap at any angle)
def cap(par, chi, j, rad):
    d = disk(J[j], rad) & (orig[par] | orig[chi])
    P[par] |= d; P[chi] |= d
cap('armUL', 'armLL', 'elbowL', 23); cap('armUR', 'armLR', 'elbowR', 23)
cap('armLL', 'handL', 'wristL', 17); cap('armLR', 'handR', 'wristR', 17)
cap('shinL', 'footL', 'ankleL', 17); cap('shinR', 'footR', 'ankleR', 17)
# shoulder: the upper arm carries a round shoulder ball (sleeve pixels of the picture around the pivot)
for s, k in (('shoulderL', 'armUL'), ('shoulderR', 'armUR')):
    P[k] |= disk(J[s], 30) & op & ~orig['head'] & ~orig['braid']
# neck: the head carries a short neck stub below the cut, so a head turn never shows a hole
P['head'] |= disk(J['neck'], 26) & op & (yy < 420) & skin
# --- body + skirt, filled behind arms / hands / braid (row span of the body = inside the silhouette)
base = op & ~rem & ~orig['head']
remd = cv2.dilate(rem.astype(np.uint8), np.ones((7, 7), np.uint8)) > 0
src = cv2.morphologyEx((base & ~remd).astype(np.uint8), cv2.MORPH_OPEN, np.ones((11, 11), np.uint8)) > 0
fillm = np.zeros((H, W), bool)
for y in range(398, H):
    xs = np.where(src[y])[0]
    if len(xs) < 2: continue
    fillm[y, xs.min():xs.max() + 1] = True
keep = base & ~remd
known = keep
bgr = cv2.cvtColor(im[..., :3], cv2.COLOR_RGB2BGR)
fill = cv2.inpaint(bgr, (~keep & (fillm | (yy < 420))).astype(np.uint8) * 255, 9, cv2.INPAINT_TELEA)
fill = cv2.cvtColor(fill, cv2.COLOR_BGR2RGB)
body = im.copy()
inside = fillm & ~keep
body[..., :3] = np.where(inside[..., None], fill, im[..., :3])
body[..., 3] = np.where(keep, a, np.where(fillm, 255, 0))
body[..., 3] = np.where((yy < 386) | (yy > 1302), 0, body[..., 3])
# a neck base on the body under the head cut (skin from the picture, filled)
nb = disk(J['neck'], 24) & (yy >= 380) & (yy < 410)
body[..., :3] = np.where(nb[..., None], fill, body[..., :3]); body[..., 3] = np.where(nb, 255, body[..., 3])
L = {}
def save(name, arr, mask=None):
    A = arr.copy()
    if mask is not None: A[..., 3] = np.where(mask, A[..., 3], 0)
    ys, xs = np.where(A[..., 3] > 0); x0, y0, x1, y1 = xs.min(), ys.min(), xs.max() + 1, ys.max() + 1
    Image.fromarray(A[y0:y1, x0:x1]).save(OUT + name + '.png', optimize=True); L[name] = [int(x0), int(y0), int(x1 - x0), int(y1 - y0)]
save('body', body)
for k in P:
    A = im.copy()
    if k in ('armUL', 'armUR', 'head'):  # caps over removed neighbours use the original pixels; keep full alpha there
        pass
    save(k, A, P[k])
json.dump(L, open(OUT + 'layers.json', 'w'), indent=1); print(L)

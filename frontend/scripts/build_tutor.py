"""Builds the lesson tutor (public/tutor/) from MakeHuman's CC0 data.

    python build_tutor.py <mpfb2/src/mpfb/data> <extracted makehuman_system_assets_cc0> <out dir>

Needs numpy and Pillow. Only CC0 data files are read; no MakeHuman code is used.
"""
import gzip, json, struct, sys
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

DATA, ASSETS, OUT = (Path(a) for a in sys.argv[1:4])
OUT.mkdir(parents=True, exist_ok=True)
HAIR = sys.argv[4] if len(sys.argv) > 4 else 'long01'


def read_obj(path):
    v, vt, faces, group = [], [], [], ''
    for line in open(path, encoding='utf-8'):
        p = line.split()
        if not p:
            continue
        if p[0] == 'v':
            v.append([float(x) for x in p[1:4]])
        elif p[0] == 'vt':
            vt.append([float(x) for x in p[1:3]])
        elif p[0] == 'g':
            group = p[1] if len(p) > 1 else ''
        elif p[0] == 'f':
            corners = [c.split('/') for c in p[1:]]
            faces.append((group, [(int(c[0]) - 1, int(c[1]) - 1 if len(c) > 1 and c[1] else 0) for c in corners]))
    return np.array(v), np.array(vt), faces


base, base_uv, base_faces = read_obj(DATA / '3dobjs' / 'base.obj')


def target(name):
    out = np.zeros_like(base)
    with gzip.open(DATA / 'targets' / f'{name}.target.gz', 'rt') as f:
        for line in f:
            p = line.split()
            if len(p) == 4 and not line.startswith('#'):
                out[int(p[0])] = [float(x) for x in p[1:]]
    return out


# ---------- shape: a young woman of about 30, soft and delicate ----------
AGE = {'young': 0.92, 'old': 0.08}
RACE = {'caucasian': 0.55, 'asian': 0.2, 'african': 0.25}
shape = base.copy()
for age, a in AGE.items():
    for race, r in RACE.items():
        shape += a * r * target(f'macrodetails/{race}-female-{age}')
    shape += a * target(f'macrodetails/universal-female-{age}-averagemuscle-averageweight')
    shape += a * 0.6 * target(f'macrodetails/proportions/female-{age}-averagemuscle-averageweight-idealproportions')


def expression(*units):
    return sum(w * RACE[race] * target(f'expression/units/{race}/{unit}') for unit, w in units for race in RACE)


EXPRESSIONS = {
    'mouthOpen': expression(('mouth-open', 0.55), ('mouth-parling', 0.2)),
    'blink': expression(('eye-left-closure', 1.0), ('eye-right-closure', 1.0)),
    'smile': expression(('mouth-corner-puller', 1.0)),
    'brows': expression(('eyebrows-left-up', 0.8), ('eyebrows-right-up', 0.8), ('eyebrows-left-inner-up', 0.3), ('eyebrows-right-inner-up', 0.3)),
}


# Feminine, cute proportions: oval face, soft jaw and chin, big bright eyes, a small upturned nose, full lips.
for name, w in [
    ('head/head-oval', 0.45), ('head/head-fat-decr', 0.3), ('head/head-scale-horiz-decr', 0.1),
    ('chin/chin-prominent-decr', 0.4), ('chin/chin-width-decr', 0.55), ('chin/chin-bones-decr', 0.35), ('chin/chin-jaw-drop-decr', 0.2), ('chin/chin-triangle', 0.2),
    ('forehead/forehead-nubian-decr', 0.5), ('forehead/forehead-temple-decr', 0.3), ('forehead/forehead-scale-vert-decr', 0.25),
    ('eyebrows/eyebrows-angle-up', 0.35),
    ('nose/nose-scale-horiz-decr', 0.35), ('nose/nose-width1-decr', 0.35), ('nose/nose-width2-decr', 0.4), ('nose/nose-point-width-decr', 0.4),
    ('nose/nose-point-up', 0.3), ('nose/nose-scale-vert-decr', 0.25), ('nose/nose-flaring-decr', 0.35), ('nose/nose-nostrils-width-decr', 0.3),
    ('mouth/mouth-lowerlip-volume-incr', 0.3), ('mouth/mouth-upperlip-volume-incr', 0.25), ('mouth/mouth-cupidsbow-incr', 0.45),
    ('mouth/mouth-scale-horiz-decr', 0.2), ('mouth/mouth-angles-up', 0.35), 
    ('neck/neck-scale-horiz-decr', 0.35), ('neck/measure-neck-circ-decr', 0.5),
    # Slender, feminine shoulders and waist.
    ('torso/torso-vshape-decr', 0.7), ('torso/measure-shoulder-dist-decr', 0.5), ('torso/measure-waist-circ-decr', 0.5), ('torso/torso-scale-horiz-decr', 0.15),
]:
    shape += w * target(name)
for name, w in [
    ('cheek/cheek-volume-decr', 0.35), ('cheek/cheek-bones-incr', 0.4), 
    ('eyes/eye-scale-incr', 0.3), ('eyes/eye-height1-incr', 0.15), ('eyes/eye-height2-incr', 0.12), ('eyes/eye-corner2-up', 0.25),
    ('eyes/eye-bag-decr', 0.6), ('arms/upperarm-fat-decr', 0.35), ('eyes/eye-height3-incr', 0.15), ('eyes/eye-eyefold-angle-up', 0.2), ('ears/ear-scale-decr', 0.3),
]:
    side, rest_ = name.split('/')
    shape += w * (target(f'{side}/l-{rest_}') + target(f'{side}/r-{rest_}'))
# A gentle resting smile.
shape += 0.18 * EXPRESSIONS['smile']

# ---------- skeleton ----------
groups = {}
for g, corners in base_faces:
    groups.setdefault(g, set()).update(i for i, _ in corners)
joint = lambda name: shape[sorted(groups[name])].mean(axis=0)

rig = json.load(open(DATA / 'rigs' / 'standard' / 'rig.game_engine.json'))
rig = rig.get('bones', rig)
weights = json.load(open(DATA / 'rigs' / 'standard' / 'weights.game_engine.json'))['weights']
BONES = list(rig)
W = np.zeros((len(base), len(BONES)))
for b, name in enumerate(BONES):
    for i, w in weights.get(name, []):
        W[i, b] = w
total = W.sum(axis=1, keepdims=True)
W = np.divide(W, total, out=np.zeros_like(W), where=total > 0)


def unit(v):
    v = np.asarray(v, float)
    return v / np.linalg.norm(v)


def axis_angle(axis, angle):
    x, y, z = unit(axis)
    K = np.array([[0, -z, y], [z, 0, -x], [-y, x, 0]])
    return np.eye(3) + np.sin(angle) * K + (1 - np.cos(angle)) * K @ K


def between(a, b):
    a, b = unit(a), unit(b)
    axis = np.cross(a, b)
    if np.linalg.norm(axis) < 1e-8:
        return np.eye(3)
    return axis_angle(axis, np.arccos(np.clip(a @ b, -1, 1)))


def about(pivot, R):
    M = np.eye(4)
    M[:3, :3] = R
    M[:3, 3] = pivot - R @ pivot
    return M


def bone_ends(name):
    return joint(rig[name]['head']['cube_name']), joint(rig[name]['tail']['cube_name'])


def pose(extra):
    """World matrix for every bone: the teaching pose, plus `extra` world rotations by bone name."""
    # Where each limb segment should point (x: her left, y: up, z: towards the learner), and its roll.
    aim = {
        'upperarm_r': ((-0.3, -0.93, 0.1), 0), 'lowerarm_r': ((-0.5, 0.2, 0.84), 0.9), 'hand_r': ((-0.55, 0.45, 0.7), 0.8),
        'upperarm_l': ((0.2, -0.97, 0.05), 0), 'lowerarm_l': ((0.08, -0.97, 0.22), 0), 'hand_l': ((0.06, -0.98, 0.18), 0),
    }
    world = {}

    def solve(name):
        if name in world:
            return world[name]
        parent = rig[name].get('parent')
        P = solve(parent) if parent else np.eye(4)
        M = P
        if name in aim or name in extra:
            head, tail = bone_ends(name)
            at = (P @ np.append(head, 1))[:3]
            if name in aim:
                direction, roll = aim[name]
                now = P[:3, :3] @ (tail - head)
                R = axis_angle(direction, roll) @ between(now, direction)
                M = about(at, R) @ P
            if name in extra:
                M = about(at, extra[name]) @ M
        world[name] = M
        return M

    return np.array([solve(n) for n in BONES])


def skin(points, w, matrices):
    homo = np.c_[points, np.ones(len(points))]
    moved = np.einsum('bij,vj->bvi', matrices, homo)[:, :, :3]
    out = np.einsum('vb,bvi->vi', w, moved)
    rest = w.sum(axis=1) < 1e-6
    out[rest] = points[rest]
    return out


# ---------- fitted pieces (clothes, hair, eyes...) ----------
def read_clo(path):
    refs, bary, offset, scale, hidden = [], [], [], {}, []
    mode = None
    obj = None
    for line in open(path, encoding='utf-8'):
        p = line.split()
        if not p or p[0].startswith('#'):
            continue
        if p[0] in ('x_scale', 'y_scale', 'z_scale'):
            scale['xyz'.index(p[0][0])] = (int(p[1]), int(p[2]), float(p[3]))
        elif p[0] == 'obj_file':
            obj = path.parent / p[1]
        elif p[0] == 'verts':
            mode = 'verts'
        elif p[0] == 'delete_verts':
            mode = 'delete'
        elif mode == 'verts' and p[0].isdigit():
            if len(p) == 1:
                refs.append([int(p[0])] * 3); bary.append([1, 0, 0]); offset.append([0, 0, 0])
            else:
                refs.append([int(x) for x in p[:3]]); bary.append([float(x) for x in p[3:6]]); offset.append([float(x) for x in p[6:9]])
        elif mode == 'delete':
            i = 0
            while i < len(p):
                if not p[i].isdigit():
                    break
                if i + 2 < len(p) and p[i + 1] == '-':
                    hidden.extend(range(int(p[i]), int(p[i + 2]) + 1)); i += 3
                else:
                    hidden.append(int(p[i])); i += 1
    return np.array(refs), np.array(bary), np.array(offset), scale, hidden, obj


class Piece:
    def __init__(self, name, folder, file=None):
        self.name = name
        path = ASSETS / folder / (file or f'{folder.split("/")[-1]}.mhclo')
        self.refs, self.bary, self.offset, self.scale, self.hidden, obj = read_clo(path)
        _, self.uv, self.faces = read_obj(obj)

    def fit(self, body):
        k = np.ones(3)
        for axis, (a, b, d) in self.scale.items():
            k[axis] = abs(body[a, axis] - body[b, axis]) / d
        return np.einsum('vc,vci->vi', self.bary, body[self.refs]) + self.offset * k

    def weights(self):
        w = np.einsum('vc,vcb->vb', self.bary, W[self.refs])
        w = np.clip(w, 0, None)
        total = w.sum(axis=1, keepdims=True)
        return np.divide(w, total, out=np.zeros_like(w), where=total > 0)


pieces = [
    Piece('suit', 'clothes/female_elegantsuit01'),
    Piece('top', 'clothes/female_casualsuit01'),
    Piece('hair', f'hair/{HAIR}'),
    Piece('eyes', 'eyes/high-poly'),
    Piece('brows', 'eyebrows/eyebrow003'),
    Piece('lashes', 'eyelashes/eyelashes03'),
    Piece('teeth', 'teeth/teeth_base'),
    Piece('tongue', 'tongue/tongue01'),
]

hidden = set(pieces[0].hidden)
# Skin: the body only (no helper geometry), nothing under the jacket, nothing below the desk.
waist = joint('joint-pelvis')[1] - 1.0
body_faces = [(g, c) for g, c in base_faces
              if g == 'body' and not all(i in hidden for i, _ in c) and max(shape[i, 1] for i, _ in c) > waist]


# ---------- frames: rest, plus one per morph ----------
NECK = joint(rig['neck_01']['head']['cube_name'])
HEAD = joint(rig['head']['head']['cube_name'])


hair_wave = None


def wavy(points):
    """Soft waves and extra volume in the lengths below ear level (decimetres)."""
    global hair_wave
    if hair_wave is None:
        x, y, z = points.T
        length = np.clip((HEAD[1] + 0.4 - y) / 2.0, 0, 1) ** 0.8
        hair_wave = np.c_[x * 0.07 * length + 0.24 * length * np.sin(y * 6.2 + x * 1.6),
                          np.zeros_like(y),
                          0.17 * length * np.cos(y * 5.4 + 1.0 + x * 1.2) + 0.05 * length]
    return points + hair_wave


def smooth(x):
    x = np.clip(x, 0, 1)
    return x * x * (3 - 2 * x)


def breathe(points):
    """The ribcage swells forwards and the shoulders lift a little (decimetres)."""
    x, y, z = points.T
    apex = joint('joint-pelvis')[1] + 1.6
    chest = smooth((y - (apex - 0.8)) / 1.4) * (1 - smooth((y - (NECK[1] - 1.6)) / 1.2))
    shoulders = smooth((np.abs(x) - 0.9) / 0.8) * smooth((y - (NECK[1] - 2.2)) / 0.8) * (1 - smooth((y - (NECK[1] - 0.2)) / 0.5))
    return points + np.c_[np.zeros_like(x), 0.05 * shoulders, 0.07 * chest * (z > 0) + 0.03 * chest * (z <= 0)]


def look(points, yaw, pitch):
    """Turns each eyeball about its own centre."""
    out = points.copy()
    for mask in (points[:, 0] > 0, points[:, 0] < 0):
        c = points[mask].mean(axis=0)
        q = axis_angle((0, 1, 0), yaw) @ axis_angle((1, 0, 0), pitch)
        out[mask] = (points[mask] - c) @ q.T + c
    return out


def frame(delta=0, extra=None, gaze=None, breath=False):
    body = shape + delta
    matrices = pose(extra or {})
    out = {'skin': skin(body, W, matrices)}
    for p in pieces:
        fitted = p.fit(body)
        out[p.name] = skin(wavy(fitted) if p.name == 'hair' else fitted, p.weights(), matrices)
    if gaze:
        out['eyes'] = look(out['eyes'], *gaze)
    if breath:
        for name in ('skin', 'suit', 'top'):
            out[name] = breathe(out[name])
    return out


YAW, PITCH, LIFT = 0.2, 0.12, 0.2
rest = frame()
morphs = {name: frame(delta=d) for name, d in EXPRESSIONS.items()}
morphs['headYaw'] = frame(extra={'neck_01': axis_angle((0, 1, 0), YAW)})
morphs['headPitch'] = frame(extra={'neck_01': axis_angle((1, 0, 0), PITCH)})
morphs['gesture'] = frame(extra={'lowerarm_r': axis_angle((1, 0, 0), -LIFT)})
morphs['gestureL'] = frame(extra={'lowerarm_l': axis_angle((1, 0, 0), -LIFT * 4.5), 'upperarm_l': axis_angle((1, 0, 0), -LIFT * 0.8)})
morphs['gestureR'] = frame(extra={'upperarm_r': axis_angle((1, 0, 0), -LIFT * 1.2), 'lowerarm_r': axis_angle((1, 0, 0), -LIFT * 2.5)})
morphs['gazeX'] = frame(gaze=(0.3, 0))
morphs['gazeY'] = frame(gaze=(0, 0.25))
morphs['breath'] = frame(breath=True)


# ---------- glTF ----------
def normals(points, faces):
    n = np.zeros_like(points)
    for _, corners in faces:
        ids = [i for i, _ in corners]
        for t in range(1, len(ids) - 1):
            a, b, c = ids[0], ids[t], ids[t + 1]
            face = np.cross(points[b] - points[a], points[c] - points[a])
            n[a] += face; n[b] += face; n[c] += face
    length = np.linalg.norm(n, axis=1, keepdims=True)
    return np.divide(n, length, out=np.zeros_like(n), where=length > 0)


SCALE = 0.1  # decimetres to metres
blob, views, accessors, meshes, nodes = bytearray(), [], [], [], []


def accessor(array, kind, component=5126, bounds=False, target_=34962):
    data = array.astype({5126: np.float32, 5125: np.uint32}[component]).tobytes()
    views.append({'buffer': 0, 'byteOffset': len(blob), 'byteLength': len(data), 'target': target_})
    blob.extend(data)
    while len(blob) % 4:
        blob.append(0)
    a = {'bufferView': len(views) - 1, 'componentType': component, 'count': len(array), 'type': kind}
    if bounds:
        a['min'] = array.astype(np.float32).min(axis=0).tolist()
        a['max'] = array.astype(np.float32).max(axis=0).tolist()
    accessors.append(a)
    return len(accessors) - 1


# The blazer opens in a V that the material cuts smoothly (see Professor3D.tsx); the shirt shows through it.
APEX, TOP = joint('joint-pelvis')[1] + 1.6, NECK[1] - 0.1


# Where the front of the white top's neckline sits.
_t = next(p for p in pieces if p.name == 'top')
_front = rest['top'][(np.abs(rest['top'][:, 0]) < 0.3) & (rest['top'][:, 2] > 0)]
SHIRT_NECK = float(_front[:, 1].max())
print('shirt neckline y', SHIRT_NECK, 'neck joint y', NECK[1], 'apex', APEX)


def trim(name, faces):
    """The blazer opens in a deep V at the front; the white top shows beneath. Only the shirt's upper half is kept."""
    pts = rest[name]
    keep = []
    top, apex = TOP, APEX
    for g, c in faces:
        centre = pts[[i for i, _ in c]].mean(axis=0)
        if name == 'skin' and centre[2] > 0 and APEX - 0.4 < centre[1] < SHIRT_NECK + 0.05 and abs(centre[0]) < 2.3:
            continue  # the white top covers the chest here
        if name == 'top':
            # Only the part that shows through the opening of the blazer.
            open_ = 0.09 + 0.95 * np.clip((centre[1] - apex) / (top - apex), 0, 1) ** 0.9
            if centre[2] < 0 or centre[1] < apex - 0.4 or abs(centre[0]) > open_ + 0.6:
                continue
        keep.append((g, c))
    return keep


def add_mesh(name, faces, uv):
    faces = trim(name, faces)
    corners, index, order = [], [], {}
    for _, face in faces:
        ids = []
        for c in face:
            if c not in order:
                order[c] = len(corners); corners.append(c)
            ids.append(order[c])
        for t in range(1, len(ids) - 1):
            index += [ids[0], ids[t], ids[t + 1]]
    vi = np.array([c[0] for c in corners]); ti = np.array([c[1] for c in corners])
    n0 = normals(rest[name], faces)
    tex = uv[ti].copy(); tex[:, 1] = 1 - tex[:, 1]
    primitive = {
        'attributes': {
            'POSITION': accessor(rest[name][vi] * SCALE, 'VEC3', bounds=True),
            'NORMAL': accessor(n0[vi], 'VEC3'),
            'TEXCOORD_0': accessor(tex, 'VEC2'),
        },
        'indices': accessor(np.array(index), 'SCALAR', 5125, target_=34963),
        'targets': [],
    }
    names = []
    for key, moved in morphs.items():
        if np.abs(moved[name] - rest[name]).max() < 1e-7:
            continue  # this morph leaves the mesh alone
        n1 = normals(moved[name], faces)
        primitive['targets'].append({
            'POSITION': accessor((moved[name][vi] - rest[name][vi]) * SCALE, 'VEC3', bounds=True),
            'NORMAL': accessor(n1[vi] - n0[vi], 'VEC3'),
        })
        names.append(key)
    meshes.append({'name': name, 'primitives': [primitive], 'extras': {'targetNames': names}, 'weights': [0] * len(names)})
    nodes.append({'name': name, 'mesh': len(meshes) - 1})


add_mesh('skin', body_faces, base_uv)
for p in pieces:
    add_mesh(p.name, p.faces, p.uv)

gltf = {
    'asset': {'version': '2.0', 'generator': 'build_tutor.py', 'copyright': 'CC0, MakeHuman community assets'},
    'scene': 0, 'scenes': [{'nodes': list(range(len(nodes)))}], 'nodes': nodes, 'meshes': meshes,
    'accessors': accessors, 'bufferViews': views, 'buffers': [{'byteLength': len(blob)}],
}
js = json.dumps(gltf, separators=(',', ':')).encode()
js += b' ' * (-len(js) % 4)
with open(OUT / 'tutor.glb', 'wb') as f:
    f.write(struct.pack('<III', 0x46546C67, 2, 12 + 8 + len(js) + 8 + len(blob)))
    f.write(struct.pack('<II', len(js), 0x4E4F534A) + js)
    f.write(struct.pack('<II', len(blob), 0x004E4942) + bytes(blob))

# ---------- where jewellery and glasses go ----------
eyes = rest['eyes']
anchors = {'neck': (NECK * SCALE).tolist(), 'head': (HEAD * SCALE).tolist(), 'yaw': YAW, 'pitch': PITCH}
for side, mask in (('eyeL', eyes[:, 0] > 0), ('eyeR', eyes[:, 0] < 0)):
    e = eyes[mask]
    centre = (e.max(axis=0) + e.min(axis=0)) / 2
    anchors[side] = (np.array([centre[0], centre[1], e[:, 2].max()]) * SCALE).tolist()
# A string of pearls lying on the chest.
surface = np.vstack([rest['skin'][sorted({i for _, c in body_faces for i, _ in c})], rest['suit']])
pearls = []
for t in np.linspace(0, 1, 41):
    x = (t - 0.5) * 0.84
    y = NECK[1] - 0.12 - np.sin(np.pi * t) ** 0.8 * 0.72
    near = surface[(np.abs(surface[:, 0] - x) < 0.11) & (np.abs(surface[:, 1] - y) < 0.11) & (surface[:, 2] > NECK[2] - 0.1)]
    if len(near):
        pearls.append([x, y, near[:, 2].max() + 0.035])
pearls = np.array(pearls)
for _ in range(3):
    pearls[1:-1, 2] = (pearls[:-2, 2] + pearls[1:-1, 2] * 2 + pearls[2:, 2]) / 4
anchors['pearls'] = []  # the AI badge takes the place of a necklace
anchors['open'] = {'apex': float(APEX * SCALE), 'top': float(TOP * SCALE)}
posed = pose({})
wrist_head, wrist_tail = bone_ends('hand_l')
hand = BONES.index('hand_l')
wrist = (posed[hand] @ np.append(wrist_head, 1))[:3]
tip = (posed[hand] @ np.append(wrist_tail, 1))[:3]
anchors['handL'] = {'pos': (wrist * SCALE).tolist(), 'dir': unit(tip - wrist).tolist()}
cloth_pts = rest['suit']
spot = np.array([1.25, NECK[1] - 1.0])
near = cloth_pts[np.linalg.norm(cloth_pts[:, :2] - spot, axis=1) < 0.45]
anchors['badge'] = (np.array([spot[0], spot[1], near[:, 2].max() + 0.03]) * SCALE).tolist() if len(near) else None
ears = sum(np.linalg.norm(target(f'ears/{s}-ear-lobe-incr'), axis=1) for s in ('l', 'r'))
lobe = np.flatnonzero(ears > ears.max() * 0.5)
for side, mask_ in (('lobeL', shape[lobe, 0] > 0), ('lobeR', shape[lobe, 0] < 0)):
    points = rest['skin'][lobe[mask_]]
    anchors[side] = (np.array([points[:, 0].mean(), points[:, 1].min(), points[:, 2].mean()]) * SCALE).tolist()
json.dump(anchors, open(OUT / 'anchors.json', 'w'), separators=(',', ':'))


# ---------- textures ----------
def save(image, name, size, **kw):
    image.resize((size, size), Image.LANCZOS).save(OUT / f'{name}.webp', 'WEBP', method=6, **kw)


def pixels(path, mode='RGBA'):
    return np.asarray(Image.open(ASSETS / path).convert(mode), np.float32) / 255


# Smooth young skin in a warm, glowing tone.
skin_tex = pixels('skins/young_caucasian_female/young_lightskinned_female_diffuse.png', 'RGB')
skin_tex = skin_tex * [0.9, 0.77, 0.7]
def periodic_noise(size, falloff, seed):
    """Tileable noise: white noise shaped in the frequency domain."""
    rng = np.random.default_rng(seed)
    f = np.hypot(*np.meshgrid(np.fft.fftfreq(size), np.fft.rfftfreq(size), indexing='ij'))
    f[0, 0] = 1
    spectrum = np.fft.rfft2(rng.normal(size=(size, size))) / f ** falloff
    spectrum[0, 0] = 0
    n = np.fft.irfft2(spectrum, s=(size, size))
    return n / n.std()


# Natural variation in skin tone: faint blotchy warmth, never a flat colour.
warm = periodic_noise(2048, 1.6, 21)[..., None]
fine = periodic_noise(2048, 0.6, 22)[..., None]
skin_tex = skin_tex * (1 + 0.018 * warm * np.array([0.6, 1.0, 1.0])) * (1 + 0.012 * fine)

# Pores and fine lines for the skin's close-up detail (tiled over the skin texture).
pores = np.clip(periodic_noise(512, 0.15, 5), -1, 2.5)
pores = np.where(pores > 1.4, pores - 1.4, 0) * -1  # small pits
lines = periodic_noise(512, 1.1, 6)
height = pores * 0.9 + lines * 0.18 + periodic_noise(512, 0.45, 7) * 0.22
gx = (np.roll(height, -1, 1) - np.roll(height, 1, 1)) * 0.5
gy = (np.roll(height, -1, 0) - np.roll(height, 1, 0)) * 0.5
normal = np.dstack([-gx, gy, np.ones_like(gx) * 0.5])
normal = normal / np.linalg.norm(normal, axis=2, keepdims=True)
Image.fromarray(((normal * 0.5 + 0.5) * 255).astype(np.uint8)).save(OUT / 'skin_detail.webp', 'WEBP', quality=93)
rough = np.clip(0.62 + 0.09 * periodic_noise(512, 0.8, 8) + 0.05 * pores, 0.25, 0.95)
Image.fromarray((np.dstack([rough * 0 + 1, rough, rough * 0 + 1]) * 255).astype(np.uint8)).save(OUT / 'skin_rough.webp', 'WEBP', quality=93)

# Makeup, painted onto the regions that the matching face targets move.
def region(names, floor):
    pull = sum(np.linalg.norm(target(n), axis=1) for n in names)
    pull = pull / pull.max()
    layer = Image.new('L', (2048, 2048), 0)
    draw = ImageDraw.Draw(layer)
    for _, corners in body_faces:
        strength = min(pull[i] for i, _ in corners)
        if strength > floor:
            draw.polygon([(base_uv[t][0] * 2047, (1 - base_uv[t][1]) * 2047) for _, t in corners], fill=int(255 * min(1, strength * 2)))
    return layer


def paint(layer, blur, colour, amount):
    global skin_tex
    a = np.asarray(layer.filter(ImageFilter.GaussianBlur(blur)), np.float32)[..., None] / 255 * amount
    skin_tex = skin_tex * (1 - a) + skin_tex * np.array(colour) * a


paint(region(['mouth/mouth-upperlip-volume-incr', 'mouth/mouth-lowerlip-volume-incr'], 0.2), 3, [1.0, 0.62, 0.66], 0.55)  # rose lips
paint(region(['cheek/l-cheek-volume-incr', 'cheek/r-cheek-volume-incr'], 0.35), 38, [1.0, 0.8, 0.8], 0.55)  # blush
paint(region(['eyes/l-eye-eyefold-convex', 'eyes/r-eye-eyefold-convex'], 0.25), 10, [0.9, 0.74, 0.78], 0.5)  # soft eyeshadow
paint(region(['eyes/l-eye-height1-incr', 'eyes/r-eye-height1-incr'], 0.55), 2.5, [0.45, 0.33, 0.33], 0.55)  # eyeliner
save(Image.fromarray((skin_tex.clip(0, 1) * 255).astype(np.uint8)), 'skin', 2048, quality=88)

# Tailoring: the pinstripes become a plain midnight-navy wool.
suit = Image.open(ASSETS / 'clothes/female_elegantsuit01/female_elegantsuit01_diffuse.png').convert('RGB')
rgb = np.asarray(suit, np.float32) / 255
lum = rgb @ [0.299, 0.587, 0.114]
sat = rgb.max(axis=2) - rgb.min(axis=2)
skirt = (np.abs(rgb - rgb[100, 100]).max(axis=2) < 0.09).astype(np.float32)
skirt = np.asarray(Image.fromarray((skirt * 255).astype(np.uint8)).filter(ImageFilter.MedianFilter(7)), np.float32)[..., None] / 255
weave = np.random.default_rng(7).normal(1, 0.05, lum.shape)[..., None]
cloth = (np.array([0.9, 0.91, 0.94]) * (1 - skirt) + np.array([0.86, 0.87, 0.91]) * skirt) * np.clip(weave, 0.9, 1.1)
# Glowing cyan seams along the edge of every panel of the jacket.
panel = Image.fromarray((((1 - skirt[..., 0]) > 0.5) * 255).astype(np.uint8))
edge = np.asarray(panel, np.float32) - np.asarray(panel.filter(ImageFilter.MinFilter(11)), np.float32)
edge = np.asarray(Image.fromarray(edge.clip(0, 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(1.6)), np.float32)[..., None] / 255
glow = edge.clip(0, 1) * np.array([0.1, 0.85, 1.0])
save(Image.fromarray((glow.clip(0, 1) * 255).astype(np.uint8)), 'suit_glow', 1024, quality=90)
save(Image.fromarray((cloth.clip(0, 1) * 255).astype(np.uint8)), 'suit', 1024, quality=90)
save(Image.open(ASSETS / 'clothes/female_elegantsuit01/female_elegantsuit01_normal.png').convert('RGB'), 'suit_normal', 1024, quality=92)
save(Image.open(ASSETS / 'clothes/female_elegantsuit01/female_elegantsuit01_ao.png').convert('RGB'), 'suit_ao', 1024, quality=85)

# The white top worn under the blazer.
white = (np.array([0.55, 0.68, 0.86]) * np.random.default_rng(3).normal(1, 0.025, (512, 512, 1))).clip(0, 1)
Image.fromarray((white * 255).astype(np.uint8)).save(OUT / 'top.webp', 'WEBP', quality=90)
save(Image.open(ASSETS / 'clothes/female_casualsuit01/female_casualsuit01_normal.png').convert('RGB'), 'top_normal', 512, quality=90)

hair = pixels(f'hair/{HAIR}/{HAIR}_diffuse.png')
tone = hair[..., :3] @ [0.299, 0.587, 0.114]
tone = tone / tone[hair[..., 3] > 0.5].mean()  # same depth of colour whichever style is used
hair[..., :3] = np.clip(tone[..., None] * [0.085, 0.052, 0.042], 0, 1)
save(Image.fromarray((hair * 255).astype(np.uint8), 'RGBA'), 'hair', 1024, quality=92)

for name, path, size in [
    ('eyes', 'eyes/materials/brown_eye.png', 512),
    ('brows', 'eyebrows/eyebrow006/eyebrow006.png', 512),
    ('lashes', 'eyelashes/eyelashes03/eyelashes03.png', 512),
    ('teeth', 'teeth/teeth_base/teeth.png', 512),
    ('tongue', 'tongue/tongue01/tongue01_diffuse.png', 256),
]:
    save(Image.open(ASSETS / path).convert('RGBA'), name, size, quality=92)

(OUT / 'LICENSE.txt').write_text(
    'tutor.glb and the textures in this folder are built from MakeHuman community assets\n'
    '(https://www.makehumancommunity.org), released under CC0 1.0. See scripts/build_tutor.py.\n', encoding='utf-8')
for f in sorted(OUT.iterdir()):
    print(f'{f.stat().st_size / 1024:8.0f} KB  {f.name}')

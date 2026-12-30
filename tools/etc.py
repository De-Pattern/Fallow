# The models' pictures for a phone, in a form its graphics read as they are (ETC2, four bits a point), so that they are never unpacked: an eighth of the memory, and nothing to decode while loading.
#   python tools/etc.py [part of a file's name]      reads public/scan/**/*.glb, writes public/scan/etc/<folder>-<name>.etc for each (only what has changed), and says how far the pictures are from the originals
# A file: 'FETC', the length of a header, the header (JSON: per picture its number in the glb, and its sizes with where each begins), the blocks. Colour is at most 512 across, everything else 256. A picture with
# something to see through, and those of the things whose lettering must stay sharp (KEEP in assets.js), are left to the ordinary way.
import sys, os, io, glob, json, struct, hashlib, re
from multiprocessing import Pool
import numpy as np
from PIL import Image
TAB = np.array([[2, 8], [5, 17], [9, 29], [13, 42], [18, 60], [24, 80], [33, 106], [47, 183]], np.int32); MODS = np.stack([TAB[:, 0], TAB[:, 1], -TAB[:, 0], -TAB[:, 1]], 1)
KEEP = re.compile(r'modular_chainlink_fence|hand_right|recorder|ham_radio|sampler|reel_to_reel|bench_|headphones|candle|lighter'); W = np.array([0.35, 0.5, 0.15], np.float32) * 3; VER = 3
def half(px, base):   # px: N,8,3  base: N,3 -> error, table, index
    d = px[:, None, None, :, :] - np.clip(base[:, None, None, None, :] + MODS[None, :, :, None, None], 0, 255); e = (d.astype(np.float32) ** 2 * W).sum(-1); i = e.argmin(2); m = e.min(2).sum(-1); t = m.argmin(1); r = np.arange(len(px)); return m[r, t], t, i[r, t]
def planar(b):   # b: N,16,3 in columns -> words and error
    x = np.repeat(np.arange(4), 4); y = np.tile(np.arange(4), 4); A = np.stack([1 - x / 4 - y / 4, x / 4, y / 4], 1); S = np.linalg.pinv(A); c = np.einsum('kp,npc->nkc', S, b.astype(np.float64)); q = np.zeros(c.shape, np.int64); full = np.zeros(c.shape, np.int64)
    for k, bits in ((0, 6), (1, 7), (2, 6)):
        mx = (1 << bits) - 1; q[:, :, k] = np.clip(np.rint(c[:, :, k] * mx / 255), 0, mx); v = q[:, :, k]; full[:, :, k] = (v << (8 - bits)) | (v >> (2 * bits - 8))
    O, H, V = full[:, 0], full[:, 1], full[:, 2]; o = np.clip((x[None, :, None] * (H - O)[:, None] + y[None, :, None] * (V - O)[:, None] + 4 * O[:, None] + 2) >> 2, 0, 255); err = ((o - b).astype(np.float32) ** 2 * W).sum((1, 2))
    (RO, GO, BO), (RH, GH, BH), (RV, GV, BV) = [[q[:, a, k].astype(np.uint64) for k in range(3)] for a in range(3)]; u = np.uint64; s = lambda v, n: v << u(n)
    w = s(RO, 57) | s(GO >> u(6), 56) | s(GO & u(63), 49) | s(BO >> u(5), 48) | s((BO >> u(3)) & u(3), 43) | s(BO & u(7), 39) | s(RH >> u(1), 34) | s(np.ones_like(RO), 33) | s(RH & u(1), 32) | s(GH, 25) | s(BH, 19) | s(RV, 13) | s(GV, 6) | BV
    sg = lambda v: np.where(v > 3, v.astype(np.int64) - 8, v.astype(np.int64)); f = lambda n, m: (w >> u(n)) & u(m)
    w |= s((f(59, 15).astype(np.int64) + sg(f(56, 7)) < 0).astype(np.uint64), 63); w |= s((f(51, 15).astype(np.int64) + sg(f(48, 7)) < 0).astype(np.uint64), 55); over = f(43, 3) + f(40, 3) >= u(4); w |= np.where(over, s(np.full_like(w, 7), 45), s(np.ones_like(w), 42)); return w, err
L = [np.arange(8), np.arange(8, 16)]; TB = [np.array([0, 1, 4, 5, 8, 9, 12, 13]), np.array([2, 3, 6, 7, 10, 11, 14, 15])]
def encode(b):   # b: N,16,3 uint8, points in columns
    b = b.astype(np.int32); n = len(b); best = np.full(n, np.inf, np.float32); out = np.zeros(n, np.uint64); u = np.uint64
    for flip, hs in ((0, L), (1, TB)):
        av = [b[:, h].mean(1) for h in hs]
        for diff in (1, 0):
            mx = 31 if diff else 15; c = [np.clip(np.rint(a * mx / 255), 0, mx).astype(np.int32) for a in av]
            if diff: c[1] = c[0] + np.clip(c[1] - c[0], -4, 3); c[1] = np.clip(c[1], 0, 31); full = [(k << 3) | (k >> 2) for k in c]
            else: full = [k * 17 for k in c]
            R = [half(b[:, hs[k]], full[k]) for k in (0, 1)]; e = R[0][0] + R[1][0]; w = np.zeros(n, np.uint64)
            for k, at in ((0, 56), (1, 48), (2, 40)): w |= (((c[0][:, k] << 3) | ((c[1][:, k] - c[0][:, k]) & 7)) if diff else ((c[0][:, k] << 4) | c[1][:, k])).astype(np.uint64) << u(at)
            w |= (R[0][1].astype(np.uint64) << u(37)) | (R[1][1].astype(np.uint64) << u(34)) | u(diff << 33) | u(flip << 32); ix = np.zeros((n, 16), np.uint64)
            for k in (0, 1): ix[:, hs[k]] = R[k][2].astype(np.uint64)
            for p in range(16): w |= ((ix[:, p] >> u(1)) << u(16 + p)) | ((ix[:, p] & u(1)) << u(p))
            g = e < best; best[g] = e[g]; out[g] = w[g]
    w, e = planar(b); g = e < best; best[g] = e[g]; out[g] = w[g]; return out, best
def level(im):   # an array h,w,3 -> bytes, error
    h, w = im.shape[:2]; H, X = (h + 3) // 4 * 4, (w + 3) // 4 * 4; im = np.pad(im, ((0, H - h), (0, X - w), (0, 0)), 'edge'); b = im.reshape(H // 4, 4, X // 4, 4, 3).transpose(0, 2, 3, 1, 4).reshape(-1, 16, 3); o, e = [], 0
    for i in range(0, len(b), 4096): q, r = encode(b[i:i + 4096]); o.append(q); e += r.sum()
    return np.concatenate(o).astype('>u8').tobytes(), e / (b.size)
def write(name, key, pics):   # pics: number, colour or not, the picture ready to go
    head, body, errs = [], b'', []
    for i, c, q in pics:
        lv = []; first = 1
        while True:
            data, e = level(np.asarray(q)); lv.append([q.width, q.height, len(body), len(data)]); body += data
            if first: errs.append(e); first = 0
            if q.width == 1 and q.height == 1: break
            q = q.resize((max(1, q.width // 2), max(1, q.height // 2)), Image.BOX)
        head.append({'i': i, 'c': c, 'l': lv})
    H = json.dumps({'key': key, 'im': head}, separators=(',', ':')).encode(); H += b' ' * (-len(H) % 8); open(f'public/scan/etc/{name}.etc', 'wb').write(b'FETC' + struct.pack('<I', len(H)) + H + body); return name, len(head), len(body), 10 * np.log10(255 ** 2 / max(1e-9, float(np.mean(errs)))), 10 * np.log10(255 ** 2 / max(1e-9, float(np.max(errs))))
def done(name, key):
    out = f'public/scan/etc/{name}.etc'
    if not os.path.exists(out): return False
    with open(out, 'rb') as h: h.seek(4); n = struct.unpack('<I', h.read(4))[0]; return json.loads(h.read(n))['key'] == key
def walls():   # the pictures of walls and floors (public/scan/tex), 512 across, all in one file: they are all wanted before the game starts, and itch.io takes no more than a thousand files
    fs = sorted(glob.glob('public/scan/tex/*.webp')); key = hashlib.md5(b''.join(open(f, 'rb').read() for f in fs)).hexdigest()[:12] + str(VER)
    if done('tex', key): return None
    return write('tex', key, [(os.path.splitext(os.path.basename(f))[0], int('_diff' in f), Image.open(f).convert('RGB').resize((512, 512), Image.BOX)) for f in fs])
def one(f):
    if f == 'walls': return walls()
    d = open(f, 'rb').read(); n = struct.unpack('<I', d[12:16])[0]; j = json.loads(d[20:20 + n]); ims = j.get('images', []); name = os.path.splitext(os.path.relpath(f, 'public/scan').replace(os.sep, '-'))[0]; key = hashlib.md5(d).hexdigest()[:12] + str(VER)
    if not ims or KEEP.search(f): return None
    if done(name, key): return None
    src = lambda t: (t.get('extensions', {}).get('EXT_texture_webp', {}).get('source', t.get('source'))); colour = set()
    for m in j.get('materials', []):
        for t in (m.get('pbrMetallicRoughness', {}).get('baseColorTexture'), m.get('emissiveTexture')):
            if t: colour.add(src(j['textures'][t['index']]))
    pics = []
    for i, im in enumerate(ims):
        v = j['bufferViews'][im['bufferView']]; a = 28 + n + v.get('byteOffset', 0); p = Image.open(io.BytesIO(d[a:a + v['byteLength']]))
        if p.mode in ('RGBA', 'LA', 'P') and np.asarray(p.convert('RGBA'))[..., 3].min() < 255: continue
        p = p.convert('RGB'); mx = 512 if i in colour else 256; k = min(1, mx / max(p.size)); w, h = [max(4, round(s * k / 4) * 4) for s in p.size]
        if w < 32 or h < 32: continue
        pics.append((i, int(i in colour), p.resize((w, h), Image.BOX if k < 1 else Image.BICUBIC) if (w, h) != p.size else p))
    return write(name, key, pics) if pics else None
if __name__ == '__main__':
    os.makedirs('public/scan/etc', exist_ok=True); fs = [f for f in glob.glob('public/scan/**/*.glb', recursive=True) if len(sys.argv) < 2 or sys.argv[1] in f] + (['walls'] if len(sys.argv) < 2 or sys.argv[1] == 'walls' else []); tot = 0; n = 0; worst = []
    with Pool(int(os.environ.get('N', 4))) as p:
        for r in p.imap_unordered(one, sorted(fs, key=lambda f: -os.path.getsize(f) if f != 'walls' else -1e12)):
            if r: tot += r[2]; n += r[1]; worst.append((r[4], r[3], r[0]))
    worst.sort(); print(n, 'pictures', round(tot / 1048576, 1), 'MB; likeness (dB, whole):', round(sum(w[1] for w in worst) / max(1, len(worst)), 1), ' the least like:', [(w[2], round(float(w[0]), 1)) for w in worst[:6]])
    names = sorted(os.path.splitext(os.path.basename(f))[0] for f in glob.glob('public/scan/etc/*.etc')); open('src/world/etclist.json', 'w', newline='\n').write(json.dumps(names, separators=(',', ':')) + '\n')

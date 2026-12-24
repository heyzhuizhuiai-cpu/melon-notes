# 從 Windows 內建的思源黑體（Noto Sans TC，OFL 授權）抽出，存成 assets/NotoSansTC.woff
# 改了文字以後重跑： "C:/Program Files/Blender Foundation/Blender 5.2/5.2/python/bin/python.exe" tools/font.py
import struct as s, zlib, os, sys
sys.stdout.reconfigure(errors='replace')
root = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
D = open('C:/Windows/Fonts/NotoSansTC-VF.ttf', 'rb').read()
want = set(range(0x20, 0x7F))
for f in ['index.html'] + ['js/%s.js' % n for n in ('app', 'data', 'sound')]:
    want |= {ord(c) for c in open(os.path.join(root, f), encoding='utf-8').read() if ord(c) > 126}
T = {}
for i in range(s.unpack('>H', D[4:6])[0]):
    t, _, o, l = s.unpack('>4sIII', D[12 + 16 * i:28 + 16 * i]); T[t.decode()] = D[o:o + l]
N = s.unpack('>H', T['maxp'][4:6])[0]
# 字碼 → 字形
cm, C = {}, T['cmap']
for i in range(s.unpack('>H', C[2:4])[0]):
    o = s.unpack('>I', C[8 + 8 * i:12 + 8 * i])[0]; fmt = s.unpack('>H', C[o:o + 2])[0]
    if fmt == 12:
        for g in range(s.unpack('>I', C[o + 12:o + 16])[0]):
            a, b, q = s.unpack('>III', C[o + 16 + 12 * g:o + 28 + 12 * g])
            for c in want:
                if a <= c <= b: cm[c] = q + c - a
assert cm, 'no format 12 cmap'
L = s.unpack('>%d%s' % (N + 1, 'I' if s.unpack('>h', T['head'][50:52])[0] else 'H'), T['loca'][:(N + 1) * (4 if T['head'][51] else 2)])
if not T['head'][51]: L = [x * 2 for x in L]
G = T['glyf']; keep, todo = set(), [0] + list(cm.values())
while todo:
    g = todo.pop()
    if g in keep: continue
    keep.add(g); d = G[L[g]:L[g + 1]]
    if d and s.unpack('>h', d[:2])[0] < 0:   # 組合字形：零件也要留
        p = 10
        while 1:
            fl, sub = s.unpack('>HH', d[p:p + 4]); todo.append(sub); p += 4 + (4 if fl & 1 else 2) + (2 if fl & 8 else 4 if fl & 0x40 else 8 if fl & 0x80 else 0)
            if not fl & 0x20: break
# 字形編號不變，沒用到的清空
out, loca = bytearray(), []
for g in range(N):
    loca.append(len(out))
    if g in keep: out += G[L[g]:L[g + 1]]; out += b'\0' * (-len(out) % 4)
loca.append(len(out)); T['glyf'] = bytes(out); T['loca'] = s.pack('>%dI' % (N + 1), *loca)
h = bytearray(T['head']); h[50:52] = b'\0\1'; h[8:12] = b'\0' * 4; T['head'] = bytes(h)
V = T['gvar']; _, _, ax, sc, so, gc, fl, ao = s.unpack('>HHHHIHHI', V[:20]); assert gc == N
VO = s.unpack('>%d%s' % (N + 1, 'I' if fl & 1 else 'H'), V[20:20 + (N + 1) * (4 if fl & 1 else 2)]); VO = VO if fl & 1 else [x * 2 for x in VO]
vd, vo = bytearray(), []
for g in range(N):
    vo.append(len(vd))
    if g in keep: vd += V[ao + VO[g]:ao + VO[g + 1]]; vd += b'\0' * (-len(vd) % 4)
vo.append(len(vd)); st = V[so:so + sc * ax * 2]; base = 20 + 4 * (N + 1)
T['gvar'] = s.pack('>HHHHIHHI', 1, 0, ax, sc, base, N, 1, base + len(st)) + s.pack('>%dI' % (N + 1), *vo) + st + bytes(vd)
# 用不到的寬度歸零，壓縮後更小
nh = s.unpack('>H', T['hhea'][34:36])[0]; H = bytearray(T['hmtx'])
for g in range(N):
    if g not in keep and g != nh - 1:
        p, n = (4 * g, 4) if g < nh else (4 * nh + 2 * (g - nh), 2); H[p:p + n] = b'\0' * n
T['hmtx'] = bytes(H)
segs = []
for c in sorted(cm):
    if segs and segs[-1][1] == c - 1 and segs[-1][2] + c - segs[-1][0] == cm[c]: segs[-1][1] = c
    else: segs.append([c, c, cm[c]])
T['cmap'] = s.pack('>HHHHI', 0, 1, 3, 10, 12) + s.pack('>HHIII', 12, 0, 16 + 12 * len(segs), 0, len(segs)) + b''.join(s.pack('>III', *x) for x in segs)
T['post'] = s.pack('>I', 0x30000) + T['post'][4:32]
tags = [t for t in ('OS/2', 'STAT', 'avar', 'cmap', 'fvar', 'gvar', 'glyf', 'head', 'hhea', 'hmtx', 'loca', 'maxp', 'name', 'post') if t in T]; tags.sort()
def cs(b): b += b'\0' * (-len(b) % 4); return sum(s.unpack('>%dI' % (len(b) // 4), b)) & 0xFFFFFFFF
n = len(tags); k = 1
while k * 2 <= n: k *= 2
sr = k * 16; es = k.bit_length() - 1
sf = s.pack('>IHHHH', 0x10000, n, sr, es, n * 16 - sr); o = 12 + 16 * n; rec = b''
for t in tags: rec += s.pack('>4sIII', t.encode(), cs(T[t]), o, len(T[t])); o += len(T[t]) + -len(T[t]) % 4
total = o; adj = (0xB1B0AFBA - cs(sf + rec) - sum(cs(T[t]) for t in tags)) & 0xFFFFFFFF
sums = {t: cs(T[t]) for t in tags}; h = bytearray(T['head']); h[8:12] = s.pack('>I', adj); T['head'] = bytes(h)
o = 44 + 20 * n; rec = b''; body = b''
for t in tags:
    z = zlib.compress(T[t], 9); z = z if len(z) < len(T[t]) else T[t]
    rec += s.pack('>4sIIII', t.encode(), o, len(z), len(T[t]), sums[t]); z += b'\0' * (-len(z) % 4); body += z; o += len(z)
open(os.path.join(root, 'assets/NotoSansTC.woff'), 'wb').write(s.pack('>4sIIHHIHHIIIII', b'wOFF', 0x10000, o, n, 0, total, 1, 0, 0, 0, 0, 0, 0) + rec + body)
print(len(cm), '字', o // 1024, 'KB；字型沒有：', ''.join(chr(c) for c in want if c not in cm))

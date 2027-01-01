import qrcode as q, numpy as np, zxingcpp as zx, random
from pyzbar.pyzbar import decode
from PIL import Image
from pathlib import Path
import base64, math

out = Path(__file__).resolve().parents[2] / "src/http/qart"
urls = ["https://rebuildup.dev", "https://x.com/361do_sleep"]
blocks = q.base.rs_blocks(6, 1)


def qr(data, m):
    a = q.QRCode(version=6, error_correction=1, border=4)
    b = q.util.BitBuffer()
    b.buffer = list(data)
    a.data_cache = q.util.create_bytes(b, blocks)
    a.makeImpl(False, m)
    return np.array(a.modules, dtype=np.uint8)


def maps():
    """Label modules by their interleaved bit index. -1 marks fixed patterns."""
    a = q.QRCode(version=6, error_correction=1, border=4)
    for i in range(11):
        a.data_cache = [
            sum(((j * 8 + k + 1) >> i & 1) << (7 - k) for k in range(8))
            for j in range(172)
        ]
        a.makeImpl(False, 0)
        if i == 0:
            b = q.QRCode(version=6, error_correction=1)
            b.data_cache = [0] * 172
            b.makeImpl(False, 0)
            ref = np.array(b.modules)
            res = np.zeros((41, 41), int)
        res += (np.array(a.modules) ^ ref).astype(int) << i
    return res - 1


pos = maps()


def solve(url):
    """Express data and parity bits as XORs of post-terminator padding bits."""
    data = bytearray.fromhex("4" + ("%02x" % len(url)) + url.encode().hex() + "0")
    n = len(data)
    data.extend(bytes(136 - n))
    rows = [0] * 1376
    for j in range(68):
        b = q.util.BitBuffer()
        b.buffer = [0] * 68
        b.buffer[j] = 1
        ec = q.util.create_bytes(b, blocks[:1])[68:]
        for k in range(8):
            for block in range(2):
                idx = block * 68 + j
                if idx < n:
                    continue
                bit = 1 << (idx * 8 + k)
                rows[(2 * j + block) * 8 + k] = bit
                for p, val in enumerate(ec):
                    v = q.base.gexp(q.base.glog(val) + 7 - k) if val else 0
                    while v:
                        h = v.bit_length()
                        rows[(136 + p * 2 + block) * 8 + 8 - h] |= bit
                        v ^= 1 << (h - 1)
    return data, rows


def make(idx, pattern):
    """Satisfy center modules first by Gaussian elimination over binary rows."""
    data, rows = sol[idx]
    m = mask
    base = qr(data, m)
    d = {}
    rng = random.Random(m)
    for y, x in sorted(
        np.argwhere(pos >= 0).tolist(), key=lambda p: -priority[tuple(p)] + rng.random()
    ):
        a = rows[pos[y, x]]
        b = int(base[y, x] ^ pattern[y, x])
        while a:
            t = a.bit_length() - 1
            if t not in d:
                d[t] = a, b
                break
            v, c = d[t]
            a ^= v
            b ^= c
    val = 0
    for t, (a, b) in sorted(d.items()):
        if (val & a).bit_count() % 2 != b:
            val |= 1 << t
    buf = bytearray(data)
    for k in range(1088):
        buf[k // 8] ^= ((val >> k) & 1) << (7 - k % 8)
    r = qr(buf, m)
    return r


sol = [solve(u) for u in urls]
Y, X = np.indices((41, 41))


def draw(t):
    p = np.zeros((41, 41), np.uint8)
    tick = t % 41
    d = t // 41
    sgn = [1, -1, -1, 1][d]
    h = [
        0,
        0,
        0,
        0,
        0,
        0,
        0,
        0,
        0,
        -1,
        -1,
        -2,
        -2,
        -1,
        1,
        3,
        5,
        6,
        7,
        7,
        7,
        7,
        6,
        5,
        3,
        1,
        -1,
        -2,
        -2,
        -1,
        0,
        1,
        1,
        0,
        0,
        0,
        0,
        0,
        0,
        0,
        0,
    ][tick]
    # Each row specifies the half-width of the head.
    shape = [2, 3, 4, 5, 5, 5, 5, 5, 5, 6]
    if h < 0:
        shape = [3, 5, 6, 6, 6, 6, 7] if h == -2 else [2, 4, 5, 6, 6, 6, 6, 7]
    elif tick in [14, 15, 24, 25]:
        shape = [1, 3, 4, 4, 4, 4, 4, 4, 4, 4, 4, 5]
    elif h > 4:
        shape = [2, 3, 4, 5, 5, 5, 5, 5, 5]
    base = 25 - max(0, h)
    cx = 18 + [0, 1, 0, -1][d] + sgn * (int(17 <= tick <= 22))
    top = base - len(shape)
    for i, w in enumerate(shape):
        p[top + i, cx - w : cx + w + 1] = 1
    w = 9 if h <= 0 else 7 if h < 4 else 6
    if h < 0:
        w = 10
    p[base, cx - w : cx + w + 1] = 1
    p[base + 1, cx - 4 : cx + 5] = 1
    p[base + 2, cx - 6 : cx + 6] = 1
    if h > 0:
        p[base + 2, cx - 6 : cx - 4] = 0
        p[base + 2, cx + 4 : cx + 6] = 0
        p[base + 1, cx + 5 : cx + 7] = 1
    if tick in [15, 16, 17, 18, 19, 20, 21, 22, 23, 24]:
        p[27, 14:23] = 1
        p[26, 18:21] = 1
        p[24 - ((tick - 15) % 4), 25] = 1
    if tick in (27, 28, 29, 30):
        p[23 - (tick - 27) // 2, 9] = p[23 - (tick - 27) // 2, 27] = 1
    ey = top + len(shape) // 2 - 1
    if h < 0:
        ey += 1
    blink = tick in (4, 5, 27, 28)
    p[ey : ey + 2, cx - 3 : cx - 1] = 0
    p[ey - 1 : ey + 3, cx + 1 : cx + 4] = 0
    p[ey : ey + 2, cx + 2 : cx + 4] = 0
    p[ey + 2 : ey + 4, cx : cx + 2] = 0
    p[ey + 3, cx - 1 : cx + 1] = 0
    if not blink:
        p[ey : ey + 2, cx + 2 : cx + 3] = 1
    else:
        p[ey, cx - 3 : cx - 1] = 1
        p[ey + 1, cx + 1 : cx + 4] = 1
    return p


priority = np.where((Y < 3) | (Y > 37) | (X < 3) | (X > 37), 0, 10)
priority[(X >= 8) & (X <= 28) & (Y >= 8) & (Y <= 28)] = 50
mask = 7
# Five rows per glyph, high bit at the left.
font = dict(
    S=[7, 4, 7, 1, 7],
    A=[2, 5, 7, 5, 5],
    M=[17, 27, 21, 17, 17],
    U=[5, 5, 5, 5, 7],
    I=[7, 2, 2, 2, 7],
    D=[6, 5, 5, 5, 6],
    O=[7, 5, 5, 5, 7],
    R=[6, 5, 6, 5, 5],
    E=[7, 4, 6, 4, 7],
    B=[6, 5, 6, 5, 6],
    L=[4, 4, 4, 4, 7],
    P=[6, 5, 6, 4, 4],
)


def artwork(name, t):
    if name == "icon":
        return draw(t)
    theta = math.tau * t / 41
    if name == "x":
        y = Y - 20 - round(2 * math.sin(theta))
        x = X - 18
        a = abs(x - 0.7 * y)
        return (
            (abs(y) <= 9)
            & (
                ((a <= 3.3) & (a >= 1.35))
                | ((abs(y) >= 8) & (a <= 3.3))
                | ((abs(x + 0.86 * y) <= 1.5) & (a >= 1.35))
            )
        ).astype(np.uint8)
    p = np.zeros((41, 41), np.uint8)
    for row, word in enumerate(
        ("SAMU", "IDO") if name == "samuido" else ("REBU", "ILDUP")
    ):
        widths = [5 if c == "M" else 3 for c in word]
        x = 18 - (sum(widths) + len(word) - 1) // 2
        for i, (c, w) in enumerate(zip(word, widths)):
            y = 14 + 8 * row + round(math.sin(theta - i * 0.7 - row))
            for j, bits in enumerate(font[c]):
                for k in range(w):
                    p[y + j, x + k] = (bits >> (w - 1 - k)) & 1
            x += w + 1
    return p


def generate(name):
    idx = int(name == "x")

    a = np.zeros((41, 41), np.uint8)
    for k in range(6):
        for j in range(4):
            x = j * 10 - k * 3 + 41
            y = x + 7 * k
            for i, l in [(1, 0), (2, 1), (0, 2), (1, 2), (2, 2)]:
                a[(y + l) % 41, (x + i) % 41] = 1
    orig = a.copy()
    frames = []
    for t in range(164):
        p = artwork(name, t)
        area = (
            sum(np.roll(p, (i, j), (0, 1)) for i in range(-1, 2) for j in range(-1, 2))
            > 0
        )
        r = make(idx, np.where(area, p, a))
        image = Image.fromarray(255 - 255 * np.pad(r, 4)).resize((392, 392), 0)
        result = zx.read_barcode(image)
        if (
            not result
            or result.text != urls[idx]
            or not any(v.data.decode() == urls[idx] for v in decode(image))
        ):
            raise ValueError((name, t))
        frames.append(base64.b64encode(np.packbits(r)).decode())
        c = sum(
            np.roll(a, (i, j), (0, 1)) for i in (-1, 0, 1) for j in (-1, 0, 1) if i or j
        )
        a = ((c == 3) | ((c == 2) & (a == 1))).astype(np.uint8)

    assert np.array_equal(a, orig)
    return (
        "// Generated by scripts/qart/generate.py. Each row is a 41x41 frame, MSB first.\nexport const "
        + name
        + " = [\n"
        + "".join("\t'" + f + "',\n" for f in frames)
        + "];\n"
    )


if __name__ == "__main__":
    for name in ("icon", "x", "samuido", "rebuildup"):
        (out / (name + ".ts")).write_text(generate(name), encoding="utf-8")
        print(name, flush=True)

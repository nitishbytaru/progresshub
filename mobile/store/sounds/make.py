"""Makes the two switch sounds (no samples, so nothing to license). Run: python3 store/sounds/make.py
Times follow src/crossing.tsx: plates land 110-340 ms, the FIT disc stamps at 340, the swap is at 440, the cover clears from 590."""
import math, os, random, struct, wave

SR = 32000
random.seed(5)
TAU = 2 * math.pi
RAW = os.path.join(os.path.dirname(__file__), "../../android/app/src/main/res/raw")


def band(n, lo, hi):
    """Noise between two cutoffs; lo and hi may move over time (functions of seconds)."""
    out, a, b = [], 0.0, 0.0
    for i in range(n):
        t, x = i / SR, random.uniform(-1, 1)
        a += (1 - math.exp(-TAU * hi(t) / SR)) * (x - a)
        b += (1 - math.exp(-TAU * lo(t) / SR)) * (a - b)
        out.append(a - b)
    return out


def add(mix, at, sound, gain=1.0):
    k = int(at * SR)
    for i, x in enumerate(sound):
        if 0 <= k + i < len(mix):
            mix[k + i] += x * gain


def clank(base, ring, seconds):
    """Iron on iron: a click, then partials that don't line up, high ones dying first."""
    parts = [(1, 1), (1.51, .7), (2.32, .6), (2.91, .45), (4.17, .35), (5.43, .25), (6.79, .18)]
    n = int(seconds * SR)
    phase = [random.random() * TAU for _ in parts]
    noise = band(n, lambda t: 1500, lambda t: 7000)
    return [
        sum(g * math.sin(TAU * base * r * i / SR + p) * math.exp(-i / SR * ring * (0.6 + 0.5 * r)) for (r, g), p in zip(parts, phase)) * 0.4
        + noise[i] * 2.2 * math.exp(-i / SR * 160)
        for i in range(n)
    ]


def thud(seconds=0.3):
    out, p = [], 0.0
    for i in range(int(seconds * SR)):
        t = i / SR
        p += TAU * (52 + 95 * math.exp(-t * 32)) / SR
        out.append(math.sin(p) * math.exp(-t * 13))
    return out


def save(name, mix):
    # Soft limit, short fades, one shared loudness.
    top = max(abs(x) for x in mix)
    mix = [math.tanh(1.6 * x / top) * 0.8 for x in mix]
    fade = int(0.12 * SR)
    for i in range(fade):
        mix[-1 - i] *= i / fade
    for i in range(64):
        mix[i] *= i / 64
    with wave.open(os.path.join(RAW, name), "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes(b"".join(struct.pack("<h", int(x * 32767)) for x in mix))


def plates():
    mix = [0.0] * int(1.25 * SR)
    # Six plates from the collar out, heaviest (lowest) first, each a little quicker and lighter.
    for i in range(6):
        add(mix, 0.12 + i * 0.037, clank(330 * 1.13**i, 15, 0.35), 0.5 - i * 0.03)
        add(mix, 0.12 + i * 0.037, thud(0.14), 0.3)
    add(mix, 0.34, clank(246, 4.5, 0.9), 0.95)
    add(mix, 0.34, thud(), 1.25)
    # Sliding off the bar.
    n = int(0.42 * SR)
    add(mix, 0.6, [x * math.sin(math.pi * i / n) ** 2 for i, x in enumerate(band(n, lambda t: 900, lambda t: 2600 + 3500 * t))], 0.5)
    save("to_fit.wav", mix)


def flyby():
    """A car goes past: pitch drops and the tone dulls as it passes, loudest as the screen is covered."""
    n = int(1.25 * SR)
    passing = 0.40
    mix, phase, low = [], 0.0, 0.0
    air = band(n, lambda t: 350, lambda t: 1200 + 5200 * math.exp(-((t - passing) / 0.16) ** 2))
    for i in range(n):
        t = i / SR
        x = (t - passing) * 5.5
        doppler = 1 / (1 + 0.24 * x / math.sqrt(1 + x * x))
        phase += 215 * (1 + 0.1 * t) * doppler / SR
        near = 1 / (1 + x * x) ** 0.8
        saw = sum(math.sin(TAU * phase * k + 0.6 * k * k) / k**0.8 for k in (1, 2, 3, 4, 6, 9, 12))
        saw += 0.5 * math.sin(TAU * phase * 0.5)
        saw *= 1 + 0.22 * math.sin(TAU * phase * 0.25)
        low += (1 - math.exp(-TAU * (700 + 4200 * near) / SR)) * (math.tanh(saw) - low)
        mix.append((low * 0.75 + air[i] * 1.5) * (near * 0.95 + 0.04) * min(1, t / 0.05))
    save("to_x.wav", mix)


plates()
flyby()

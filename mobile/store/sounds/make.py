"""Makes the two switch sounds: the car is synthesised, the plates are real gym recordings (gym/SOURCES.md, CC0). Run: python3 store/sounds/make.py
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


def clip(name):
    with wave.open(os.path.join(os.path.dirname(__file__), "gym", name + ".wav")) as w:
        return [x / 32768 for x in struct.unpack(f"<{w.getnframes()}h", w.readframes(w.getnframes()))]


def save(name, mix, drive=3):
    # Soft limit, short fades, one shared loudness.
    top = max(abs(x) for x in mix)
    mix = [math.tanh(drive * x / top) * 0.97 for x in mix]
    fade = int(0.12 * SR)
    for i in range(fade):
        mix[-1 - i] *= i / fade
    for i in range(64):
        mix[i] *= i / 64
    with wave.open(os.path.join(RAW, name), "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes(b"".join(struct.pack("<h", int(x * 32767)) for x in mix))


def plates():
    mix = [0.0] * int(1.02 * SR)
    # Plates go onto the bar as the coloured ones land, each a little harder.
    for name, at, gain in (("plate-1", 0.12, 0.45), ("plate-2", 0.195, 0.55), ("plate-3", 0.27, 0.65)):
        add(mix, at, clip(name), gain)
    # The heavy drop, as the FIT plate stamps down. Cut before its second bounce, so it ends with the animation.
    add(mix, 0.34, clip("drop")[: int(0.64 * SR)], 1.3)
    save("to_fit.wav", mix, 2)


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

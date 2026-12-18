"""Synthesizes the 3-act score (-22 dB under VO) + beat-synced SFX for
'Why He Cut 10,000 Grooves Into a Brand-New Runway'.
"""
import numpy as np
import soundfile as sf
from scipy.signal import butter, filtfilt

SR = 44100
DUR = 84.30
N = int(DUR * SR)
rng = np.random.default_rng(777)


def lowpass(x, fc, order=3):
    b, a = butter(order, min(0.99, fc / (SR / 2)), btype="low")
    return filtfilt(b, a, x)


def bandpass(x, f1, f2, order=2):
    b, a = butter(order, [max(0.001, f1 / (SR / 2)), min(0.99, f2 / (SR / 2))], btype="band")
    return filtfilt(b, a, x)


def highpass(x, fc, order=2):
    b, a = butter(order, max(0.001, fc / (SR / 2)), btype="high")
    return filtfilt(b, a, x)


def add_at(buf, t_sec, clip, gain=1.0):
    i0 = int(t_sec * SR)
    i1 = min(len(buf), i0 + len(clip))
    if i0 < len(buf) and i1 > i0:
        buf[i0:i1] += clip[: i1 - i0] * gain


def midi_to_hz(m):
    return 440.0 * (2.0 ** ((m - 69.0) / 12.0))


# ---------------- Instruments ----------------
def plucked_string(freq, dur=0.40):
    n = int(dur * SR)
    t = np.linspace(0, dur, n, endpoint=False)
    s = (
        np.sin(2 * np.pi * freq * t) * np.exp(-t * 7.5)
        + 0.48 * np.sin(2 * np.pi * freq * 2.0 * t) * np.exp(-t * 15.0)
        + 0.20 * np.sin(2 * np.pi * freq * 3.0 * t) * np.exp(-t * 24.0)
    )
    return s * np.minimum(1.0, t / 0.004)


def piano_chord(freqs, dur=2.6):
    n = int(dur * SR)
    t = np.linspace(0, dur, n, endpoint=False)
    out = np.zeros(n)
    for f in freqs:
        out += (
            np.sin(2 * np.pi * f * t) * np.exp(-t * 1.4)
            + 0.35 * np.sin(2 * np.pi * f * 2.0 * t) * np.exp(-t * 3.2)
            + 0.12 * np.sin(2 * np.pi * f * 3.0 * t) * np.exp(-t * 5.0)
        )
    out /= max(1, len(freqs))
    return out * np.minimum(1.0, t / 0.015) * np.minimum(1.0, (dur - t) / 0.25)


def kick_drum(f0=115.0, dur=0.28):
    t = np.linspace(0, dur, int(dur * SR), endpoint=False)
    f = f0 * np.exp(-t * 24.0) + 42.0
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 11.0)


def snare_hit(dur=0.18):
    t = np.linspace(0, dur, int(dur * SR), endpoint=False)
    n = bandpass(rng.standard_normal(len(t)), 1200, 6500) * np.exp(-t * 22.0)
    b = np.sin(2 * np.pi * 185 * t) * np.exp(-t * 28.0)
    return n * 0.7 + b * 0.4


# ---------------- SFX ----------------
def concrete_saw_whine(dur=5.4):
    t = np.linspace(0, dur, int(dur * SR), endpoint=False)
    f = 980 + 180 * np.sin(2 * np.pi * 1.8 * t) + 120 * (t / dur)
    ph = 2 * np.pi * np.cumsum(f) / SR
    whine = (np.sin(ph) + 0.4 * np.sin(2 * ph) + 0.2 * np.sin(3 * ph)) * 0.28
    grit = bandpass(rng.standard_normal(len(t)), 1800, 5600) * 0.22
    env = np.minimum(1.0, t / 0.25) * np.minimum(1.0, (dur - t) / 0.08)
    return (whine + grit) * env


def deadpan_thud():
    t = np.linspace(0, 0.45, int(0.45 * SR), endpoint=False)
    f = 82 * np.exp(-t * 10) + 36
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 8.5) * 0.85


def rain_wash(dur=6.5):
    n = int(dur * SR)
    t = np.linspace(0, dur, n, endpoint=False)
    r = bandpass(rng.standard_normal(n), 800, 6200) * 0.25
    env = np.minimum(1.0, t / 0.4) * np.minimum(1.0, (dur - t) / 0.4)
    return r * env


def tire_screech(dur=1.1):
    t = np.linspace(0, dur, int(dur * SR), endpoint=False)
    f = 1450 + 220 * np.sin(2 * np.pi * 14 * t)
    s = bandpass(np.sin(2 * np.pi * np.cumsum(f) / SR) + 0.5 * rng.standard_normal(len(t)), 900, 4200)
    env = np.sin(np.pi * t / dur) ** 0.8
    return s * env * 0.42


def stamp_click():
    t = np.linspace(0, 0.22, int(0.22 * SR), endpoint=False)
    return (np.sin(2 * np.pi * 120 * np.exp(-t * 18) * t) * 0.7 + highpass(rng.standard_normal(len(t)), 2400) * np.exp(-t * 60) * 0.4) * np.exp(-t * 14)


def glass_squeak():
    t = np.linspace(0, 0.16, int(0.16 * SR), endpoint=False)
    f = 2200 + 600 * np.sin(2 * np.pi * 16 * t)
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.sin(np.pi * t / 0.16) * 0.22


def broom_clatter():
    out = np.zeros(int(0.6 * SR))
    for k, dt in enumerate([0.0, 0.11, 0.20, 0.28]):
        t = np.linspace(0, 0.12, int(0.12 * SR), endpoint=False)
        hit = bandpass(rng.standard_normal(len(t)), 500, 3200) * np.exp(-t * 38) * (0.75 ** k)
        add_at(out, dt, hit, 0.7)
    return out


def caliper_click():
    t = np.linspace(0, 0.08, int(0.08 * SR), endpoint=False)
    return (np.sin(2 * np.pi * 2400 * t) * 0.5 + highpass(rng.standard_normal(len(t)), 3500) * 0.6) * np.exp(-t * 95)


def thunderclap(dur=2.4):
    t = np.linspace(0, dur, int(dur * SR), endpoint=False)
    crack = bandpass(rng.standard_normal(len(t)), 400, 4500) * np.exp(-t * 7.5) * 0.8
    rumble = lowpass(rng.standard_normal(len(t)), 160) * np.exp(-t * 1.4) * 1.2
    return crack + rumble


def jet_thrusters(dur=6.2):
    t = np.linspace(0, dur, int(dur * SR), endpoint=False)
    roar = lowpass(rng.standard_normal(len(t)), 750) * 0.45 + bandpass(rng.standard_normal(len(t)), 900, 3400) * 0.22
    env = np.minimum(1.0, t / 0.35) * np.minimum(1.0, (dur - t) / 0.5)
    return roar * env


def hydroplane_hiss(dur=2.8):
    t = np.linspace(0, dur, int(dur * SR), endpoint=False)
    h = bandpass(rng.standard_normal(len(t)), 2400, 7800) * (0.6 + 0.4 * np.sin(2 * np.pi * 5 * t))
    return h * np.sin(np.pi * t / dur) * 0.35


def mud_splash():
    t = np.linspace(0, 0.9, int(0.9 * SR), endpoint=False)
    thump = np.sin(2 * np.pi * 58 * t) * np.exp(-t * 6.5) * 0.9
    spl = bandpass(rng.standard_normal(len(t)), 350, 2400) * np.exp(-t * 5.0) * 0.7
    return thump + spl


def water_jet_whoosh(dur=3.8):
    t = np.linspace(0, dur, int(dur * SR), endpoint=False)
    w = bandpass(rng.standard_normal(len(t)), 1100, 6200) * (0.65 + 0.35 * np.sin(2 * np.pi * 7 * t))
    return w * np.minimum(1.0, t / 0.25) * np.minimum(1.0, (dur - t) / 0.35) * 0.45


def tire_grip():
    t = np.linspace(0, 0.35, int(0.35 * SR), endpoint=False)
    return bandpass(rng.standard_normal(len(t)), 600, 2600) * np.exp(-t * 14) * 0.55 + kick_drum(90, 0.35)[:len(t)] * 0.5


def mug_clink():
    t = np.linspace(0, 0.45, int(0.45 * SR), endpoint=False)
    return (np.sin(2 * np.pi * 2450 * t) + 0.5 * np.sin(2 * np.pi * 3890 * t)) * np.exp(-t * 11) * 0.45


def main():
    vo, sr = sf.read("audio/vo.wav")
    if vo.ndim > 1:
        vo = vo.mean(axis=1)
    assert sr == SR, f"Expected {SR}Hz, got {sr}"
    if len(vo) < N:
        vo = np.pad(vo, (0, N - len(vo)))
    else:
        vo = vo[:N]

    active_mask = np.abs(vo) > 0.015
    vo_rms = np.sqrt(np.mean(vo[active_mask] ** 2)) if np.any(active_mask) else 0.15

    # ---------------- 1. Three-Act Score (-22 dB under VO) ----------------
    music = np.zeros(N)
    BPM = 112.0
    E8 = 60.0 / BPM / 2.0  # ~0.2678 s
    # Act 1 (0..55.7s): Curious plucked-string pulse (Am - F - C - G)
    prog1 = [
        (45, [57, 64, 69, 72]),
        (41, [57, 60, 65, 69]),
        (48, [60, 64, 67, 72]),
        (43, [59, 62, 67, 71]),
    ]
    step_t = 0.0
    i = 0
    while step_t < 79.0:
        bar = (i // 8) % 4
        s_in = i % 8
        bass_m, arp = prog1[bar]
        if step_t < 55.75:
            # Light curious plucks
            if s_in in (0, 2, 3, 5, 6):
                add_at(music, step_t, plucked_string(midi_to_hz(arp[(s_in + bar) % 4]), 0.36), 0.42)
            if s_in in (0, 4):
                add_at(music, step_t, kick_drum(88, 0.22), 0.22)
        else:
            # Act 2 (55.75..79.0): Driving stormy percussion & sub-bass swell
            if s_in in (0, 3, 6):
                add_at(music, step_t, kick_drum(105, 0.28), 0.72)
                add_at(music, step_t, plucked_string(midi_to_hz(bass_m - 12), 0.45), 0.55)
            if s_in in (2, 6):
                add_at(music, step_t, snare_hit(0.16), 0.42)
            add_at(music, step_t, plucked_string(midi_to_hz(arp[s_in % 4]), 0.25), 0.30)
        step_t += E8
        i += 1

    # Act 3 (79.0..84.3): Calm triumphant C major / Fmaj9 piano resolve
    add_at(music, 79.05, piano_chord([midi_to_hz(48), midi_to_hz(60), midi_to_hz(64), midi_to_hz(67), midi_to_hz(72)], 5.1), 0.52)

    mus_rms = np.sqrt(np.mean(music[: int(78 * SR)] ** 2)) + 1e-9
    target_mus_rms = vo_rms * (10.0 ** (-22.0 / 20.0))
    music *= target_mus_rms / mus_rms
    fade_n = int(0.35 * SR)
    music[:fade_n] *= np.linspace(0.2, 1.0, fade_n)
    music[-fade_n:] *= np.linspace(1.0, 0.15, fade_n)

    # ---------------- 2. Beat-Synced SFX ----------------
    sfx = np.zeros(N)
    # Beat 1: concrete saw whine -> abrupt cut + deadpan comedic thud
    add_at(sfx, 0.15, concrete_saw_whine(5.55), 0.34)
    add_at(sfx, 9.38, deadpan_thud(), 0.55)
    add_at(sfx, 13.85, deadpan_thud(), 0.48)

    # Beat 2: rainstorm wash + tire screech + safety line stamp
    add_at(sfx, 14.40, rain_wash(6.9), 0.45)
    add_at(sfx, 16.60, tire_screech(1.1), 0.36)
    add_at(sfx, 19.20, tire_screech(1.2), 0.36)
    add_at(sfx, 28.85, stamp_click(), 0.58)

    # Beat 3: glass polish squeaks -> broom clatter -> precision caliper click
    add_at(sfx, 33.40, glass_squeak(), 0.35)
    add_at(sfx, 35.10, glass_squeak(), 0.35)
    add_at(sfx, 44.15, broom_clatter(), 0.52)
    add_at(sfx, 51.80, caliper_click(), 0.58)

    # Beat 4: thunderclap + rain + jet reverse thrusters + hydroplane hiss + mud splash
    add_at(sfx, 55.82, thunderclap(2.6), 0.65)
    add_at(sfx, 56.20, rain_wash(14.5), 0.38)
    add_at(sfx, 59.10, jet_thrusters(6.2), 0.50)
    add_at(sfx, 66.20, hydroplane_hiss(2.9), 0.48)
    add_at(sfx, 69.90, mud_splash(), 0.68)

    # Beat 5: pressurized water-jet whoosh + raw tire grip + gentle coffee mug clink
    add_at(sfx, 71.80, water_jet_whoosh(4.6), 0.52)
    add_at(sfx, 77.20, tire_grip(), 0.58)
    add_at(sfx, 81.45, mug_clink(), 0.48)

    L = np.clip(vo * 0.94 + music * 1.04 + sfx * 0.44, -0.98, 0.98)
    R = np.clip(vo * 0.94 + np.roll(music, 240) * 0.96 + np.roll(sfx, 160) * 0.44, -0.98, 0.98)
    stereo = np.stack([L, R], axis=1)
    sf.write("audio/mix.wav", stereo, SR)
    print(f"VO RMS: {vo_rms:.4f}, Music RMS: {np.sqrt(np.mean(music[:int(78*SR)]**2)):.4f} (-22.0 dB)")
    print(f"Wrote audio/mix.wav ({len(stereo)/SR:.2f}s stereo)")


if __name__ == "__main__":
    main()

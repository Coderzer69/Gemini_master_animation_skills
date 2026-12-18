"""Synthesizes dark cinematic synth underscore + beat-synced SFX for the Mermaid Short,
and mixes them cleanly under audio/vo.wav -> audio/mix.wav.
Run with kit/.venv/Scripts/python.exe from mermaid-short/.
"""
import numpy as np
import soundfile as sf
from scipy.signal import butter, filtfilt

SR = 44100

def lowpass(x, fc, order=3):
    b, a = butter(order, min(0.99, fc / (SR / 2)), btype='low')
    return filtfilt(b, a, x)

def bandpass(x, f1, f2, order=3):
    b, a = butter(order, [max(0.001, f1 / (SR / 2)), min(0.99, f2 / (SR / 2))], btype='band')
    return filtfilt(b, a, x)

def add_at(buf, t_sec, clip, gain=1.0):
    i0 = int(t_sec * SR)
    i1 = min(len(buf), i0 + len(clip))
    if i0 < len(buf) and i1 > i0:
        buf[i0:i1] += clip[:i1 - i0] * gain

def sub_drop(dur=1.4, f0=95.0, f1=32.0):
    t = np.linspace(0, dur, int(SR * dur), endpoint=False)
    f = f0 * (f1 / f0) ** (t / dur)
    ph = 2 * np.pi * np.cumsum(f) / SR
    env = np.minimum(1, t / 0.02) * np.exp(-t * 2.4)
    return np.sin(ph) * env

def heartbeat(dur=0.45):
    t = np.linspace(0, dur, int(SR * dur), endpoint=False)
    b1 = np.sin(2 * np.pi * 54 * t) * np.exp(-((t - 0.06) / 0.035) ** 2)
    b2 = 0.75 * np.sin(2 * np.pi * 48 * t) * np.exp(-((t - 0.22) / 0.04) ** 2)
    return b1 + b2

def ice_crackle(dur=1.6):
    rng = np.random.default_rng(7)
    n = int(SR * dur)
    out = np.zeros(n)
    for _ in range(38):
        pos = rng.integers(0, max(1, n - 400))
        L = rng.integers(80, 320)
        burst = rng.standard_normal(L) * np.exp(-np.linspace(0, 8, L))
        out[pos:pos + L] += burst * rng.uniform(0.3, 1.0)
    return bandpass(out, 2200, 9500)

def can_crush(dur=0.9):
    rng = np.random.default_rng(13)
    t = np.linspace(0, dur, int(SR * dur), endpoint=False)
    noise = bandpass(rng.standard_normal(len(t)), 900, 5200)
    mod = (0.5 + 0.5 * np.sin(2 * np.pi * 24 * t)) * np.exp(-t * 2.2)
    clang = np.sin(2 * np.pi * 620 * t) * np.exp(-t * 14) + 0.6 * np.sin(2 * np.pi * 1180 * t) * np.exp(-t * 18)
    return noise * mod * 0.7 + clang * 0.5

def armor_lock(dur=0.55):
    t = np.linspace(0, dur, int(SR * dur), endpoint=False)
    thud = np.sin(2 * np.pi * (140 - 80 * t / dur) * t) * np.exp(-t * 12)
    hiss = bandpass(np.random.default_rng(21).standard_normal(len(t)), 1500, 6000) * np.exp(-t * 9) * 0.35
    clack = np.sin(2 * np.pi * 1650 * t) * np.exp(-((t - 0.14) / 0.015) ** 2) * 0.6
    return thud + hiss + clack

def bone_snap(dur=0.35):
    rng = np.random.default_rng(31)
    t = np.linspace(0, dur, int(SR * dur), endpoint=False)
    crack1 = bandpass(rng.standard_normal(len(t)), 1200, 7500) * np.exp(-t * 38)
    crack2 = bandpass(rng.standard_normal(len(t)), 800, 5000) * np.exp(-((t - 0.045) / 0.012) ** 2)
    thump = np.sin(2 * np.pi * 75 * t) * np.exp(-t * 18)
    return crack1 * 1.1 + crack2 * 0.9 + thump * 0.8

def cable_twang(dur=0.75):
    t = np.linspace(0, dur, int(SR * dur), endpoint=False)
    f = 180 + 140 * np.exp(-t * 9)
    ph = 2 * np.pi * np.cumsum(f) / SR
    return (np.sin(ph) + 0.45 * np.sin(2.01 * ph) + 0.25 * np.sin(3.03 * ph)) * np.exp(-t * 4.5)

def ear_ring(dur=2.2):
    t = np.linspace(0, dur, int(SR * dur), endpoint=False)
    env = np.minimum(1, t / 0.15) * np.minimum(1, (dur - t) / 0.3)
    return np.sin(2 * np.pi * 3400 * t) * env * 0.18

def sonar_ping(dur=0.85, freq=1420.0):
    t = np.linspace(0, dur, int(SR * dur), endpoint=False)
    env = np.minimum(1, t / 0.008) * np.exp(-t * 5.2)
    return (np.sin(2 * np.pi * freq * t) + 0.2 * np.sin(2 * np.pi * freq * 2 * t)) * env

def chew_burst(dur=2.4):
    rng = np.random.default_rng(42)
    t = np.linspace(0, dur, int(SR * dur), endpoint=False)
    pulse = np.maximum(0, np.sin(2 * np.pi * 6.5 * t)) ** 4
    crunch = bandpass(rng.standard_normal(len(t)), 700, 3200) * pulse
    return crunch * 0.5

def braam_horn(dur=3.2):
    t = np.linspace(0, dur, int(SR * dur), endpoint=False)
    env = np.minimum(1, t / 0.12) * np.exp(-t * 0.75)
    f0 = 55.0
    sig = (np.sin(2 * np.pi * f0 * t)
           + 0.7 * np.sin(2 * np.pi * f0 * 1.5 * t)
           + 0.55 * np.sin(2 * np.pi * f0 * 2.005 * t)
           + 0.35 * np.sin(2 * np.pi * f0 * 3.01 * t))
    sig = np.tanh(sig * 1.6) * env
    return lowpass(sig, 950)

def metallic_shing(dur=0.65):
    t = np.linspace(0, dur, int(SR * dur), endpoint=False)
    env = np.minimum(1, t / 0.02) * np.exp(-t * 5.5)
    s = (np.sin(2 * np.pi * 2600 * t) + 0.6 * np.sin(2 * np.pi * 4120 * t) + 0.4 * np.sin(2 * np.pi * 6300 * t))
    return s * env * 0.45

def main():
    vo, sr = sf.read("audio/vo.wav")
    if vo.ndim > 1:
        vo = vo.mean(axis=1)
    assert sr == SR, f"Expected {SR}Hz, got {sr}"
    total_len = int(60.0 * SR)
    if len(vo) < total_len:
        vo = np.pad(vo, (0, total_len - len(vo)))
    else:
        total_len = len(vo)

    t = np.linspace(0, total_len / SR, total_len, endpoint=False)

    # 1. Dark pulsing cinematic synth bed (-24 dB under VO)
    pulse_hz = 2.0  # 120 BPM eighth-note documentary pulse
    bass_env = 0.45 + 0.55 * (0.5 + 0.5 * np.sin(2 * np.pi * pulse_hz * t - np.pi / 2)) ** 2
    # Slow tension chord progression (D minor / F / C / A)
    note_hz = np.where(t < 12.6, 55.0, np.where(t < 25.0, 49.0, np.where(t < 37.0, 58.27, np.where(t < 51.0, 51.91, 43.65))))
    ph = 2 * np.pi * np.cumsum(note_hz) / SR
    pad = (np.sin(ph) + 0.45 * np.sin(2 * ph) + 0.25 * np.sin(3 * ph)) * bass_env
    pad = lowpass(pad, 320) * 0.085

    # Underwater ambient ocean wash
    rng = np.random.default_rng(101)
    ocean = lowpass(rng.standard_normal(total_len), 260) * 0.035

    # 2. Beat-synced SFX layer
    sfx = np.zeros(total_len)
    add_at(sfx, 0.02, sub_drop(1.5, 92, 30), 0.55)
    for ht in [5.4, 6.2, 7.0, 7.7, 8.4, 9.0, 9.6, 10.2]:
        add_at(sfx, ht, heartbeat(), 0.35)
    add_at(sfx, 5.5, ice_crackle(2.2), 0.32)
    add_at(sfx, 10.6, can_crush(1.2), 0.42)
    add_at(sfx, 13.0, armor_lock(0.6), 0.48)
    add_at(sfx, 14.5, armor_lock(0.5), 0.38)
    add_at(sfx, 23.02, bone_snap(0.4), 0.72)
    add_at(sfx, 23.05, sub_drop(0.9, 85, 34), 0.45)
    add_at(sfx, 26.8, cable_twang(0.8), 0.40)
    add_at(sfx, 29.0, cable_twang(0.75), 0.42)
    add_at(sfx, 30.3, sub_drop(0.7, 78, 36), 0.35)
    add_at(sfx, 34.0, ear_ring(2.5), 0.35)
    add_at(sfx, 37.5, armor_lock(0.35), 0.32)
    for st in [38.75, 39.6, 40.45]:
        add_at(sfx, st, sonar_ping(0.8, 1420), 0.38)
    add_at(sfx, 45.0, chew_burst(2.7), 0.35)
    add_at(sfx, 47.9, sub_drop(0.7, 120, 42), 0.30)
    add_at(sfx, 50.95, braam_horn(3.6), 0.55)
    add_at(sfx, 53.2, metallic_shing(0.7), 0.42)
    add_at(sfx, 54.4, metallic_shing(0.6), 0.35)
    add_at(sfx, 57.8, braam_horn(2.2), 0.42)

    # Mix with clean VO headroom + gentle soft clip
    mix = vo * 0.92 + pad + ocean + sfx * 0.48
    peak = np.max(np.abs(mix))
    if peak > 0.95:
        mix = mix / peak * 0.95
    # Slight stereo widening for music/SFX while keeping VO centered
    L = np.clip(vo * 0.92 + pad * 1.05 + ocean + sfx * 0.48, -0.98, 0.98)
    R = np.clip(vo * 0.92 + pad * 0.95 + np.roll(ocean, 400) + sfx * 0.48, -0.98, 0.98)
    stereo = np.stack([L, R], axis=1)
    sf.write("audio/mix.wav", stereo, SR)
    print(f"Wrote audio/mix.wav ({len(stereo)/SR:.2f}s stereo)")

if __name__ == "__main__":
    main()


"""Synthesizes dark atmospheric Nordic cello & tagelharpa drone (-22 dB under VO,
ducking -4 dB on impact SFX, swelling to -14 dB in Shots 07-08) + J-cut ambient
and impact SFX for 'The Real Vikings' (41.50s).
"""
import numpy as np
import soundfile as sf
from scipy.signal import butter, filtfilt

SR = 44100
DUR = 41.50
N = int(DUR * SR)
rng = np.random.default_rng(911)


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


# ---------------- Nordic Drone & Instruments ----------------
def bowed_drone(dur=DUR):
    t = np.linspace(0, dur, int(dur * SR), endpoint=False)
    # Slow Nordic cello (D2=73.42Hz, A2=110Hz) + tagelharpa bowed fifth/minor third (D3=146.83Hz, F3=174.61Hz)
    vib = 1.0 + 0.0035 * np.sin(2 * np.pi * 0.45 * t)
    ph1 = 2 * np.pi * np.cumsum(73.42 * vib) / SR
    ph2 = 2 * np.pi * np.cumsum(110.0 * vib) / SR
    ph3 = 2 * np.pi * np.cumsum(146.83 * (1 + 0.004 * np.sin(2 * np.pi * 0.62 * t))) / SR
    # Saw-like bowed harmonics filtered warm
    cello = (np.sin(ph1) + 0.55 * np.sin(2 * ph1) + 0.30 * np.sin(3 * ph1) + 0.15 * np.sin(4 * ph1))
    fifth = (np.sin(ph2) + 0.42 * np.sin(2 * ph2) + 0.18 * np.sin(3 * ph2)) * 0.65
    tagel = (np.sin(ph3) + 0.6 * np.sin(2 * ph3) + 0.35 * np.sin(3 * ph3)) * (0.45 + 0.25 * np.sin(2 * np.pi * 0.22 * t))
    rosin = bandpass(rng.standard_normal(len(t)), 600, 2600) * 0.08 * (0.6 + 0.4 * np.sin(2 * np.pi * 0.35 * t))
    sig = lowpass(cello + fifth + tagel * 0.55, 1150) + rosin
    # Subtle haunting minor third swell in Shots 07-08 (32.2..41.5)
    swell = np.clip((t - 32.2) / 3.0, 0, 1)
    ph4 = 2 * np.pi * np.cumsum(174.61 * vib) / SR
    sig += lowpass((np.sin(ph4) + 0.4 * np.sin(2 * ph4)) * swell * 0.42, 950)
    return sig


def nordic_horn(dur=4.2):
    t = np.linspace(0, dur, int(dur * SR), endpoint=False)
    f = 73.42 * (1.0 + 0.015 * np.exp(-t * 2.0))
    ph = 2 * np.pi * np.cumsum(f) / SR
    s = np.tanh((np.sin(ph) + 0.75 * np.sin(2 * ph) + 0.55 * np.sin(3 * ph) + 0.3 * np.sin(4 * ph)) * 1.4)
    env = np.minimum(1.0, t / 0.45) * np.minimum(1.0, (dur - t) / 0.8)
    return lowpass(s * env, 850)


def war_drum():
    t = np.linspace(0, 0.55, int(0.55 * SR), endpoint=False)
    f = 78 * np.exp(-t * 9.0) + 42
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 5.2) + lowpass(rng.standard_normal(len(t)), 280) * np.exp(-t * 14) * 0.45


# ---------------- Documentary SFX ----------------
def sub_drop(dur=1.2):
    t = np.linspace(0, dur, int(dur * SR), endpoint=False)
    f = 92 * (32 / 92) ** (t / dur)
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.minimum(1, t / 0.02) * np.exp(-t * 2.6)


def icy_wind(dur=5.0):
    n = int(dur * SR)
    t = np.linspace(0, dur, n, endpoint=False)
    w = bandpass(rng.standard_normal(n), 220, 1600) * (0.55 + 0.45 * np.sin(2 * np.pi * 0.35 * t))
    return w * np.minimum(1, t / 0.3) * np.minimum(1, (dur - t) / 0.3) * 0.32


def wave_spray(dur=1.1):
    t = np.linspace(0, dur, int(dur * SR), endpoint=False)
    return bandpass(rng.standard_normal(len(t)), 700, 5200) * np.sin(np.pi * t / dur) ** 1.2 * 0.48


def oar_splash():
    t = np.linspace(0, 0.45, int(0.45 * SR), endpoint=False)
    return bandpass(rng.standard_normal(len(t)), 400, 3400) * np.exp(-t * 7.5) * 0.45


def oak_creak(dur=0.65):
    t = np.linspace(0, dur, int(dur * SR), endpoint=False)
    f = 160 + 50 * np.sin(2 * np.pi * 9 * t)
    return bandpass(np.sin(2 * np.pi * np.cumsum(f) / SR) * (0.5 + 0.5 * np.sin(2 * np.pi * 24 * t)), 180, 950) * np.sin(np.pi * t / dur) * 0.35


def anvil_ring(dur=1.35):
    t = np.linspace(0, dur, int(dur * SR), endpoint=False)
    s = (
        np.sin(2 * np.pi * 1180 * t) * np.exp(-t * 4.0)
        + 0.65 * np.sin(2 * np.pi * 2460 * t) * np.exp(-t * 5.8)
        + 0.45 * np.sin(2 * np.pi * 3920 * t) * np.exp(-t * 7.5)
    )
    hit = highpass(rng.standard_normal(len(t)), 2500) * np.exp(-t * 65) * 0.7
    return (s * 0.65 + hit) * 0.85


def fire_crackle(dur=5.8):
    n = int(dur * SR)
    t = np.linspace(0, dur, n, endpoint=False)
    bed = lowpass(rng.standard_normal(n), 420) * 0.18
    out = bed.copy()
    for _ in range(int(dur * 14)):
        pos = rng.integers(0, max(1, n - 250))
        L = rng.integers(40, 180)
        out[pos : pos + L] += highpass(rng.standard_normal(L), 2400) * np.exp(-np.linspace(0, 7, L)) * rng.uniform(0.15, 0.45)
    return out * np.minimum(1, t / 0.25) * np.minimum(1, (dur - t) / 0.25)


def iron_keys_jingle():
    out = np.zeros(int(0.55 * SR))
    for i, f in enumerate([2950, 3680, 4420, 5120]):
        t = np.linspace(0, 0.25, int(0.25 * SR), endpoint=False)
        add_at(out, i * 0.065, np.sin(2 * np.pi * f * t) * np.exp(-t * 18) * 0.35, 1.0)
    return out


def silver_coin_clink(f0=3400):
    t = np.linspace(0, 0.38, int(0.38 * SR), endpoint=False)
    return (np.sin(2 * np.pi * f0 * t) + 0.5 * np.sin(2 * np.pi * f0 * 1.48 * t)) * np.exp(-t * 14.0) * 0.48


def main():
    vo, sr = sf.read("audio/vo.wav")
    if vo.ndim > 1:
        vo = vo.mean(axis=1)
    assert sr == SR
    if len(vo) < N:
        vo = np.pad(vo, (0, N - len(vo)))
    else:
        vo = vo[:N]

    active_mask = np.abs(vo) > 0.015
    vo_rms = np.sqrt(np.mean(vo[active_mask] ** 2)) if np.any(active_mask) else 0.15

    # ---------------- 1. Dark Nordic Cello & Tagelharpa Drone ----------------
    drone = bowed_drone(DUR)
    # Normalize base drone to -22 dB under active VO RMS
    base_rms = np.sqrt(np.mean(drone[: int(30 * SR)] ** 2)) + 1e-9
    target_22 = vo_rms * (10.0 ** (-22.0 / 20.0))
    drone *= target_22 / base_rms

    # Build dynamic gain envelope: 1.0 (-22dB) in Shots 01-06, swelling smoothly to 2.51x (-14dB) in Shots 07-08,
    # and ducking -4 dB (0.63x) briefly around major impact SFX!
    t_arr = np.linspace(0, DUR, N, endpoint=False)
    gain_env = np.ones(N)
    # Swell from -22dB to -14dB (+8 dB = 2.512x) across Shots 07-08 (32.28..40.5)
    swell_k = np.clip((t_arr - 32.28) / 3.2, 0.0, 1.0)
    gain_env *= 1.0 + 1.51 * swell_k
    # Fade back neatly at 40.9..41.5 for invisible loop into Shot 01
    gain_env *= np.where(t_arr > 40.8, np.clip((41.5 - t_arr) / 0.7, 0.25, 1.0), 1.0)

    # Impact ducking (-4 dB = 0.631x) on sub-drop & anvil strikes
    for imp_t in [0.05, 3.84, 11.2, 12.6, 14.0, 15.4]:
        duck = 1.0 - 0.37 * np.exp(-((t_arr - imp_t) / 0.25) ** 2)
        gain_env *= duck

    music = drone * gain_env
    # Add Nordic horn & pulsing war drums in Shot 08 (36.44..41.3)
    add_at(music, 36.44, nordic_horn(4.6), target_22 * 3.8)
    for dt in [36.5, 37.3, 38.1, 38.9, 39.7]:
        add_at(music, dt, war_drum(), target_22 * 4.5)

    # ---------------- 2. J-Cut Ambient & Impact SFX ----------------
    sfx = np.zeros(N)
    # Shot 01 (0.00..4.48): sub-drop + howling icy wind + salt spray
    add_at(sfx, 0.02, sub_drop(1.2), 0.75)
    add_at(sfx, 0.0, icy_wind(4.6), 0.55)
    add_at(sfx, 3.82, sub_drop(0.65), 0.55)
    add_at(sfx, 4.15, wave_spray(0.6), 0.60)

    # Shot 02 J-cut (4.42..10.76): creaking wet oak + rhythmic oars
    add_at(sfx, 4.42, oak_creak(0.8), 0.45)
    add_at(sfx, 4.42, icy_wind(6.3), 0.35)
    for ot in [4.9, 6.1, 7.3, 8.5, 9.7]:
        add_at(sfx, ot, oar_splash(), 0.48)
    add_at(sfx, 7.8, oak_creak(0.7), 0.38)

    # Shot 03 J-cut (10.70..16.52): metallic anvil rings + crackling embers
    add_at(sfx, 10.70, fire_crackle(5.8), 0.48)
    for at in [11.2, 12.6, 14.0, 15.4]:
        add_at(sfx, at, anvil_ring(1.2), 0.52)

    # Shot 04 J-cut (16.46..22.20): hearth fire + iron belt keys jingle
    add_at(sfx, 16.46, fire_crackle(5.8), 0.45)
    add_at(sfx, 18.45, iron_keys_jingle(), 0.55)
    add_at(sfx, 20.4, iron_keys_jingle(), 0.35)

    # Shot 05 J-cut (22.14..27.64): clinking silver coins + harbor wind
    add_at(sfx, 22.14, icy_wind(5.5), 0.25)
    for k, ct in enumerate([22.14, 22.9, 23.6, 24.3, 25.0]):
        add_at(sfx, ct, silver_coin_clink(3200 + k * 210), 0.52)

    # Shot 06 J-cut (27.58..32.28): ocean swells + creaking mast + cold wind
    add_at(sfx, 27.58, icy_wind(4.8), 0.50)
    add_at(sfx, 28.4, wave_spray(1.4), 0.42)
    add_at(sfx, 30.2, oak_creak(0.8), 0.40)

    # Shot 07 J-cut (32.22..36.44): solemn wind + ceremonial burial fire
    add_at(sfx, 32.22, icy_wind(4.3), 0.40)
    add_at(sfx, 32.3, fire_crackle(4.2), 0.42)

    # Shot 08 J-cut (36.38..41.50): sweeping fjord wind fading seamlessly into 0:00
    add_at(sfx, 36.38, icy_wind(5.1), 0.48)

    L = vo * 0.90 + music * 1.04 + sfx * 0.40
    R = vo * 0.90 + np.roll(music, 220) * 0.96 + np.roll(sfx, 160) * 0.40
    peak = max(np.max(np.abs(L)), np.max(np.abs(R)))
    if peak > 0.88:
        scale = 0.88 / peak
        L *= scale
        R *= scale
    stereo = np.stack([L, R], axis=1)
    sf.write("audio/mix.wav", stereo, SR)
    peak_db = 20 * np.log10(max(np.max(np.abs(L)), np.max(np.abs(R))) + 1e-12)
    print(f"VO RMS: {vo_rms:.4f}, Base Drone: -22.0 dB -> Shots 07-08: -14.0 dB | Peak: {peak_db:.2f} dBFS")
    print(f"Wrote audio/mix.wav ({len(stereo)/SR:.2f}s stereo)")


if __name__ == "__main__":
    main()

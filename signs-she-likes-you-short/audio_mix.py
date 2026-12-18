"""Synthesizes a smooth, curious plucked-synth & warm bass groove (-22 dB under VO)
plus beat-synced SFX (record scratch, stamp, footsteps, magnetic whoosh, page-flip chime,
sparkle, heartbeat, shutter click, typing ticks, send pops, ascending check chimes, resolving chord)
for '5 Psychological Signs She Secretly Likes You'.
"""
import numpy as np
import soundfile as sf
from scipy.signal import butter, filtfilt

SR = 44100
DUR = 60.00
N = int(DUR * SR)
rng = np.random.default_rng(2026)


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
def warm_pluck(freq, dur=0.45):
    n = int(dur * SR)
    t = np.linspace(0, dur, n, endpoint=False)
    # Warm sine + soft 2nd/3rd harmonics with fast filter-like harmonic decay
    body = (
        np.sin(2 * np.pi * freq * t) * np.exp(-t * 6.5)
        + 0.42 * np.sin(2 * np.pi * freq * 2.0 * t) * np.exp(-t * 14.0)
        + 0.16 * np.sin(2 * np.pi * freq * 3.0 * t) * np.exp(-t * 22.0)
    )
    atk = np.minimum(1.0, t / 0.006)
    return body * atk


def warm_bass(freq, dur=0.50):
    n = int(dur * SR)
    t = np.linspace(0, dur, n, endpoint=False)
    sig = np.sin(2 * np.pi * freq * t) + 0.35 * np.sin(2 * np.pi * freq * 2.0 * t) * np.exp(-t * 8.0)
    env = np.minimum(1.0, t / 0.015) * np.exp(-t * 3.8)
    return lowpass(sig * env, 420)


def soft_pad_chord(freqs, dur=2.2):
    n = int(dur * SR)
    t = np.linspace(0, dur, n, endpoint=False)
    out = np.zeros(n)
    for f in freqs:
        out += np.sin(2 * np.pi * f * t) + 0.25 * np.sin(2 * np.pi * f * 2.002 * t)
    out /= max(1, len(freqs))
    env = np.minimum(1.0, t / 0.25) * np.minimum(1.0, (dur - t) / 0.35)
    return lowpass(out * env, 1400)


# ---------------- SFX ----------------
def record_scratch_stamp(dur=0.42):
    t = np.linspace(0, dur, int(dur * SR), endpoint=False)
    # Vinyl zip downward + thud stamp
    f_zip = 1800 * np.exp(-t * 11.0) + 180
    ph = 2 * np.pi * np.cumsum(f_zip) / SR
    scratch = bandpass(np.sin(ph) + 0.6 * rng.standard_normal(len(t)), 500, 4200) * np.exp(-t * 9.0)
    stamp_thud = np.sin(2 * np.pi * (110 * np.exp(-t * 12) + 42) * t) * np.exp(-t * 10.0)
    return scratch * 0.65 + stamp_thud * 0.85


def synth_swell(dur=1.4):
    t = np.linspace(0, dur, int(dur * SR), endpoint=False)
    s = np.sin(2 * np.pi * 293.66 * t) + 0.6 * np.sin(2 * np.pi * 440.0 * t) + 0.4 * np.sin(2 * np.pi * 554.37 * t)
    env = (t / dur) ** 1.8 * np.minimum(1.0, (dur - t) / 0.25)
    return lowpass(s * env, 1800) * 0.45


def soft_footstep():
    n = int(0.09 * SR)
    t = np.linspace(0, 0.09, n, endpoint=False)
    thump = np.sin(2 * np.pi * 95 * t) * np.exp(-t * 36)
    tap = bandpass(rng.standard_normal(n), 450, 1800) * np.exp(-t * 48)
    return thump * 0.55 + tap * 0.35


def magnetic_whoosh(dur=0.85):
    t = np.linspace(0, dur, int(dur * SR), endpoint=False)
    noise = bandpass(rng.standard_normal(len(t)), 350, 2200)
    tone = np.sin(2 * np.pi * np.cumsum(180 + 280 * np.sin(np.pi * t / dur)) / SR)
    env = np.sin(np.pi * t / dur) ** 1.6
    return (noise * 0.55 + tone * 0.25) * env


def soft_pop(f=560):
    n = int(0.11 * SR)
    t = np.linspace(0, 0.11, n, endpoint=False)
    fr = f * (1.0 + 1.8 * t * 9.0)
    return np.sin(2 * np.pi * np.cumsum(fr) / SR) * np.exp(-t * 38.0) * 0.65


def page_flip():
    n = int(0.22 * SR)
    t = np.linspace(0, 0.22, n, endpoint=False)
    swish = bandpass(rng.standard_normal(n), 1400, 5800) * np.sin(np.pi * t / 0.22) ** 1.3
    return swish * 0.45


def chime(freq=1318.5, dur=0.75):
    t = np.linspace(0, dur, int(dur * SR), endpoint=False)
    s = np.sin(2 * np.pi * freq * t) + 0.35 * np.sin(2 * np.pi * freq * 2.0 * t) * np.exp(-t * 9.0)
    return s * np.minimum(1.0, t / 0.004) * np.exp(-t * 5.2) * 0.55


def sparkle():
    out = np.zeros(int(0.65 * SR))
    for i, f in enumerate([1760, 2217.46, 2637.02, 3520]):
        add_at(out, i * 0.055, chime(f, 0.45) * 0.45, 1.0)
    return out


def heartbeat():
    t = np.linspace(0, 0.55, int(0.55 * SR), endpoint=False)
    b1 = np.sin(2 * np.pi * 56 * t) * np.exp(-((t - 0.06) / 0.032) ** 2)
    b2 = 0.72 * np.sin(2 * np.pi * 48 * t) * np.exp(-((t - 0.21) / 0.038) ** 2)
    return b1 + b2


def shutter_focus():
    n = int(0.14 * SR)
    t = np.linspace(0, 0.14, n, endpoint=False)
    c1 = highpass(rng.standard_normal(n), 2800) * np.exp(-t * 95) * 0.7
    c2 = highpass(rng.standard_normal(n), 3200) * np.exp(-np.maximum(0, t - 0.045) * 110) * (t >= 0.045) * 0.55
    beep = np.sin(2 * np.pi * 1950 * t) * np.exp(-np.maximum(0, t - 0.06) * 65) * (t >= 0.06) * 0.25
    return c1 + c2 + beep


def typing_tick():
    n = int(0.035 * SR)
    t = np.linspace(0, 0.035, n, endpoint=False)
    return (np.sin(2 * np.pi * 1850 * t) * 0.35 + bandpass(rng.standard_normal(n), 2000, 6000) * 0.45) * np.exp(-t * 140)


def eye_blink():
    n = int(0.07 * SR)
    t = np.linspace(0, 0.07, n, endpoint=False)
    return np.sin(2 * np.pi * (950 - 320 * t / 0.07) * t) * np.exp(-t * 55) * 0.25


def main():
    vo, sr = sf.read("audio/vo.wav")
    if vo.ndim > 1:
        vo = vo.mean(axis=1)
    assert sr == SR, f"Expected {SR}Hz, got {sr}"
    if len(vo) < N:
        vo = np.pad(vo, (0, N - len(vo)))
    else:
        vo = vo[:N]

    # Measure active VO RMS so we lock music groove cleanly at -22 dB under VO
    active_mask = np.abs(vo) > 0.015
    vo_rms = np.sqrt(np.mean(vo[active_mask] ** 2)) if np.any(active_mask) else 0.15

    # ---------------- 1. Curious Plucked-Synth & Warm Bass Groove (108 BPM, D Major / B Minor) ----------------
    music = np.zeros(N)
    BPM = 108.0
    E8 = 60.0 / BPM / 2.0  # eighth note (~0.2778 s)
    # 4-bar loop: Bm9 -> Gmaj7 -> Dmaj7 -> A6
    prog = [
        (47, [62, 66, 69, 73]),  # Bm9
        (43, [62, 66, 67, 71]),  # Gmaj7
        (50, [61, 66, 69, 74]),  # Dmaj7
        (45, [61, 64, 66, 69]),  # A6
    ]
    step_t = 0.0
    i = 0
    while step_t < DUR - 0.5:
        bar = (i // 8) % 4
        s_in_bar = i % 8
        bass_m, arp = prog[bar]
        # Warm syncopated bass groove on beats 1, 2+, 4
        if s_in_bar in (0, 3, 6):
            dur_b = E8 * (2.6 if s_in_bar == 0 else 1.8)
            add_at(music, step_t, warm_bass(midi_to_hz(bass_m), min(dur_b, DUR - step_t)), 0.72)
        # Curious plucked-synth arpeggio pattern
        if s_in_bar in (0, 1, 2, 4, 5, 7):
            note_m = arp[(s_in_bar + bar) % len(arp)]
            add_at(music, step_t, warm_pluck(midi_to_hz(note_m), min(0.42, DUR - step_t)), 0.44)
        # Gentle soft pad every bar
        if s_in_bar == 0 and step_t < DUR - 2.2:
            add_at(music, step_t, soft_pad_chord([midi_to_hz(m) for m in arp[:3]], min(E8 * 8, DUR - step_t)), 0.22)
        # Very soft rim/shaker groove
        if s_in_bar in (2, 6):
            add_at(music, step_t, bandpass(rng.standard_normal(int(0.04 * SR)), 3500, 8000) * np.exp(-np.linspace(0, 1, int(0.04 * SR)) * 12), 0.07)
        step_t += E8
        i += 1

    # Scale music bed to exactly -22 dB under active VO RMS (10**(-22/20) = 0.07943)
    mus_rms = np.sqrt(np.mean(music ** 2)) + 1e-9
    target_mus_rms = vo_rms * (10.0 ** (-22.0 / 20.0))
    music *= target_mus_rms / mus_rms
    # Smooth fade-in/out for clean loop boundary
    fade_n = int(0.35 * SR)
    music[:fade_n] *= np.linspace(0.2, 1.0, fade_n)
    music[-fade_n:] *= np.linspace(1.0, 0.15, fade_n)

    # ---------------- 2. Beat-Synced SFX ----------------
    sfx = np.zeros(N)
    # Beat 1: record-scratch stamp on red X (3.55s) + curious synth swell (5.15s) + eye blink (6.2s)
    add_at(sfx, 3.55, record_scratch_stamp(), 0.55)
    add_at(sfx, 5.15, synth_swell(1.3), 0.35)
    add_at(sfx, 6.20, eye_blink(), 0.35)

    # Beat 2: footsteps fading out + magnetic pull whoosh + soft pop
    for k, ft in enumerate([11.5, 11.95, 12.4, 12.85, 13.3, 13.75]):
        add_at(sfx, ft, soft_footstep(), 0.42 * (1.0 - k * 0.14))
    add_at(sfx, 13.55, magnetic_whoosh(0.9), 0.38)
    add_at(sfx, 14.60, soft_pop(540), 0.48)

    # Beat 3: page-flip chime + warm sparkle highlight + eye blink
    add_at(sfx, 20.30, page_flip(), 0.45)
    add_at(sfx, 20.42, chime(1174.66, 0.8), 0.36)
    add_at(sfx, 20.75, sparkle(), 0.32)
    add_at(sfx, 24.80, sparkle(), 0.36)

    # Beat 4: heartbeat thump + camera shutter focus click + cyan lock ping
    add_at(sfx, 32.25, heartbeat(), 0.62)
    add_at(sfx, 32.62, shutter_focus(), 0.55)
    add_at(sfx, 33.40, chime(1480.0, 0.6), 0.28)

    # Beat 5: soft chat-end fade + typing bubble ticks + crisp send pops
    add_at(sfx, 39.20, synth_swell(0.9), 0.18)
    for tt in [42.15, 42.45, 42.75, 43.05, 43.35, 43.65, 43.95]:
        add_at(sfx, tt, typing_tick(), 0.42)
    add_at(sfx, 44.35, soft_pop(680), 0.55)
    add_at(sfx, 45.25, soft_pop(780), 0.58)

    # Beat 6: double blink + 3 ascending chimes + resolving warm chord
    add_at(sfx, 49.20, eye_blink(), 0.35)
    add_at(sfx, 49.55, eye_blink(), 0.32)
    add_at(sfx, 55.60, chime(1046.50, 0.7), 0.38)
    add_at(sfx, 56.00, chime(1318.51, 0.7), 0.40)
    add_at(sfx, 56.40, chime(1567.98, 0.85), 0.44)
    add_at(sfx, 57.90, soft_pad_chord([midi_to_hz(50), midi_to_hz(57), midi_to_hz(61), midi_to_hz(66)], 2.0), 0.22)

    # Gentle stereo imaging on music & SFX, crisp centered VO
    sfx_L = sfx * 0.45
    sfx_R = np.roll(sfx, 180) * 0.45
    mus_L = music * 1.04
    mus_R = np.roll(music, 260) * 0.96

    L = np.clip(vo * 0.94 + mus_L + sfx_L, -0.98, 0.98)
    R = np.clip(vo * 0.94 + mus_R + sfx_R, -0.98, 0.98)
    stereo = np.stack([L, R], axis=1)
    sf.write("audio/mix.wav", stereo, SR)
    print(f"VO RMS: {vo_rms:.4f}, Music RMS: {np.sqrt(np.mean(music**2)):.4f} ({20*np.log10(np.sqrt(np.mean(music**2))/vo_rms):.1f} dB)")
    print(f"Wrote audio/mix.wav ({len(stereo)/SR:.2f}s stereo)")


if __name__ == "__main__":
    main()

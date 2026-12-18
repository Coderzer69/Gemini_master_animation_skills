"""
Synthesizes the complete 50.0-second beat-synced synth-phonk score, weather beds,
and frame-locked foley from audio/events.json -> audio/mix.wav (44.1 kHz stereo).
"""
import json
import os
import numpy as np
import soundfile as sf
from scipy.signal import butter, sosfilt

SR = 44100
DUR = 50.0
N = int(SR * DUR)

def lowpass(x, cutoff, order=3):
    cutoff = max(30.0, min(SR * 0.45, cutoff))
    sos = butter(order, cutoff, btype='low', fs=SR, output='sos')
    return sosfilt(sos, x)

def bandpass(x, lo, hi, order=2):
    lo = max(30.0, lo)
    hi = min(SR * 0.45, hi)
    sos = butter(order, [lo, hi], btype='band', fs=SR, output='sos')
    return sosfilt(sos, x)

def highpass(x, cutoff, order=2):
    sos = butter(order, cutoff, btype='high', fs=SR, output='sos')
    return sosfilt(sos, x)

def add_mono(buf_l, buf_r, t0, sig, gain=1.0, pan=0.0):
    i0 = int(t0 * SR)
    if i0 >= N or i0 + len(sig) <= 0:
        return
    s0 = max(0, -i0)
    d0 = max(0, i0)
    length = min(len(sig) - s0, N - d0)
    if length <= 0:
        return
    lg = gain * np.sqrt(0.5 * (1.0 - pan))
    rg = gain * np.sqrt(0.5 * (1.0 + pan))
    chunk = sig[s0:s0 + length]
    buf_l[d0:d0 + length] += chunk * lg
    buf_r[d0:d0 + length] += chunk * rg

rng = np.random.default_rng(2026)

# ---------------------------------------------------------------------------
# 1. DARK 130 BPM SYNTH-PHONK / INDUSTRIAL BASS TRACK
# ---------------------------------------------------------------------------
music_raw_l = np.zeros(N, dtype=np.float64)
music_raw_r = np.zeros(N, dtype=np.float64)

BPM = 130.0
BEAT = 60.0 / BPM          # 0.461538s
EIGHTH = BEAT * 0.5        # 0.230769s
SIXTEENTH = BEAT * 0.25    # 0.115385s

# Dark F# Phrygian/Minor bass roots (F#1=46.25, G1=49.00, A1=55.00, E1=41.20)
bass_pattern = [46.25, 46.25, 49.00, 46.25, 55.00, 46.25, 41.20, 49.00]
cowbell_notes = [587.3, 0, 740.0, 587.3, 880.0, 0, 659.3, 740.0]

t_grid = np.arange(0, DUR, SIXTEENTH)
for step_idx, t in enumerate(t_grid):
    # Skip exact climax dead-silence wind-up (39.50 - 39.80s)
    if 39.46 <= t < 39.80:
        continue

    in_day1 = t < 13.50
    in_card = (13.50 <= t < 14.70) or (23.50 <= t < 24.70) or (34.50 <= t < 35.80)
    heavy_mode = t >= 14.70
    substep = step_idx % 16

    # Pulsing sub/industrial bass on every 8th note (substep % 2 == 0)
    if substep % 2 == 0:
        dur_b = EIGHTH * 0.92
        nb = int(SR * dur_b)
        tb = np.linspace(0, dur_b, nb, endpoint=False)
        freq = bass_pattern[(step_idx // 2) % len(bass_pattern)]
        saw = (2.0 * ((tb * freq) % 1.0) - 1.0) * 0.55 + np.sin(2 * np.pi * freq * tb) * 0.85
        env = np.exp(-tb * (7.5 if heavy_mode else 10.0)) * np.minimum(1.0, tb * 180.0)
        drive = 2.6 if t >= 24.7 else (1.9 if heavy_mode else 1.3)
        bass = np.tanh(saw * env * drive) * (0.36 if heavy_mode else 0.25)
        add_mono(music_raw_l, music_raw_r, t, bass, gain=1.0, pan=0.0)

    # Distorted Phonk Kick on quarter beats + Day30/100/365 syncopated kicks
    if substep % 4 == 0 or (heavy_mode and substep in (6, 14)):
        dur_k = 0.26
        nk = int(SR * dur_k)
        tk = np.linspace(0, dur_k, nk, endpoint=False)
        f0 = 155.0 if heavy_mode else 125.0
        kf = 42.0 + (f0 - 42.0) * np.exp(-tk * 38.0)
        phase = 2 * np.pi * np.cumsum(kf) / SR
        kick = np.sin(phase) * np.exp(-tk * 11.5)
        click = rng.normal(0, 0.25, nk) * np.exp(-tk * 140.0)
        if heavy_mode and not in_card:
            kick = np.tanh((kick + click) * (3.2 if t >= 24.7 else 2.4)) * 0.52
        else:
            kick = np.tanh((kick + click) * 1.4) * (0.28 if in_day1 else 0.16)
        add_mono(music_raw_l, music_raw_r, t, kick, gain=1.0, pan=0.0)

    # Snare / Industrial Clap on beats 2 & 4 (substep 4, 12)
    if substep in (4, 12) and not in_card:
        dur_s = 0.18
        ns = int(SR * dur_s)
        ts = np.linspace(0, dur_s, ns, endpoint=False)
        sn = bandpass(rng.normal(0, 1.0, ns), 1100, 4800) * np.exp(-ts * 22.0)
        sn_body = np.sin(2 * np.pi * 185.0 * ts * np.exp(-ts * 8.0)) * np.exp(-ts * 24.0) * 0.5
        snare = np.tanh((sn * 0.8 + sn_body) * (2.1 if heavy_mode else 1.4)) * 0.28
        add_mono(music_raw_l, music_raw_r, t, snare, gain=1.0, pan=0.06)

    # Crisp Hi-Hats on every 16th/8th
    if not in_card and (substep % 2 == 1 or (substep % 4 == 2)):
        dur_h = 0.045
        nh = int(SR * dur_h)
        th = np.linspace(0, dur_h, nh, endpoint=False)
        hh = highpass(rng.normal(0, 1.0, nh), 6800) * np.exp(-th * 78.0) * (0.14 if substep % 2 == 1 else 0.08)
        add_mono(music_raw_l, music_raw_r, t, hh, gain=1.0, pan=-0.18 if substep % 2 else 0.18)

    # Iconic Phonk metallic synth/cowbell hook (Day 30+ tension)
    if heavy_mode and not in_card and substep % 2 == 0:
        cf = cowbell_notes[(step_idx // 2) % len(cowbell_notes)]
        if cf > 0:
            dur_c = 0.19
            nc = int(SR * dur_c)
            tc = np.linspace(0, dur_c, nc, endpoint=False)
            cb = (np.sin(2 * np.pi * cf * tc) * 0.6 + np.sin(2 * np.pi * (cf * 1.48) * tc) * 0.4)
            cb = np.tanh(cb * 2.2) * np.exp(-tc * 16.0) * np.minimum(1.0, tc * 350.0) * 0.13
            add_mono(music_raw_l, music_raw_r, t, cb, gain=1.0, pan=0.22 if (step_idx % 4 == 0) else -0.22)

# Filter envelope across Day 1 (filtered pulsing), Transition Cards (underwater LP cut), and Climax 39.50-39.80 dead silence!
m_lp_day1 = lowpass(music_raw_l, 820.0), lowpass(music_raw_r, 820.0)
m_lp_card = lowpass(music_raw_l, 290.0), lowpass(music_raw_r, 290.0)

music_l = music_raw_l.copy()
music_r = music_raw_r.copy()

# Day 1 progressive filter open 0..13.5s
i_d1 = int(13.50 * SR)
blend_d1 = np.linspace(0.75, 0.30, i_d1)
music_l[:i_d1] = music_raw_l[:i_d1] * (1 - blend_d1) + m_lp_day1[0][:i_d1] * blend_d1
music_r[:i_d1] = music_raw_r[:i_d1] * (1 - blend_d1) + m_lp_day1[1][:i_d1] * blend_d1

# Underwater LP cut on transition cards
for (c0, c1) in [(13.50, 14.70), (23.50, 24.70), (34.50, 35.80)]:
    ia, ib = int(c0 * SR), int(c1 * SR)
    music_l[ia:ib] = m_lp_card[0][ia:ib] * 0.65
    music_r[ia:ib] = m_lp_card[1][ia:ib] * 0.65

# Rising metallic whoosh on transition cards + massive 39.80s Climax Drop!
for c0, c1 in [(13.50, 14.70), (23.50, 24.70), (34.50, 35.80)]:
    dur_w = c1 - c0
    nw = int(SR * dur_w)
    tw = np.linspace(0, dur_w, nw, endpoint=False)
    wh = bandpass(rng.normal(0, 1.0, nw), 450, 2600) * (tw / dur_w) ** 1.8
    sw = np.sin(2 * np.pi * (120 + 520 * (tw / dur_w) ** 2) * tw) * 0.22 * (tw / dur_w)
    whoosh = (wh * 0.55 + sw) * np.exp(-np.maximum(0, tw - dur_w + 0.06) * 40.0)
    add_mono(music_l, music_r, c0, whoosh, gain=0.85, pan=0.0)

# Strictly mute music during 39.50 - 39.80s wind-up silence (with 15ms micro fade)
sil0, sil1 = int(39.50 * SR), int(39.80 * SR)
fade_len = int(0.015 * SR)
music_l[sil0:sil1] = 0.0
music_r[sil0:sil1] = 0.0
music_l[sil0 - fade_len:sil0] *= np.linspace(1.0, 0.0, fade_len)
music_r[sil0 - fade_len:sil0] *= np.linspace(1.0, 0.0, fade_len)

# Massive distorted sub-bass drop on 39.80s beat drop!
dur_drop = 1.6
nd = int(SR * dur_drop)
td = np.linspace(0, dur_drop, nd, endpoint=False)
df_freq = 110.0 * np.exp(-td * 4.5) + 36.0
d_phase = 2 * np.pi * np.cumsum(df_freq) / SR
sub_drop = np.tanh(np.sin(d_phase) * 2.8) * np.exp(-td * 1.9) * 0.78
add_mono(music_l, music_r, 39.80, sub_drop, gain=1.0, pan=0.0)

# ---------------------------------------------------------------------------
# 2. WEATHER BEDS (Crickets -> Wind -> Rain -> Blizzard)
# ---------------------------------------------------------------------------
wx_l = np.zeros(N, dtype=np.float64)
wx_r = np.zeros(N, dtype=np.float64)

# Day 1 (0..13.5s): subtle night crickets
for ct in np.arange(0.3, 13.3, 1.35):
    nc = int(SR * 0.28)
    tc = np.linspace(0, 0.28, nc, endpoint=False)
    pulses = np.maximum(0, np.sin(2 * np.pi * 24.0 * tc)) ** 2
    crick = np.sin(2 * np.pi * 4350.0 * tc) * pulses * np.exp(-tc * 3.0) * 0.032
    add_mono(wx_l, wx_r, ct, crick, gain=1.0, pan=0.35 if int(ct * 10) % 2 else -0.35)

# Day 30 (14.7..23.5s): Whistling wind
n30 = int((23.5 - 14.7) * SR)
t30 = np.linspace(0, 8.8, n30, endpoint=False)
wind30 = bandpass(rng.normal(0, 1.0, n30), 320, 950) * (0.06 + 0.04 * np.sin(2 * np.pi * 0.35 * t30))
add_mono(wx_l, wx_r, 14.7, wind30, gain=1.0, pan=-0.12)
add_mono(wx_l, wx_r, 14.7, wind30 * 0.85, gain=1.0, pan=0.18)

# Day 100 (24.7..34.5s): Heavy downpour
n100 = int((34.5 - 24.7) * SR)
rain_l = bandpass(rng.normal(0, 1.0, n100), 900, 6800) * 0.085
rain_r = bandpass(rng.normal(0, 1.0, n100), 900, 6800) * 0.085
add_mono(wx_l, wx_r, 24.7, rain_l, gain=1.0, pan=-0.5)
add_mono(wx_l, wx_r, 24.7, rain_r, gain=1.0, pan=0.5)

# Day 365 (35.8..50.0s): Howling blizzard gale (eerie low wind during 39.5..39.8s)
n365 = int((50.0 - 35.8) * SR)
t365 = np.linspace(0, 14.2, n365, endpoint=False)
gale = bandpass(rng.normal(0, 1.0, n365), 180, 1100) * (0.11 + 0.06 * np.sin(2 * np.pi * 0.45 * t365))
howl = np.sin(2 * np.pi * (310 + 75 * np.sin(2 * np.pi * 0.28 * t365)) * t365) * 0.025
blizz = gale + howl
# Gentle dip during 39.5..39.8s silence wind-up so silence hits hard
bi0, bi1 = int((39.50 - 35.8) * SR), int((39.80 - 35.8) * SR)
blizz[bi0:bi1] *= 0.25
add_mono(wx_l, wx_r, 35.8, blizz, gain=1.0, pan=-0.15)
add_mono(wx_l, wx_r, 35.8, np.roll(blizz, 900), gain=1.0, pan=0.15)

# ---------------------------------------------------------------------------
# 3. FRAME-LOCKED FOLEY FROM audio/events.json
# ---------------------------------------------------------------------------
foley_l = np.zeros(N, dtype=np.float64)
foley_r = np.zeros(N, dtype=np.float64)

with open('audio/events.json', 'r', encoding='utf-8') as f:
    events = json.load(f)

def synth_mot_thud():
    n = int(SR * 0.12)
    t = np.linspace(0, 0.12, n, endpoint=False)
    body = np.sin(2 * np.pi * (88 * np.exp(-t * 16) + 38) * t) * np.exp(-t * 28)
    tex = lowpass(rng.normal(0, 0.35, n), 480) * np.exp(-t * 42)
    return (body * 0.45 + tex) * 0.55

def synth_dis_pop(day):
    n = int(SR * 0.11)
    t = np.linspace(0, 0.11, n, endpoint=False)
    snap = bandpass(rng.normal(0, 1.0, n), 850, 3200) * np.exp(-t * 58)
    punch = np.sin(2 * np.pi * (145 * np.exp(-t * 24) + 52) * t) * np.exp(-t * 32)
    out = np.tanh((snap * 0.7 + punch * 0.85) * 1.8) * (0.48 if day >= 100 else 0.40)
    return out

def synth_obs_crack(day):
    n = int(SR * 0.24)
    t = np.linspace(0, 0.24, n, endpoint=False)
    # Sub-heavy cannon crack
    cannon = np.sin(2 * np.pi * (170 * np.exp(-t * 28) + 40) * t) * np.exp(-t * 19)
    crack = bandpass(rng.normal(0, 1.0, n), 1200, 5600) * np.exp(-t * 65)
    # Steel chain rattle
    rattle = bandpass(rng.normal(0, 1.0, n), 3400, 8200) * (0.4 + 0.6 * np.maximum(0, np.sin(2 * np.pi * 38 * t))) * np.exp(-t * 16)
    sizzle = 0.0
    if day >= 100:
        # Wet skin steam hiss
        sizzle = bandpass(rng.normal(0, 1.0, n), 4200, 9200) * np.exp(-t * 9.5) * 0.22
    out = np.tanh((cannon * 0.95 + crack * 0.75 + rattle * 0.32 + sizzle) * 2.3) * 0.58
    return out

def synth_glove_drop():
    n = int(SR * 0.16)
    t = np.linspace(0, 0.16, n, endpoint=False)
    return lowpass(rng.normal(0, 0.5, n), 380) * np.exp(-t * 24) + np.sin(2 * np.pi * 72 * t) * np.exp(-t * 32) * 0.28

def synth_phone_ding():
    n = int(SR * 0.35)
    t = np.linspace(0, 0.35, n, endpoint=False)
    return (np.sin(2 * np.pi * 1567.98 * t) * 0.6 + np.sin(2 * np.pi * 2093.0 * t) * 0.4) * np.exp(-t * 11) * 0.38

def synth_phone_click():
    n = int(SR * 0.025)
    t = np.linspace(0, 0.025, n, endpoint=False)
    return bandpass(rng.normal(0, 0.8, n), 1800, 5000) * np.exp(-t * 180) * 0.22

def synth_dis_breath():
    n = int(SR * 0.42)
    t = np.linspace(0, 0.42, n, endpoint=False)
    env = np.sin(np.pi * t / 0.42)
    return bandpass(rng.normal(0, 0.5, n), 650, 1900) * env * 0.22

def synth_knuckle_crack():
    n = int(SR * 0.08)
    t = np.linspace(0, 0.08, n, endpoint=False)
    p1 = bandpass(rng.normal(0, 1.0, n), 2400, 6200) * np.exp(-t * 140)
    p2 = np.roll(p1, int(0.028 * SR)) * 0.8
    return (p1 + p2) * 0.45

def synth_glove_burst():
    n = int(SR * 0.45)
    t = np.linspace(0, 0.45, n, endpoint=False)
    rip = bandpass(rng.normal(0, 1.0, n), 1600, 6400) * np.exp(-t * 12)
    boom = np.sin(2 * np.pi * (140 * np.exp(-t * 14) + 36) * t) * np.exp(-t * 8.5)
    return np.tanh((rip * 0.9 + boom * 1.1) * 2.2) * 0.72

def synth_thunder():
    n = int(SR * 1.8)
    t = np.linspace(0, 1.8, n, endpoint=False)
    crack = bandpass(rng.normal(0, 1.0, n), 220, 2400) * np.exp(-t * 18) * 0.7
    rumble = lowpass(rng.normal(0, 1.0, n), 180) * np.exp(-t * 2.2) * 1.1
    return np.tanh((crack + rumble) * 1.9) * 0.62

def synth_chain_snap():
    n = int(SR * 0.75)
    t = np.linspace(0, 0.75, n, endpoint=False)
    snap_ping = (np.sin(2 * np.pi * 1920 * t) + np.sin(2 * np.pi * 3140 * t) * 0.7) * np.exp(-t * 18)
    whip = bandpass(rng.normal(0, 1.0, n), 1400, 8200) * np.exp(-t * 24)
    slam = np.sin(2 * np.pi * (185 * np.exp(-t * 18) + 38) * t) * np.exp(-t * 6.5)
    return np.tanh((snap_ping * 0.8 + whip * 1.1 + slam * 1.2) * 2.5) * 0.82

def synth_pillar_clang(idx):
    n = int(SR * 0.42)
    t = np.linspace(0, 0.42, n, endpoint=False)
    detune = 1.0 + (idx % 3 - 1) * 0.025
    # Inharmonic solid steel I-beam clang partials!
    ring = (
        np.sin(2 * np.pi * 412 * detune * t) * 0.45 * np.exp(-t * 7.5) +
        np.sin(2 * np.pi * 795 * detune * t) * 0.55 * np.exp(-t * 9.5) +
        np.sin(2 * np.pi * 1340 * detune * t) * 0.45 * np.exp(-t * 12.5) +
        np.sin(2 * np.pi * 2280 * detune * t) * 0.30 * np.exp(-t * 18.0)
    )
    impact = bandpass(rng.normal(0, 1.0, n), 1800, 6800) * np.exp(-t * 85) * 0.75
    return np.tanh((ring + impact) * 2.1) * 0.58

clang_idx = 0
for ev in events:
    t = ev['t']
    typ = ev['type']
    day = ev.get('day', 1)
    if typ == 'mot_thud':
        add_mono(foley_l, foley_r, t, synth_mot_thud(), pan=-0.55)
    elif typ == 'glove_drop':
        add_mono(foley_l, foley_r, t, synth_glove_drop(), pan=-0.55)
    elif typ == 'phone_ding':
        add_mono(foley_l, foley_r, t, synth_phone_ding(), pan=-0.55)
    elif typ == 'phone_click':
        add_mono(foley_l, foley_r, t, synth_phone_click(), pan=-0.55)
    elif typ == 'dis_pop':
        add_mono(foley_l, foley_r, t, synth_dis_pop(day), pan=0.0)
    elif typ == 'dis_breath':
        add_mono(foley_l, foley_r, t, synth_dis_breath(), pan=0.0)
    elif typ == 'obs_crack':
        add_mono(foley_l, foley_r, t, synth_obs_crack(day), pan=0.55)
    elif typ == 'knuckle_crack':
        add_mono(foley_l, foley_r, t, synth_knuckle_crack(), pan=0.55)
    elif typ == 'glove_burst':
        add_mono(foley_l, foley_r, t, synth_glove_burst(), pan=0.45)
    elif typ == 'thunder':
        add_mono(foley_l, foley_r, t, synth_thunder(), pan=0.0)
    elif typ == 'chain_snap':
        add_mono(foley_l, foley_r, t, synth_chain_snap(), pan=0.45)
    elif typ == 'pillar_clang':
        add_mono(foley_l, foley_r, t, synth_pillar_clang(clang_idx), pan=0.60)
        clang_idx += 1

# Master mix + gentle bus limiting (keep headroom well below 0 dBFS!)
mix_l = music_l * 0.44 + wx_l * 0.36 + foley_l * 0.68
mix_r = music_r * 0.44 + wx_r * 0.36 + foley_r * 0.68

# Micro fade-in 0.03s & clean fade-out 0.15s
fin = int(0.03 * SR)
fout = int(0.15 * SR)
mix_l[:fin] *= np.linspace(0, 1, fin)
mix_r[:fin] *= np.linspace(0, 1, fin)
mix_l[-fout:] *= np.linspace(1, 0, fout)
mix_r[-fout:] *= np.linspace(1, 0, fout)

# Soft clip + scale peak strictly to -1.5 dBFS (0.841)
stereo = np.stack([mix_l, mix_r], axis=1)
stereo = np.tanh(stereo * 0.95)
peak = float(np.max(np.abs(stereo)))
if peak > 0.82:
    stereo *= (0.82 / peak)

os.makedirs('audio', exist_ok=True)
sf.write('audio/mix.wav', stereo, SR, subtype='PCM_16')
print(f"Wrote audio/mix.wav | duration={DUR}s | peak={np.max(np.abs(stereo)):.4f}")

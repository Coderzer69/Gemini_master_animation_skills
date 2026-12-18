# Stick Figure API Reference

## shots.js

Each shot: `SHOTS.push({start, end, tr, draw(ctx, lt, t)})`
- `start`, `end`: seconds in the voiceover timeline
- `tr`: transition out — `'whip'` or `'cut'`
- `draw(ctx, lt, t)`: called each frame; `lt` = time inside the shot, `t` = global time

## chars.js — stick rig

`drawStick(ctx, x, y, opts)` — draws one stick figure.
Options: `scale`, `headColor`, `headRadius`, `bodyColor`, `hat`, `face`, `eyePatch`, `armIK`.

Face options: `'happy'`, `'sad'`, `'surprised'`, `'neutral'`, `'squint'`.

## env.js — environments

Pre-built environments: `drawSky(ctx)`, `drawSea(ctx)`, `drawShip(ctx, x, y)`, `drawDeck(ctx)`, `drawBarrel(ctx, x, y)`, `drawCannon(ctx, x, y)`, `drawLantern(ctx, x, y)`, `drawBelowDeck(ctx)`.

Add new props to `env.js` or a new `env2.js` (list it in `web/index.html`).

## lib.js — utilities

- `kf(t, [[t0,v0],[t1,v1],...], easing)` — keyframe interpolation
- Easing functions: `linear`, `easeIn`, `easeOut`, `easeInOut`, `spring`
- `capText(ctx, text, x, y, size)` — renders a caption (Poppins Bold, white with dark outline, auto-lowercases, strips punctuation except digits and %)

## audio.py — music and SFX

All synthesised in code. Place cues at voiceover seconds (from `words_new.json`).
Gain for SFX under voice: ~0.38.

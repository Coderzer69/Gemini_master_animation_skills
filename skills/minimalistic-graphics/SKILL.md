---
name: minimalistic-graphics
description: Makes a minimal black-and-white line-art animation for a vertical reel (1080x1920, 30 fps). Thin outlined steps rise one by one, a white dot hops up them, and at the top an orbit draws around it and a short second line of text swaps in. Use this skill when asked to: make simple black and white motion graphics, create a calm self-improvement animation, animate a dot climbing steps, make a minimalist progress reel, make a line art animation with one moving dot, create a mindset or habit quote animation, make a "every step feels small" visual, make a quiet motivational reel, animate a staircase with a bouncing dot, or create a black background animation with text and a moving element.
---

# minimalistic-graphics

```
┌──────────────────────┐
│ every step feels     │  one lowercase line (swaps to line two at the top)
│ small.         (•)   │  orbit + ring + sparks around the dot
│              ┌──┐    │
│         ┌──┐ │  │    │  hairline steps rise, the dot hops up them
│    ┌──┐ │  │ │  │    │
│ ┌──┐  │ │  │ │  │    │
└──────────────────────┘
```

## Setup (run once)

The agent receives this skill's directory as `SKILL_DIR`. Set it to the absolute path where this SKILL.md lives.

```bash
SKILL_DIR="<absolute path to this skill folder>"
KIT=$(python3 -c 'import os,sys;print(os.path.realpath(os.path.join(sys.argv[1],"..","..","kit")))' "$SKILL_DIR")
[ -s "$KIT/vendor/gsap.min.js" ] || bash "$KIT/setup.sh"
```

Requires: **ffmpeg**, **Node.js 18+**, **Python 3.9+**.

## Steps

1. **Write the lines.** Split the user's idea into two short phrases: a setup and a turn (e.g., "every step feels small." / "until you look back."). Each under about 30 characters, lowercase, ending with a full stop. One line is fine too.
2. **Write the spec.** Create `<name>.minimal.json` in the user's working folder.
3. **Build.** From the user's folder, run:
   ```bash
   python3 "$SKILL_DIR/build.py" <name>.minimal.json
   ```
   Takes about 10 seconds. Add `--snap 2.4` for a quick PNG check.
4. **Verify resolution and frame rate.** Run:
   ```bash
   ffprobe -v error -select_streams v:0 -show_entries stream=width,height,r_frame_rate -of csv=p=0 <name>.minimal.mp4
   ```
   Confirm the output is exactly `1080,1920,30/1`. Do not declare success if it differs.
5. **Inspect the contact sheet.** Open `<name>.minimal.sheet.jpg`. Confirm: (a) text sits cleanly on one line, (b) the final frames show the orbit around the dot at the top, (c) nothing is cut off outside the safe area.
6. **Hand the file over.** Report the full path to `<name>.minimal.mp4`.

## Spec

```json
{"lines": ["every step feels small.", "until you look back."], "steps": 5, "light": false}
```

**Fields:**
- `lines`: 1 or 2 short strings. Line two appears when the dot reaches the top.
- `steps`: 3 to 7. More steps = slightly longer video (3.8 s with 5 steps).
- `light`: `true` for black lines on white background.
- `hold` *(optional)*: extra seconds at the end.
- `out` *(optional)*: custom output path.

## Do not

- Do not skip the ffprobe verification step.
- Do not invent spec fields that `DEFAULTS` in `build.py` does not define.
- Do not edit `template.html` during a normal run.

## If it fails

1. **`ffmpeg: command not found`** — Install ffmpeg: `brew install ffmpeg` (macOS) or `apt install ffmpeg` (Linux).
2. **Playwright Chromium not installed** — Run: `cd "$KIT" && npx playwright install chromium`
3. **HyperFrames not warmed / download error on first render** — Run: `cd "$KIT" && npx hyperframes@0.8.34 --version` and wait, then retry.

## Taste

- Quiet and plain. Lowercase, no emojis, no bold, no exclamation marks.
- The idea should be about steady progress (habits, compounding, patience), because the picture is a dot climbing steps.
- For another motif, copy `template.html` and change the shapes. Keep the aesthetic: pure black, hairline white strokes, one solid white dot, one line of text.

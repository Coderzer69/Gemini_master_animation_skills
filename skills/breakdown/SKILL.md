---
name: breakdown
description: Makes a 3D exploded-view animation of a phone for a vertical reel (1080x1920, 30 fps). The phone floats on a dark studio backdrop, comes apart layer by layer (glass, screen, frame, board, battery, back), and each part gets a thin leader line and a label. Use this skill when asked to: make an exploded view animation, show what's inside a phone, create a teardown reel, label every part of a device, make a "what's inside my phone" video, animate parts separating with labels, create a technical breakdown animation, make a layered device explainer, show phone components floating apart, or create an annotated product disassembly animation.
---

# breakdown

```
┌──────────────────────┐
│ PHONE / EXPLODED VIEW│  mono header
│   ▱▱▱▱▱▱ ──── 01 Glass
│   ▱ 9:41 ▱ ── 02 Screen
│   ▱▱▱▱▱▱ ──── 03 Frame │  layers lift apart, the phone turns slowly
│   ▱▱▱▱▱▱ ──── 04 Board │  leader lines draw out to the labels
│   ▱▱▱▱▱▱ ──── 05 Battery
│   ▱▱▱▱▱▱ ──── 06 Back  │
└──────────────────────┘
```

## Setup (run once)

The agent receives this skill's directory as `SKILL_DIR`. Set it to the absolute path where this SKILL.md lives.

```bash
SKILL_DIR="<absolute path to this skill folder>"
KIT=$(python3 -c 'import os,sys;print(os.path.realpath(os.path.join(sys.argv[1],"..","..","kit")))' "$SKILL_DIR")
[ -s "$KIT/node_modules/three/build/three.module.js" ] || bash "$KIT/setup.sh"
```

Requires: **ffmpeg**, **Node.js 18+**, **Python 3.9+**. Renders with WebGL in headless Chrome.

## Steps

1. **Decide the labels.** Ask the user what angle or tone they want — literal specs (e.g., "Battery / 3,582 mAh") or a joke ("Battery / never enough"). The model is a phone; the six layers from top are: cover glass, display, frame, logic board, battery, back glass.
2. **Write the spec.** Create `<name>.breakdown.json` in the user's working folder.
3. **Build.** From the user's folder, run:
   ```bash
   python3 "$SKILL_DIR/build.py" <name>.breakdown.json
   ```
   A 3D render takes about 1.5 minutes. A `sub_timeline_readiness_timeout` warning is normal. Add `--snap 3.8` first to check labels before full render.
4. **Verify resolution and frame rate.** Run:
   ```bash
   ffprobe -v error -select_streams v:0 -show_entries stream=width,height,r_frame_rate -of csv=p=0 <name>.breakdown.mp4
   ```
   Confirm the output is exactly `1080,1920,30/1`. Do not declare success if it differs.
5. **Inspect the contact sheet.** Open `<name>.breakdown.sheet.jpg`. Confirm: (a) every label sits to the right of the phone and inside the red safe-area border, (b) numbers run 01 to 06 top to bottom, (c) no label text overlaps another.
6. **Hand the file over.** Report the full path to `<name>.breakdown.mp4`.

## Spec

```json
{
  "title": "Phone", "subtitle": "Exploded view",
  "labels": [
    ["Cover glass", "toughened · 0.6 mm"],
    ["OLED display", "6.3 in · 120 Hz"],
    ["Titanium frame", "grade 5 · 7.8 mm"],
    ["Logic board", "3 nm chip · 8 GB"],
    ["Battery", "3,582 mAh"],
    ["Back glass", "matte · magnet ring"]
  ],
  "time": "9:41", "date": "Saturday 1 November", "accent": "#F08A5D"
}
```

**Fields:**
- `labels`: exactly 6 entries, top layer first, each `["Name", "short note"]`. Names up to ~16 characters, notes ~22. `["", ""]` hides a label.
- `title` / `subtitle`: header text, shown in capitals.
- `time` / `date`: what the lock screen shows.
- `accent`: hex colour for label numbers, leader dots, and battery stripe.
- `hold` *(optional)*: extra seconds at the end.
- `out` *(optional)*: custom output path.

## Customising for another object

The spec changes words, not shapes. For another flat layered object (tablet, laptop, card wallet, smartwatch), copy `"$SKILL_DIR/template.html"` next to the spec and add `"template": "template.html"` to the spec. In the copy, `PW`, `PL`, `PR` set the outline; `slab()` makes one layer; `part(y)` places it; `ANCHORS` controls leader lines. Check with `--snap 1.0,3.8`.

## Do not

- Do not skip the ffprobe verification step.
- Do not invent spec fields that `DEFAULTS` in `build.py` does not define.
- Do not edit `template.html` during a normal run (use the copy method above).

## If it fails

1. **`ffmpeg: command not found`** — Install ffmpeg: `brew install ffmpeg` (macOS) or `apt install ffmpeg` (Linux).
2. **Playwright Chromium not installed** — Run: `cd "$KIT" && npx playwright install chromium`
3. **HyperFrames not warmed / timeout on first run** — Run: `cd "$KIT" && npx hyperframes@0.8.34 --version` and wait, then retry.

## Taste

- Six labels max, short and plain. Notes are facts or one dry joke, never slogans.
- Keep the dark backdrop and right-hand label column.

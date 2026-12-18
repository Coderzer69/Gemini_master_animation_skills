---
name: graph
description: Makes a minimal line-graph animation for a vertical reel (1080x1920, 30 fps). A smooth black line draws itself on white (or white on black) while one big number counts up with the tip, then lands on the final value. Use this skill when asked to: make a line graph reel, animate a growth chart, show follower count going up, make a "0 to 100K" number animation, animate a stat growing over time, draw a line that counts up, create a graph animation for Instagram or TikTok, show monthly revenue climbing, visualise a number that grows, or animate any metric over time.
---

# graph

```
┌──────────────────────┐
│ Followers            │  plain label
│ 100,000              │  counts up with the tip of the line
│                  •   │
│                 /    │  smooth line draws itself
│            ___/      │
│ ______----           │
│ Jan Feb ... Sep      │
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

1. **Get the numbers.** Collect real data points from the user, one value per time period, oldest first. Never invent data. If the user gives only a start and end, ask for the in-between points or note the curve is illustrative.
2. **Write the spec.** Create `<name>.graph.json` in the user's working folder (see Spec section below for the full format).
3. **Build.** From the user's folder, run:
   ```bash
   python3 "$SKILL_DIR/build.py" <name>.graph.json
   ```
   This takes about 10 seconds. Add `--snap 3.5` to produce a quick PNG check instead of a full video.
4. **Verify resolution and frame rate.** Run:
   ```bash
   ffprobe -v error -select_streams v:0 -show_entries stream=width,height,r_frame_rate -of csv=p=0 <name>.graph.mp4
   ```
   Confirm the output is exactly `1080,1920,30/1`. Do not declare success if it differs.
5. **Inspect the contact sheet.** Open `<name>.graph.sheet.jpg`. Confirm: (a) the number fits on one line without truncation, (b) the final frame shows the full final value, (c) no text or the line tip is cut off outside the Instagram safe area (red border on the sheet).
6. **Hand the file over.** Report the full path to `<name>.graph.mp4`.

## Spec

```json
{
  "label": "Followers",
  "values": [1.2, 2.1, 3.4, 5, 9, 24, 51, 78, 100],
  "labels": ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep"],
  "final": 100000,
  "prefix": "", "suffix": "", "decimals": 0,
  "dark": false
}
```

**Fields:**
- `label`: plain noun shown above the number ("Followers", "Monthly revenue").
- `values`: 2 or more numbers, 0 or above. The highest touches the top gridline.
- `labels` *(optional)*: one per value, shown under the axis. More than 12 shows every other one.
- `final` *(optional)*: the number the count lands on. Leave out to count in the units of `values`.
- `prefix`, `suffix`, `decimals`: e.g. `"$"`, `"%"`, `" kg"`. The number shrinks if it gets long.
- `dark`: `true` for white line on black.
- `hold` *(optional)*: extra seconds to hold the last frame.
- `out` *(optional)*: custom output path.

## Do not

- Do not skip the ffprobe verification step.
- Do not invent spec fields that `DEFAULTS` in `build.py` does not define.
- Do not edit `template.html` during a normal run.

## If it fails

1. **`ffmpeg: command not found`** — Install ffmpeg: `brew install ffmpeg` (macOS) or `apt install ffmpeg` (Linux).
2. **Playwright Chromium not installed** — Run: `cd "$KIT" && npx playwright install chromium`
3. **HyperFrames not warmed / download error on first render** — Run: `cd "$KIT" && npx hyperframes@0.8.34 --version` and wait for it to finish, then retry.

## Taste

- One number, one line. The label is a plain noun, not a slogan.
- No callouts, no "83x growth" chips, no marketing words on the graphic.
- Values that grow late (slow then steep) make the best curve, but always show the real shape.

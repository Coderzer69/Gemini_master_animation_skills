---
name: map-route
description: Makes a 3D animated map route for a vertical reel (1080x1920, 30 fps). A clean white city with parks and a river, a coloured route that draws itself from start to destination while the camera follows, a red pin that drops with a bounce, an ETA card that counts down and a destination card that slides in. Use this skill when asked to: animate a route on a map, make a "from A to B" journey animation, show a commute or walk on a 3D map, create a gym or work route reel, make an animated directions video, show how far something is with an animated map, make a city map animation for a reel, animate a travel path, create a navigation-style animation, or show a route drawing itself on a city map.
---

# map-route

```
┌──────────────────────┐
│ [▲ 9 min]            │  ETA card counts down, then "Arrived"
│      ┌Iron Yard Gym┐ │  destination card after the pin lands
│  ▒▒   ▒▒   📍  ▒▒    │  white 3D blocks, parks, a river
│  ▒▒ ┣━━━━━━━━━┛   ▒▒ │  the route draws itself, the camera rides along
│  ▒▒ ┃  ▒▒      ▒▒    │  and pulls back at the end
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

1. **Get the trip details.** Collect from the user: destination name, distance, and travel time in minutes. If only one of distance/time is given, estimate the other (walking ≈ 12 min/km, cycling ≈ 4 min/km, driving ≈ 2 min/km) and say so.
2. **Write the spec.** Create `<name>.map.json` in the user's working folder.
3. **Build.** From the user's folder, run:
   ```bash
   python3 "$SKILL_DIR/build.py" <name>.map.json
   ```
   A 3D render takes about 1.5 minutes. A `sub_timeline_readiness_timeout` warning during render is normal. Add `--snap 3.8` to check the last frame first.
4. **Verify resolution and frame rate.** Run:
   ```bash
   ffprobe -v error -select_streams v:0 -show_entries stream=width,height,r_frame_rate -of csv=p=0 <name>.map.mp4
   ```
   Confirm the output is exactly `1080,1920,30/1`. Do not declare success if it differs.
5. **Inspect the contact sheet.** Open `<name>.map.sheet.jpg`. Confirm: (a) the destination card is fully on screen, (b) no street label sits on top of the ETA card, (c) the pin is visible inside the red safe-area border.
6. **Hand the file over.** Report the full path to `<name>.map.mp4`.

## Spec

```json
{
  "destination": "Iron Yard Gym", "minutes": 9, "distance": 2.8, "unit": "km",
  "places": ["North Quay", "Botanic Gardens", "Market Hall", "Elm Park", "The Canal"],
  "accent": "#2f7cf6", "seed": 7
}
```

**Fields:**
- `destination`, `minutes`, `distance`: required. `unit`: `"km"` or `"mi"`.
- `places`: 5 small grey decorative labels at fixed spots (near start, far-left park, mid-route block, far-right park, river). Use names that fit the user's city, or `""` to hide one.
- `accent`: hex colour for the route, moving dot and ETA icon. The pin stays red.
- `seed`: a different whole number gives a different building/park arrangement.
- `hold` *(optional)*: extra seconds at the end.
- `out` *(optional)*: custom output path.

## Changing the route

The route shape is fixed: up, right, up, right, ending at the pin. To customise, copy `"$SKILL_DIR/template.html"` next to the spec, edit `WP` in the copy (`[x, z]` waypoints; corners must sit on streets at multiples of 4; `x` from -36 to 36, `z` from -88 to 24, north is negative `z`), and add `"template": "template.html"` to the spec. Also move the camera's final pull-back target and the label spots (`LBL`) to match.

## Do not

- Do not skip the ffprobe verification step.
- Do not invent spec fields that `DEFAULTS` in `build.py` does not define.
- Do not edit `template.html` during a normal run (use the copy method above).

## If it fails

1. **`ffmpeg: command not found`** — Install ffmpeg: `brew install ffmpeg` (macOS) or `apt install ffmpeg` (Linux).
2. **Playwright Chromium not installed** — Run: `cd "$KIT" && npx playwright install chromium`
3. **HyperFrames not warmed / `sub_timeline_readiness_timeout` on first run** — Run: `cd "$KIT" && npx hyperframes@0.8.34 --version` and wait, then retry.

## Taste

- Short, real-sounding place names. The destination card holds about 26 characters.
- Keep it calm: one route, one pin, no extra arrows or callouts.

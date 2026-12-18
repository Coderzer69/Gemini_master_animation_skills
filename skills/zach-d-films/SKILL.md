---
name: zach-d-films
description: Makes a 3D cartoon "what if" explainer short (1080x1920, 9:16, 30 fps) built entirely in code with three.js. Procedural cartoon people with outfits, props and physics effects, a blue studio sky, slow-motion impacts, a red force-ripple overlay, quick whip cuts and 1 to 3 word captions timed to the voiceover. Use this skill when asked to: make a 3D cartoon explainer video, create a "could X stop Y" short, make a "what if" video with 3D characters, animate a physics or history question in 3D, create a Zack D. Films style short, make a 3D animation reel with impacts and slow motion, create a cartoon 3D explainer with props and people, make a "could ancient armour stop a bullet" style video, animate a dramatic impact with slow motion and force ripple, or create a short 3D animated documentary-style clip.
---

# zach-d-films

```
┌──────────────────────┐
│      blue sky        │  procedural 3D people and props, soft shadows
│    ◕‿◕   ⛨           │  depth of field, bloom, light grain
│   /███\  ⟶  •        │  slow-motion impacts, sparks, a red force ripple
│     ██               │
│     arrows           │  1-3 word captions, white bold, lower third
└──────────────────────┘
```

A worked example ships with this skill: `engine/` is a finished 29.5 s short — "Could ancient armour stop a bullet?" It ships without its voiceover file; you supply the voice.

> [!IMPORTANT]
> Always copy the engine to a new project folder and work in the copy. Never edit files inside the original `engine/` folder.

## Setup (run once)

The agent receives this skill's directory as `SKILL_DIR`. Set it to the absolute path where this SKILL.md lives.

```bash
SKILL_DIR="<absolute path to this skill folder>"
KIT=$(python3 -c 'import os,sys;print(os.path.realpath(os.path.join(sys.argv[1],"..","..","kit")))' "$SKILL_DIR")
[ -d "$KIT/node_modules/playwright" ] || bash "$KIT/setup.sh"
[ -x "$KIT/.venv/bin/python" ] && [ -d "$KIT/models" ] || bash "$KIT/setup.sh" --voice
PY="$KIT/.venv/bin/python"
```

Requires: **ffmpeg**, **Node.js 18+**, **Python 3.9+**. Renders with WebGL in headless Chrome: ~0.2 to 0.5 s per frame. Set `GL=swiftshader` on machines without a GPU (much slower).

See `references/zach-d-films-api.md` for the full engine API reference.

---

## Phase 1: Script

**Checkpoint — agent must show the script to the user and wait for approval before continuing.**

1. Draft a script: about 70 to 90 words for a 30 s short. Format: "If you…" hook, "some people think…", a "But" twist, examples that build, the mechanism, a payoff. About 2.5 words per second.
2. Check all facts. Flag theories clearly ("historians believe", "tests suggest").
3. Show the full script to the user. **Wait for explicit approval before proceeding to Phase 2.**

---

## Phase 2: Voiceover and word timings

**Checkpoint — agent must confirm audio/vo.words.json exists and show the first 5 word entries before continuing.**

1. Copy the engine to a new project folder (working directory = any parent folder):
   ```bash
   PROJECT="<new project folder path>"
   cp -R "$SKILL_DIR/engine" "$PROJECT"
   ln -s "$KIT/node_modules" "$PROJECT/node_modules"
   ```
2. Write the approved script into `$PROJECT/script.json` as a JSON array of strings.
3. Generate voiceover. Option A — user's own recording:
   ```bash
   ffmpeg -i <user-recording> -ac 1 -ar 44100 "$PROJECT/audio/vo.wav"
   ```
   Option B — free Kokoro TTS (working directory = `$PROJECT`):
   ```bash
   cd "$PROJECT" && "$PY" "$SKILL_DIR/../stick-figure/engine/tools/tts_kokoro.py"
   cp audio/vo_kokoro.wav audio/vo.wav
   # Also save as audio.m4a for the browser preview:
   ffmpeg -i audio/vo.wav audio/audio.m4a
   ```
4. Get word timings (working directory = `$PROJECT`):
   ```bash
   cd "$PROJECT" && "$PY" "$KIT/words.py" audio/vo.wav script.json
   ```
   This writes `audio/vo.words.json`.
5. **Show the user the first 5 entries from `audio/vo.words.json`. Wait for approval before Phase 3.**

---

## Phase 3: Captions timing

**Checkpoint — agent must show the CAPTIONS array and DURATION value and wait for approval.**

1. From `$PROJECT`, run:
   ```bash
   cd "$PROJECT" && python3 captions.py audio/vo.words.json
   ```
   This prints `CAPTIONS` (array of `[start, text, end?]`) and `DURATION`.
2. Paste the printed `CAPTIONS` and `DURATION` over the existing ones in `$PROJECT/src/shots.js`.
3. Set `FADES` around the "But" cut (the example dips at 6.2 s), or `[]` for none.
4. **Show the user the CAPTIONS array and DURATION. Wait for approval before Phase 4.**

---

## Phase 4: Shots in code

**Checkpoint — agent must show stills from at least 3 shots and wait for approval.**

1. Plan: about 8 to 10 shots for 30 s (3 for 10 s), each 2 to 4 s. Cut on caption beats; the mechanism shot runs longest.
2. Rewrite `$PROJECT/src/shots.js`: copy the closest example shot function, change props, poses and camera. Keep:
   - Faces and key props away from the caption band (y ≈ 950 to 1030 of 1280 render height)
   - Everything away from frame edges (at 9:16 the frame is narrow, ~19° wide at fov 34)
   - `update(t)` must depend only on `t` — do not keep state between frames
   - Delete example shot functions you do not use
3. Render stills to check (working directory = `$PROJECT`):
   ```bash
   cd "$PROJECT" && node render.mjs stills 1.5,6.8,14 stills
   ```
4. **Show the user the stills for at least 3 key moments. Wait for approval before Phase 5.**

---

## Phase 5: Still frame checks

**Checkpoint — agent must confirm all stills are clean before proceeding.**

1. Open every still in `$PROJECT/stills/`.
2. Confirm: (a) no key prop in the caption band, (b) no face cut off at frame edges, (c) captions readable, (d) slow-motion impact frames show the ripple clearly.
3. Fix issues in `shots.js` and re-run stills.
4. **Report "All stills approved. Ready for final render." Wait for the user to confirm before Phase 6.**

---

## Phase 6: Final render

1. Render the silent video (working directory = `$PROJECT`):
   ```bash
   cd "$PROJECT" && node render.mjs video silent.mp4 30
   ```
   About 0.2 to 0.5 s per frame on a Mac.
2. Mix in voiceover and scale to 1080x1920 (working directory = `$PROJECT`):
   ```bash
   cd "$PROJECT"
   ffmpeg -i silent.mp4 -i audio/vo.wav \
     -map 0:v -map 1:a \
     -vf scale=1080:1920:flags=lanczos \
     -c:v libx264 -crf 17 -pix_fmt yuv420p \
     -af "apad,loudnorm=I=-14:TP=-1.5" \
     -c:a aac -b:a 192k -shortest \
     <name>.mp4
   ```
3. Verify the output:
   ```bash
   ffprobe -v error -select_streams v:0 -show_entries stream=width,height,r_frame_rate -of csv=p=0 <name>.mp4
   ```
   Confirm: exactly `1080,1920,30/1`. Do not declare success if it differs.
4. Report the full path to `<name>.mp4`.

## Do not

- Do not skip any phase checkpoint — show the result and wait for user approval before proceeding.
- Do not edit any files inside the original `engine/` folder — always work in a copy.
- Do not skip the ffprobe verification after the final render.
- Do not keep state in `update(t)` between frames — it breaks mid-shot render starts.
- Do not download voice models without the user's confirmation (about 1 GB).

## If it fails

1. **`ffmpeg: command not found`** — Install ffmpeg: `brew install ffmpeg` (macOS) or `apt install ffmpeg` (Linux).
2. **Playwright / Chromium not found** — Run: `cd "$KIT" && npx playwright install chromium`
3. **Voice model files missing** — Run: `bash "$KIT/setup.sh" --voice` and confirm the ~1 GB download with the user first.

## Style guide

- Bright blue studio sky, soft daylight, metal that reads as metal.
- Cartoon people: simple shapes, big expressive faces, proportional with props.
- Slow motion on impact, camera shake, sparks, bloom on hot things.
- Red force ripple shows force spreading.
- Quick cuts on caption beats; one dip to black on the "But" turn.
- Captions: white bold, 1 to 3 words.

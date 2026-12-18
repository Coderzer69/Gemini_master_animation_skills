---
name: stick-figure
description: Makes a code-animated stick-figure explainer reel (1080x1920, 30 to 45 s, 30 fps) from a topic or question. A bright cartoon world with thick outlines, stick people with big white heads and expressive faces, constant camera motion, whip transitions, 1 to 2 word captions, a playful underscore and cartoon sound effects — all generated in code and timed to the voiceover word by word. Use this skill when asked to: make a stick figure explainer video, create a stickman animation reel, make a cartoon "what if" explainer, animate a fun fact or myth bust with stick figures, create a 2D animated short with stick people, make a "why did pirates wear eye patches" style reel, create an animated explainer with sound effects and music, make a stick-figure history or science video, animate a question with cartoon characters and captions, or build a short educational reel with stick people.
---

# stick-figure

```
┌──────────────────────┐
│   ☀      ☁           │  bright sky, sea, props drawn in code
│      ◯   ◯           │  stick people with big white heads, expressive faces
│     /|\ /|\          │
│     / \ / \  🛢       │
│     eye patch        │  1-2 word captions, lowercase, ~70% down
└──────────────────────┘
```

A worked example ships with this skill: `engine/template` is a finished 37 s reel — "What if pirate eye patches had nothing to do with missing eyes?"

> [!IMPORTANT]
> Always copy the example project to a new folder and work in the copy. Never edit files inside `engine/template`.

## Setup (run once)

The agent receives this skill's directory as `SKILL_DIR`. Set it to the absolute path where this SKILL.md lives.

```bash
SKILL_DIR="<absolute path to this skill folder>"
ENGINE="$SKILL_DIR/engine"
KIT=$(python3 -c 'import os,sys;print(os.path.realpath(os.path.join(sys.argv[1],"..","..","kit")))' "$SKILL_DIR")
[ -x "$KIT/.venv/bin/python" ] && [ -d "$KIT/models" ] || bash "$KIT/setup.sh" --voice
PY="$KIT/.venv/bin/python"; export NODE_PATH="$KIT/node_modules"
```

Requires: **ffmpeg**, **Node.js 18+**, **Python 3.9+**, and ~1 GB voice models (downloaded once with `--voice`).

To verify the example works: `cp -r "$ENGINE/template" ~/reels/pirate && bash "$ENGINE/make.sh" ~/reels/pirate`

## How the reel folder fits together

A reel is one folder containing:
- `script.json` — the voiceover, one sentence per entry
- `captions.json` — optional text swaps (`{"twenty five": "25"}`)
- `web/shots.js` — the shot list (`SHOTS.push({start, end, tr, draw(ctx, lt, t)})`)
- `web/lib.js`, `web/chars.js`, `web/env.js`, `web/main.js` — drawing library, stick rig, environments, renderer
- `audio.py` — music and SFX, all synthesised in code

`make.sh` makes the voice, aligns every word to get `audio/words_new.json`, mixes sound, renders shots in parallel, and writes `<folder>/<folder-name>.mp4`.

See `references/stick-figure-api.md` for the full API reference (shots, chars, env, audio).

---

## Phase 1: Script

**Checkpoint — agent must show the script to the user and wait for approval before continuing.**

1. Draft a script: about 110 to 120 words for 38 to 40 seconds. Format: a "what if" hook, the common belief, a "But" turn, examples that build, one shot showing the mechanism, and a payoff that answers the hook. One idea per sentence.
2. Check every claim with sources. Hedge theories ("scientists think", "historians believe").
3. Show the full script to the user. **Wait for explicit approval before proceeding to Phase 2.**

---

## Phase 2: Voiceover and word timings

**Checkpoint — agent must confirm audio/words_new.json exists and show the first 5 word entries before continuing.**

1. Copy the example template (working directory = any folder you choose):
   ```bash
   REEL="<destination folder for this reel>"
   cp -r "$ENGINE/template" "$REEL"
   ```
2. Clear the template's audio folder:
   ```bash
   rm -f "$REEL/audio/"*
   ```
3. Write the approved script into `$REEL/script.json` as a JSON array of strings, one sentence per entry.
4. Generate the voiceover (free Kokoro TTS, working directory = `$REEL`):
   ```bash
   cd "$REEL" && "$PY" "$ENGINE/tools/tts_kokoro.py"
   ```
   This writes `audio/vo_kokoro.wav`. Copy it to `audio/vo.wav`:
   ```bash
   cp "$REEL/audio/vo_kokoro.wav" "$REEL/audio/vo.wav"
   ```
   Alternatively, place the user's own recording at `audio/vo.wav`.
5. Align words to the audio (working directory = `$REEL`):
   ```bash
   cd "$REEL" && "$PY" "$ENGINE/tools/align.py" audio/vo.wav
   ```
   This writes `audio/words_new.json`.
6. **Show the user the first 5 entries from `audio/words_new.json` and confirm the file exists. Wait for approval before Phase 3.**

---

## Phase 3: Captions timing

**Checkpoint — agent must show the CAPTIONS and DURATION values and wait for approval.**

1. From `$REEL`, run:
   ```bash
   cd "$REEL"
   # Note: the captions script is in the zach-d-films engine and reads words_new.json format
   ```
   The word timings from `audio/words_new.json` drive caption timing. Each caption is 1 to 2 words, lowercase, Poppins Bold white with dark outline, placed at ~70% down the frame (y ≈ 1250 to 1420 in 1920px height).
2. Update `$REEL/web/shots.js` caption timing to match the new word timings. Each shot's captions should align with the words spoken during that shot's time range.
3. Update `$REEL/captions.json` with any number-to-digit swaps needed (e.g., `{"twenty five": "25"}`).
4. **Show the user the shot timing plan (shot number, start time, end time, caption words). Wait for approval before Phase 4.**

---

## Phase 4: Shots in code

**Checkpoint — agent must show stills from at least 3 shots and wait for approval.**

1. Plan the shot list: about 10 to 12 setups, most 2 to 4 s, the explainer shot longer. Cut on caption beats.
2. Rewrite `$REEL/web/shots.js`: copy the closest example shot from the template, change props, poses and camera. Keep:
   - Faces and key props away from the caption band (y ≈ 1250 to 1420)
   - Everything inside the Instagram safe area (x 100 to 980, y 220 to 1500)
   - Start the hook in action on frame 1 — no slow fade-in
3. Edit `$REEL/audio.py` to place music and SFX against the word times from `audio/words_new.json`.
4. Render stills from `$REEL` to check busy moments before full render:
   ```bash
   cd "$REEL"
   node "$ENGINE/tools/render.js" stills 1.5,4.2,9.0
   ```
   This writes still images to `stills/`.
5. **Show the user the stills for at least 3 key moments. Fix any layout issues. Wait for approval before Phase 5.**

---

## Phase 5: Still frame checks

**Checkpoint — agent must confirm all stills are clean before proceeding.**

1. Open every file in `$REEL/stills/`.
2. Confirm: (a) no key prop or face in the caption band, (b) all text inside the safe area, (c) captions are readable (white, 1-2 words, lowercase).
3. Fix any issues in `shots.js` and re-run stills.
4. **Report to the user: "All stills approved. Ready for full render." Wait for the user to confirm before Phase 6.**

---

## Phase 6: Final render

1. From the repo root (working directory = `$REEL`'s parent or any location):
   ```bash
   bash "$ENGINE/make.sh" "$REEL"
   ```
   Pass `WORKERS=8` on a machine with more cores: `WORKERS=8 bash "$ENGINE/make.sh" "$REEL"`.
   Pass `AUDIO_ONLY=1` to remix sound without re-rendering video: `AUDIO_ONLY=1 bash "$ENGINE/make.sh" "$REEL"`.
2. After render completes, verify the output:
   ```bash
   ffprobe -v error -select_streams v:0 -show_entries stream=width,height,r_frame_rate -of csv=p=0 "$REEL/<reel-name>.mp4"
   ```
   Confirm: exactly `1080,1920,30/1`. Do not declare success if it differs.
3. Report the full path to the final mp4.

## Do not

- Do not skip any phase checkpoint — show the result and wait for user approval before proceeding.
- Do not edit any files inside `engine/template` — always work in a copy.
- Do not skip the ffprobe verification after the final render.
- Do not download voice models unless the user confirms (about 1 GB).
- Do not use `update(t)` functions that depend on state between frames — renders can start mid-shot.

## If it fails

1. **`ffmpeg: command not found`** — Install ffmpeg: `brew install ffmpeg` (macOS) or `apt install ffmpeg` (Linux).
2. **Playwright / Chromium not found** — Run: `cd "$KIT" && npx playwright install chromium`
3. **Voice model files missing** — Run: `bash "$KIT/setup.sh" --voice` and confirm ~1 GB download with the user first.

## Style guide

- Captions: Poppins Bold, white with dark outline, 1 to 2 words, lowercase, no punctuation. Digits and `%` stay as-is.
- Bright saturated palette, ink outlines (`#221c22`), soft contact shadows.
- Slow push-ins with handheld drift, whip transitions with motion blur.
- SFX under the voice (gain ≈ 0.38). Music is a quiet plucked underscore, ducked under voice.

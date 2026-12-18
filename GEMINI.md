# Gemini Animation Skills — Project Context

This project provides six animation skills for Gemini CLI and Antigravity. Every skill produces a vertical reel animation, rendered locally on your machine using HyperFrames, three.js, and Playwright.

## Output spec (always enforce)

- **Resolution:** 1080 × 1920 pixels (9:16 portrait)
- **Frame rate:** 30 fps
- **Format:** H.264 MP4, yuv420p, AAC audio

**After every render, verify with:**
```bash
ffprobe -v error -select_streams v:0 -show_entries stream=width,height,r_frame_rate -of csv=p=0 <output.mp4>
```
Expected output: `1080,1920,30/1`

## Contact sheet (always inspect)

Every quick skill (`graph`, `minimalistic-graphics`, `map-route`, `breakdown`) produces a `<name>.<type>.sheet.jpg` contact sheet alongside the mp4. The red border on the sheet marks Instagram's safe area. Always open the contact sheet and confirm:
1. No text or key visual element is cut off outside the red border.
2. The final frame shows the complete output (full value, all labels visible).

## Never overwrite example projects

- `skills/stick-figure/engine/template/` — the pirate reel example. Never edit.
- `skills/zach-d-films/engine/` — the armour/bullet example. Never edit in-place; copy to a new folder.

## Skill activation

Skills activate by description matching, not slash commands. Gemini will ask permission before activating a skill. There are no slash command aliases (`/graph`, etc.) — ask in plain language.

## Dependencies

| Tool | Required for |
|---|---|
| ffmpeg | All skills |
| Node.js 18+ | All skills |
| Python 3.9+ | All skills |
| Playwright Chromium | map-route, breakdown, zach-d-films |
| Voice models (~1 GB) | stick-figure, zach-d-films (with `--voice`) |

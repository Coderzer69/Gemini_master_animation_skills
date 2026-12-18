# Testing Report

Tests executed on **Windows** (`MINGW64` / Git Bash + PowerShell) in `gemini-animation-skills`.

## Environment observed

| Tool | Status | Notes |
|---|---|---|
| `ffmpeg` / `ffprobe` | Installed | `ffmpeg-9.0-full_build` via WinGet |
| `node` | Installed | `v22.23.1` |
| `bash` | Installed (not on default PATH) | `C:\Program Files\Git\bin\bash.exe` |
| `python3` / `python` | **Missing** | Resolves to Windows Store stub (`Python was not found`) |
| `gemini` CLI | **Not installed** | `where.exe gemini` returned not found |

## Test Results

| Step | Test | Result | Details |
|---|---|---|---|
| 5.1 | Run `./install.sh` (linking phase) | **Partial Pass** | Linked all 6 skills into `~/.gemini/skills/`; skipped `~/.agents/skills/` (absent); did not touch `~/.claude`. |
| 5.1 | Run `./install.sh` (`kit/setup.sh` phase) | **Blocked / Failed** | `kit/setup.sh` exited with code 1: `python 3.9+ is needed` (Windows Store `python3` stub). |
| 5.1 | Re-run `./install.sh` (idempotency on Windows Git Bash) | **Observed Caveat** | Git Bash `ln -sfn` copied directories instead of creating native symlinks, so re-running skipped all 6 as non-symlinks (`already exists and is not a symlink`). |
| 5.2 | `gemini skills list` / `/skills list` | **Not Run (Blocked)** | `gemini` CLI is not installed on this machine. |
| 5.3 | Quick skills (`graph`, `minimalistic-graphics`, `map-route`, `breakdown`) `build.py` + `ffprobe` + contact sheet | **Not Run (Blocked)** | Requires Python 3.9+ and `kit/setup.sh` completion (three.js, Playwright, GSAP, HyperFrames). |
| 5.4 | Engine example project copy (`stick-figure/engine/template`, `zach-d-films/engine`) | **Pass** | Both example folders copied cleanly and retained `web/shots.js` and `src/shots.js`. |
| 5.4 | Engine scripts syntax & referenced files check | **Pass (Static)** | `bash -n` passed on `install.sh`, `kit/setup.sh`, `make.sh`; `node --check` passed on `render.js` and `render.mjs`; all 24 files referenced in `SKILL.md` exist. Python imports (`align.py`, `captions.py`, `words.py`) were not run due to missing Python 3.9+. |

## Failures & Fixes

1. **`python3` missing / Windows Store stub (`python 3.9+ is needed`)**
   - **Cause:** Python 3.9+ is not installed on this machine, and Windows App Execution Aliases intercept `python` / `python3`.
   - **Fix:** Install Python 3.9+ (or run on macOS/Linux as targeted by `kit/setup.sh`), ensure `python3` is on `PATH` ahead of `WindowsApps`, then re-run `./install.sh`.
2. **Git Bash `ln -sfn` creates directory copies instead of symlinks on Windows**
   - **Cause:** MSYS2/Git Bash defaults to copying on `ln -s` when Windows Developer Mode / symlink privilege is disabled.
   - **Fix:** On Windows, either enable Developer Mode and set `MSYS=winsymlinks:nativestrict` before running `./install.sh`, or link skills via `gemini skills link <path>`. On macOS/Linux, `ln -sfn` creates real symlinks and is idempotent.
3. **`gemini` CLI not found**
   - **Cause:** Gemini CLI is not installed on `PATH` in this environment.
   - **Fix:** Install `@google/gemini-cli` (`npm install -g @google/gemini-cli`), then run `gemini skills list` or `/skills reload` inside Gemini CLI.

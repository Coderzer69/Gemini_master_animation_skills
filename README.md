# Gemini Animation Skills

Six animation skills for **Gemini CLI** and **Antigravity** that make vertical reel animations — no footage needed. Describe what you want in plain language and the agent writes the spec, renders the animation on your own computer and checks it against Instagram's safe area.

> [!NOTE]
> This is an **unofficial Gemini port** of [claude-animation-skills](https://github.com/artemnovitckii/claude-animation-skills) by [Artem Novitckii](https://novitckii.com), originally written for Claude Code. The animation code is unchanged; only the agent-facing layer has been adapted for Gemini CLI and Antigravity. MIT licensed.

![The six skills, one frame each](docs/skills.jpg)

| Skill | What it makes | Try asking |
|---|---|---|
| zach-d-films | **A 3D cartoon "what if" explainer.** Cartoon people, props and effects built in three.js, slow-motion impacts, a red force ripple and captions timed to your voiceover. | "Make a 3D cartoon explainer: could ancient armour stop an arrow?" |
| stick-figure | **A stick-figure explainer reel.** A bright cartoon world, stick people with big faces, whip transitions, 1 to 2 word captions, and music and sound effects made in code. | "Make a stick figure explainer: why did pirates wear eye patches?" |
| minimalistic-graphics | **Black-and-white line art.** Hairline steps rise, one white dot hops up them and gets an orbit at the top, with one quiet line of text. | "Make a minimalist animation: every step feels small until you look back" |
| map-route | **A 3D map route.** A white city, a route that draws itself while the camera follows, a pin drop, an ETA that counts down and a destination card. | "Animate a map route: home to the gym, 2.8 km, 9 minutes" |
| breakdown | **A 3D exploded view.** A phone comes apart layer by layer, and every part gets a leader line and a label. | "Make an exploded view animation of my phone, label every part" |
| graph | **A minimal line graph.** A smooth line draws itself, and one big number counts up with its tip. Black on white, or white on black. | "Make a graph reel: 0 to 100K followers in 9 months, values 1.2K, 2.1K, 3.4K, 5K, 9K, 24K, 51K, 78K, 100K" |

See them moving: **[novitckii.com/resources/animation-skills](https://novitckii.com/resources/animation-skills/)**

## Install

You need **ffmpeg**, **Node.js 18+**, and **Python 3.9+**.

### macOS / Linux

```bash
brew install ffmpeg node        # if you don't have them
git clone https://github.com/YagYk/gemini-animation-skills.git ~/gemini-animation-skills
cd ~/gemini-animation-skills && ./install.sh
```

### Windows

Run in **Git Bash** (with Python 3.9+, Node.js 18+, and ffmpeg on `PATH`):
```bash
git clone https://github.com/YagYk/gemini-animation-skills.git ~/gemini-animation-skills
cd ~/gemini-animation-skills && ./install.sh
```
> [!TIP]
> On Windows, if Git Bash copies folders instead of creating symlinks, enable Windows Developer Mode or link skills directly with `gemini skills link <path-to-skill>`. Make sure `python3` points to a real Python 3.9+ install rather than the Windows Store alias.

`install.sh` links every skill into `~/.gemini/skills/` (and `~/.agents/skills/` if `~/.agents` exists) and runs the one-time setup. The setup installs three.js and Playwright into `kit/node_modules`, fetches GSAP and warms up HyperFrames.

The two engine skills (`stick-figure` and `zach-d-films`) also need a free voice and word timings. They run on your computer with no API key, and need about 1 GB of models, downloaded once:

```bash
./install.sh --voice
```

To update later: `git pull && ./install.sh`

After installing, tell Gemini to reload its skills:
```
/skills reload
```

Or link a single skill manually with the Gemini CLI:
```bash
gemini skills link ~/gemini-animation-skills/skills/graph
```

List your installed skills:
```
/skills list
```

## Usage

Gemini activates skills by matching your request to each skill's description — no slash commands needed. Just ask in plain language:

```
Make a graph reel: 0 to 100K followers in 9 months, values 1.2K, 2.1K, 3.4K, 5K, 9K, 24K, 51K, 78K, 100K

Animate a map route: home to the gym, 2.8 km, 9 minutes

Make a minimalist animation: every step feels small until you look back

Make an exploded view of my phone, label it like a joke

Make a stick figure explainer: why did pirates wear eye patches?

Make a 3D cartoon explainer: could ancient armour stop a bullet? My voiceover is ~/Downloads/vo.m4a
```

Gemini will ask permission before activating a skill. The four quick skills (`graph`, `minimalistic-graphics`, `map-route`, `breakdown`) take about 10 seconds (2D) or 1.5 minutes (3D). The two engine skills (`stick-figure`, `zach-d-films`) are full working sessions with approval checkpoints at each phase.

## How it works

```
skills/<name>/SKILL.md          what the agent follows: steps, the spec, taste rules
skills/<name>/build.py          spec.json → template.html → HyperFrames → mp4   (quick skills)
skills/<name>/template.html     the animation (GSAP, or three.js for 3D)
skills/stick-figure/engine/     canvas engine, voice + timing tools, make.sh, and the pirate reel as example
skills/zach-d-films/engine/     three.js engine (people, props, effects, renderer) and the armour short as example
kit/anim.py                     shared: fill a template, render, snapshots, contact sheet
kit/words.py                    word timings for a voiceover (Parakeet, runs locally)
kit/setup.sh                    one-time setup
```

Every output is 1080×1920 at 30 fps, verified with ffprobe. The contact sheet shows Instagram's safe area.

## Differences from the Claude Code version

| Claude Code | Gemini |
|---|---|
| Skills invoked by slash commands (`/graph`, `/map-route`, etc.) | Skills activated by description matching — ask in plain language |
| Skills linked to `~/.claude/skills/` | Skills linked to `~/.gemini/skills/` and optionally `~/.agents/skills/` |
| Claude Code plugin format (`.claude-plugin/`) | Standard Agent Skills format (SKILL.md with YAML frontmatter) |
| Agent confirms internally | Gemini asks permission before activating a skill |

The animation code, rendering pipeline, and all outputs are identical.

## Three commands to get started

```bash
# 1. Install
cd ~/gemini-animation-skills && ./install.sh

# 2. Reload skills in Gemini
# In Gemini CLI or Antigravity chat, run:
/skills reload

# 3. Make your first video — just ask:
# "Make a graph reel: 0 to 100K followers in 9 months, values 1.2K 2.1K 3.4K 5K 9K 24K 51K 78K 100K"
```

## Credits

- [HyperFrames](https://github.com/heygen-com/hyperframes) by HeyGen renders the quick skills.
- [three.js](https://threejs.org) draws the 3D, [GSAP](https://gsap.com) drives the 2D animation and [Playwright](https://playwright.dev) runs the engines' headless Chrome. They are installed at setup, not included here.
- The free voice is [Kokoro](https://github.com/thewh1teagle/kokoro-onnx) and the word timings come from NVIDIA's Parakeet through [sherpa-onnx](https://github.com/k2-fsa/sherpa-onnx). The models are downloaded at setup, not included here.
- The fonts are Inter, Inter Tight, Poppins, JetBrains Mono, Montserrat and Lora, all under the SIL Open Font License.
- `zach-d-films` is named after the style of short it makes. It isn't affiliated with Zack D. Films.

**Original work:** Made by [Artem Novitckii](https://novitckii.com). MIT licensed. Original repo: [artemnovitckii/claude-animation-skills](https://github.com/artemnovitckii/claude-animation-skills)

**This Gemini port** is unofficial and not affiliated with Artem Novitckii or Anthropic. The animation engines, rendering logic and all creative work are by Artem Novitckii. Only the agent-facing skill descriptions and install script were adapted for Gemini.

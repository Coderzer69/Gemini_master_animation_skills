#!/usr/bin/env bash
# install.sh — links every skill in skills/ into ~/.gemini/skills/ (and ~/.agents/skills/ if it exists)
# and runs the one-time kit setup. Re-run after a git pull to pick up new skills. Idempotent.
set -euo pipefail
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

say() { printf '\033[1m%s\033[0m\n' "$*"; }
ok()  { printf '\033[32m  ✓ %s\033[0m\n' "$*"; }
skip(){ printf '\033[33m  ↷ %s\033[0m\n' "$*"; }

LINKED=()
SKIPPED=()

link_skills() {
  local DEST="$1"
  mkdir -p "$DEST"
  for d in "$ROOT"/skills/*/; do
    name=$(basename "$d")
    target="$DEST/$name"
    if [ -e "$target" ] && [ ! -L "$target" ]; then
      skip "$name: $target already exists and is not a symlink — leaving it alone"
      SKIPPED+=("$name ($DEST)")
      continue
    fi
    ln -sfn "${d%/}" "$target"
    ok "linked $name -> $target"
    LINKED+=("$name -> $target")
  done
}

say "=== Gemini Animation Skills installer ==="
echo ""
say "Linking skills..."

# Never touch ~/.claude
if [ -d "$HOME/.gemini" ]; then
  link_skills "$HOME/.gemini/skills"
else
  mkdir -p "$HOME/.gemini/skills"
  link_skills "$HOME/.gemini/skills"
fi

if [ -d "$HOME/.agents" ]; then
  link_skills "$HOME/.agents/skills"
else
  skip "~/.agents does not exist — skipping ~/.agents/skills/"
fi

# Check --voice / --stick confirmation before downloading ~1 GB of models
SETUP_ARGS=()
for arg in "$@"; do
  if [ "$arg" = "--voice" ] || [ "$arg" = "--stick" ]; then
    echo ""
    say "Voice models download (~1 GB)"
    echo "The --voice option downloads Kokoro TTS and NVIDIA Parakeet alignment models (about 1 GB total)."
    read -r -p "Proceed with ~1 GB download? [y/N] " reply
    case "$reply" in
      [yY]|[yY][eE][sS])
        SETUP_ARGS+=("$arg")
        ;;
      *)
        skip "Skipping voice model download (running base kit setup only)"
        ;;
    esac
  else
    SETUP_ARGS+=("$arg")
  fi
done

echo ""
say "Running kit setup..."
bash "$ROOT/kit/setup.sh" "${SETUP_ARGS[@]}"

echo ""
say "=== Summary ==="
if [ ${#LINKED[@]} -gt 0 ]; then
  echo "Linked:"
  for item in "${LINKED[@]}"; do echo "  • $item"; done
fi
if [ ${#SKIPPED[@]} -gt 0 ]; then
  echo "Skipped:"
  for item in "${SKIPPED[@]}"; do echo "  • $item"; done
fi
echo ""
say "Done. Reload skills in Gemini CLI with: /skills reload"
say "List skills with: /skills list"

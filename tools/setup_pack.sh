#!/usr/bin/env bash
# Initialise the packwiz pack (if needed) and add every mod in tools/mods.txt.
# Requires packwiz: `paru -S packwiz-bin` (AUR) or a build from https://github.com/packwiz/packwiz
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
PACK="$ROOT/pack"
MODS="$ROOT/tools/mods.txt"

command -v packwiz >/dev/null || { echo "packwiz not found (try: paru -S packwiz-bin)"; exit 1; }
cd "$PACK"

if [[ ! -f pack.toml ]]; then
  packwiz init \
    --name "Second Dawn" \
    --author "TBD" \
    --version "0.1.0" \
    --mc-version 1.21.1 \
    --modloader neoforge \
    --neoforge-latest \
    -y
fi

failed=()
while read -r source slug _; do
  [[ -z "${source:-}" || "$source" == \#* ]] && continue
  echo ">> packwiz $source add $slug"
  if ! packwiz -y "$source" add "$slug"; then
    failed+=("$source $slug")
  fi
done < "$MODS"

packwiz refresh

if (( ${#failed[@]} )); then
  echo
  echo "These mods could not be added. Check the slug or the 1.21.1 NeoForge availability:"
  printf '  %s\n' "${failed[@]}"
  exit 1
fi
echo "Done. Import into Prism Launcher via packwiz-installer, or run: packwiz curseforge export"

#!/usr/bin/env bash
# Build the packwiz pack from the reference Prism/MultiMC instance (the whole instance is the pack).
#
#   ./tools/setup_pack.sh <instance>/minecraft/mods
#
# Copies the instance's jars into pack/mods, then lets packwiz replace every jar it can match on
# CurseForge with a .pw.toml metadata file (`packwiz curseforge detect`). Jars it can't match stay as
# files; review them (Modrinth: `packwiz mr add <slug>`, or keep them bundled if their license allows).
# Requires packwiz: `paru -S packwiz-bin` (AUR) or https://github.com/packwiz/packwiz
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
PACK="$ROOT/pack"
MODS_SRC="${1:-}"

command -v packwiz >/dev/null || { echo "packwiz not found (try: paru -S packwiz-bin)"; exit 1; }
[[ -d "$MODS_SRC" ]] || { echo "usage: $0 <instance>/minecraft/mods"; exit 1; }
cd "$PACK"

if [[ ! -f pack.toml ]]; then
  packwiz init --name "Second Dawn" --author "LasmGratel" --version "0.1.0" \
    --mc-version 1.21.1 --modloader neoforge --neoforge-version 21.1.266 -y
fi

mkdir -p mods
cp -n "$MODS_SRC"/*.jar mods/
packwiz curseforge detect -y

# The Second Dawn coremod (worldgen, Quarantine border, reclamation) ships as a bundled jar.
CORE_JAR=$(ls "$ROOT"/coremod/build/libs/seconddawn-*.jar 2>/dev/null | grep -v -e sources -e javadoc | head -1 || true)
if [[ -n "$CORE_JAR" ]]; then
  rm -f mods/seconddawn-*.jar
  cp "$CORE_JAR" mods/
  echo "Bundled $(basename "$CORE_JAR")"
else
  echo "WARNING: coremod jar not found. Build it first: (cd coremod && ./gradlew build)"
fi
packwiz refresh

echo
echo "Jars packwiz could not match (still bundled as files):"
ls mods/*.jar 2>/dev/null || echo "  none"
echo
echo "Reminder: the reference instance runs Unbound 0.15.4, and the pack targets 0.17.0 (Thalassia)."
echo "Update it with: packwiz update unbound   (and unbound_pack if it is a separate project)"

#!/usr/bin/env python3
"""Check every item/dimension/entity used in quests-work/json/*.json against a KubeJS debug export.

    python3 -I tools/check_quest_ids.py [export-dir]     (default: ./export)

IDs in the pack's own `seconddawn:` namespace are registered by our KubeJS startup scripts and are
reported separately, because an export from an instance without this pack's scripts won't contain them.
"""
import glob, json, sys
from pathlib import Path

root = Path(__file__).resolve().parent.parent
exp = Path(sys.argv[1] if len(sys.argv) > 1 else root / "export")
reg = {k: set(json.load(open(exp / "registries" / f"{k}.json"))) for k in ("item", "dimension", "entity_type")}
field = {"item": "item", "dimension": "dimension", "entity": "entity_type"}
missing, own = [], set()
for f in sorted(glob.glob(str(root / "quests-work/json/[0-9]*.json"))):
    for q in json.load(open(f))["quests"]:
        for o in q["objectives"] + q.get("rewards", []):
            for key, registry in field.items():
                if key in o:
                    rid = o[key]
                    if rid.startswith("seconddawn:"):
                        own.add(rid)
                    elif rid not in reg[registry]:
                        missing.append(f"{Path(f).name}: {q['key']}: {rid}")
print(f"pack-defined (seconddawn:) IDs: {len(own)}")
print("\n".join(missing) if missing else "all other IDs found in export")
sys.exit(1 if missing else 0)

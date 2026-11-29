#!/usr/bin/env python3
"""Generate FTB Quests (1.21.1) SNBT from the human-editable YAML in tools/quests/.

    python3 tools/gen_quests.py            # writes pack/config/ftbquests/quests/
    python3 tools/gen_quests.py --check    # validate only, print unresolved IDs

YAML layout (see tools/quests/*.yaml):
  _ids.yaml      placeholder -> real ID map. A null value turns any task that uses it into a
                 checkmark task, so the book stays completable before Phase 0 verification.
  _book.yaml     book title, chapter groups
  NN_*.yaml      one chapter per file (sorted by filename = chapter order)

Quest/task/reward IDs are derived from the YAML keys (sha1), so regenerating keeps them stable and
player progress survives. Renaming a quest key creates a NEW quest (progress on it is lost).

Text is written both inline (legacy fields, which FTB Quests migrates) and to lang/en_us.snbt.
Requires PyYAML.
"""
import argparse
import hashlib
import re
import shutil
import sys
from pathlib import Path

import yaml

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "tools" / "quests"
OUT = ROOT / "pack" / "config" / "ftbquests" / "quests"
FILE_ID = "0000000000000001"
PLACEHOLDER = re.compile(r"\{([a-z0-9_]+)\}")


# ---------------------------------------------------------------- SNBT writer
class Long(int):
    pass


class Double(float):
    pass


def snbt_str(s):
    return '"' + str(s).replace("\\", "\\\\").replace('"', '\\"') + '"'


def snbt(v, indent=0):
    tab = "\t"
    if isinstance(v, bool):
        return "true" if v else "false"
    if isinstance(v, Long):
        return f"{int(v)}L"
    if isinstance(v, Double):
        return f"{float(v)}d"
    if isinstance(v, int):
        return str(v)
    if isinstance(v, float):
        return f"{v}d"
    if isinstance(v, str):
        return snbt_str(v)
    if isinstance(v, list):
        if not v:
            return "[ ]"
        if all(not isinstance(x, (dict, list)) for x in v):
            return "[" + ", ".join(snbt(x) for x in v) + "]"
        inner = "\n".join(tab * (indent + 1) + snbt(x, indent + 1) for x in v)
        return "[\n" + inner + "\n" + tab * indent + "]"
    if isinstance(v, dict):
        if not v:
            return "{ }"
        lines = []
        for k in sorted(v):
            key = k if re.fullmatch(r"[A-Za-z0-9_]+", k) else snbt_str(k)
            lines.append(tab * (indent + 1) + f"{key}: {snbt(v[k], indent + 1)}")
        return "{\n" + "\n".join(lines) + "\n" + tab * indent + "}"
    raise TypeError(f"cannot serialise {type(v)}: {v!r}")


# ---------------------------------------------------------------- helpers
def make_id(*parts):
    h = hashlib.sha1(("seconddawn:" + "/".join(parts)).encode()).hexdigest()[:16].upper()
    return "1" + h[1:] if h in ("0" * 16, FILE_ID) else h


def stack(item_id, count=1):
    return {"id": item_id, "count": int(count)}


class Ctx:
    def __init__(self, ids):
        self.ids = ids
        self.unresolved = set()
        self.errors = []

    def resolve(self, value):
        """Substitute {placeholders}. Returns None if any placeholder is null/unknown."""
        if not isinstance(value, str):
            return value
        missing = False

        def sub(m):
            nonlocal missing
            key = m.group(1)
            if key not in self.ids:
                self.errors.append(f"unknown placeholder {{{key}}}")
                missing = True
                return m.group(0)
            if self.ids[key] in (None, ""):
                self.unresolved.add(key)
                missing = True
                return m.group(0)
            return str(self.ids[key])

        out = PLACEHOLDER.sub(sub, value)
        return None if missing else out


# ---------------------------------------------------------------- builders
def build_task(ctx, qpath, i, t, lang):
    tid = make_id(qpath, "task", str(i))
    if isinstance(t, str):
        t = {t: True}
    title = t.get("title")
    out = {"id": tid}

    if "item" in t:
        item = ctx.resolve(t["item"])
        if item is None:
            out["type"] = "checkmark"
            title = title or f"Obtain: {t.get('label', t['item'])}"
        else:
            count = int(t.get("count", 1))
            out.update(type="item", item=stack(item, 1))
            if count > 1:
                out["count"] = Long(count)
            if t.get("consume"):
                out["consume_items"] = True
    elif "dimension" in t:
        dim = ctx.resolve(t["dimension"])
        if dim is None:
            out["type"] = "checkmark"
            title = title or f"Visit: {t.get('label', t['dimension'])}"
        else:
            out.update(type="dimension", dimension=dim)
    elif "stage" in t:
        out.update(type="gamestage", stage=t["stage"])
    elif "kill" in t:
        out.update(type="kill", entity=t["kill"], value=Long(t.get("count", 1)))
    elif "checkmark" in t:
        out["type"] = "checkmark"
    else:
        ctx.errors.append(f"{qpath}: unknown task {t}")
        out["type"] = "checkmark"

    if title:
        out["title"] = title
        lang[f"task.{tid}.title"] = title
    return out


def build_reward(ctx, qpath, i, r):
    rid = make_id(qpath, "reward", str(i))
    if "xp" in r:
        return {"id": rid, "type": "xp", "xp": int(r["xp"])}
    if "item" in r:
        item = ctx.resolve(r["item"])
        if item is None:
            return None  # skip rewards whose item is not verified yet
        out = {"id": rid, "type": "item", "item": stack(item, 1)}
        if int(r.get("count", 1)) > 1:
            out["count"] = int(r["count"])
        return out
    if "command" in r:
        return {"id": rid, "type": "command", "command": r["command"],
                "elevate_perms": True, "silent": True, "player_command": False}
    ctx.errors.append(f"{qpath}: unknown reward {r}")
    return None


def auto_pos(i, per_row=7, step=1.5):
    row, col = divmod(i, per_row)
    if row % 2:  # snake so consecutive quests stay adjacent
        col = per_row - 1 - col
    return Double(col * step), Double(row * step)


def build_chapter(ctx, ch, order, group_ids, quest_ids, lang):
    key = ch["key"]
    cid = make_id("chapter", key)
    lang[f"chapter.{cid}.title"] = ch["title"]
    chapter = {
        "id": cid,
        "filename": key,
        "group": group_ids.get(ch.get("group", ""), ""),
        "order_index": order,
        "icon": stack(ch.get("icon", "minecraft:book")),
        "default_quest_shape": "",
        "default_hide_dependency_lines": False,
        "quest_links": [],
        "quests": [],
        "title": ch["title"],
    }
    if ch.get("subtitle"):
        sub = ch["subtitle"] if isinstance(ch["subtitle"], list) else [ch["subtitle"]]
        chapter["subtitle"] = sub
        lang[f"chapter.{cid}.chapter_subtitle"] = sub

    for i, q in enumerate(ch.get("quests", [])):
        qpath = f"{key}/{q['key']}"
        qid = quest_ids[qpath]
        x, y = (Double(q["pos"][0]), Double(q["pos"][1])) if "pos" in q else auto_pos(i)
        quest = {"id": qid, "x": x, "y": y}
        deps = []
        for d in q.get("deps", []):
            dpath = d if "/" in d else f"{key}/{d}"
            if dpath not in quest_ids:
                ctx.errors.append(f"{qpath}: unknown dependency {d}")
                continue
            deps.append(quest_ids[dpath])
        if deps:
            quest["dependencies"] = deps
        if q.get("icon"):
            icon = ctx.resolve(q["icon"])
            if icon:
                quest["icon"] = stack(icon)
        for flag in ("optional",):
            if q.get(flag):
                quest[flag] = True
        if q.get("shape"):
            quest["shape"] = q["shape"]
        if q.get("size"):
            quest["size"] = Double(q["size"])

        quest["title"] = q["title"]
        lang[f"quest.{qid}.title"] = q["title"]
        if q.get("subtitle"):
            quest["subtitle"] = q["subtitle"]
            lang[f"quest.{qid}.quest_subtitle"] = q["subtitle"]
        if q.get("desc"):
            desc = q["desc"] if isinstance(q["desc"], list) else [q["desc"]]
            desc = [line.strip() for line in desc]
            quest["description"] = desc
            lang[f"quest.{qid}.quest_desc"] = desc

        tasks = q.get("tasks") or ["checkmark"]
        quest["tasks"] = [build_task(ctx, qpath, n, t, lang) for n, t in enumerate(tasks)]
        rewards = [build_reward(ctx, qpath, n, r) for n, r in enumerate(q.get("rewards", []))]
        rewards = [r for r in rewards if r]
        if rewards:
            quest["rewards"] = rewards
        chapter["quests"].append(quest)
    return chapter


# ---------------------------------------------------------------- main
def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--check", action="store_true", help="validate only, write nothing")
    args = ap.parse_args()

    ids = yaml.safe_load((SRC / "_ids.yaml").read_text()) or {}
    book = yaml.safe_load((SRC / "_book.yaml").read_text())
    chapter_files = sorted(p for p in SRC.glob("*.yaml") if not p.name.startswith("_"))
    chapters = [yaml.safe_load(p.read_text()) for p in chapter_files]
    ctx = Ctx(ids)

    # Collect every quest ID first so cross-chapter deps resolve in any order.
    quest_ids, seen = {}, set()
    for ch in chapters:
        for q in ch.get("quests", []):
            path = f"{ch['key']}/{q['key']}"
            if path in seen:
                ctx.errors.append(f"duplicate quest key {path}")
            seen.add(path)
            quest_ids[path] = make_id("quest", path)

    lang = {f"file.{FILE_ID}.title": book["title"]}
    group_ids, groups = {}, []
    for g in book.get("groups", []):
        gid = make_id("group", g["key"])
        group_ids[g["key"]] = gid
        groups.append({"id": gid, "title": g["title"]})
        lang[f"chapter_group.{gid}.title"] = g["title"]

    built = [build_chapter(ctx, ch, n, group_ids, quest_ids, lang) for n, ch in enumerate(chapters)]
    n_quests = sum(len(c["quests"]) for c in built)

    for e in ctx.errors:
        print(f"ERROR: {e}", file=sys.stderr)
    if ctx.unresolved:
        print(f"note: {len(ctx.unresolved)} unverified IDs became checkmark tasks "
              f"(fill them in tools/quests/_ids.yaml):\n  " + ", ".join(sorted(ctx.unresolved)))
    print(f"{len(built)} chapters, {n_quests} quests")
    if ctx.errors:
        return 1
    if args.check:
        return 0

    data = {
        "version": 13,
        "default_reward_team": False,
        "default_consume_items": False,
        "default_autoclaim_rewards": "disabled",
        "default_quest_shape": "circle",
        "default_quest_disable_jei": False,
        "emergency_items_cooldown": 300,
        "drop_loot_crates": False,
        "disable_gui": False,
        "grid_scale": Double(0.5),
        "pause_game": False,
        "lock_message": "",
        "progression_mode": "linear",
        "icon": stack(book.get("icon", "ftbquests:book")),
        "title": book["title"],
    }

    if OUT.exists():
        shutil.rmtree(OUT)
    (OUT / "chapters").mkdir(parents=True)
    (OUT / "lang").mkdir()
    (OUT / "data.snbt").write_text(snbt(data) + "\n")
    (OUT / "chapter_groups.snbt").write_text(snbt({"chapter_groups": groups}) + "\n")
    for c in built:
        (OUT / "chapters" / f"{c['filename']}.snbt").write_text(snbt(c) + "\n")
    (OUT / "lang" / "en_us.snbt").write_text(snbt(lang) + "\n")
    print(f"wrote {OUT.relative_to(ROOT)}")
    return 0


if __name__ == "__main__":
    sys.exit(main())

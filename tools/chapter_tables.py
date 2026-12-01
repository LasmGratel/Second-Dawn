#!/usr/bin/env python3
"""Regenerate quests-work/chapters/*.md (per-chapter quest tables) from quests-work/json/*.json.

    python3 -I tools/chapter_tables.py
"""
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent / "quests-work"


def objective(o):
    t = o["type"]
    if t == "item":
        return f"{o['item']} ×{o.get('count', 1)}" + (" (consumed)" if o.get("consume") else "")
    if t == "checkmark":
        return "checkmark"
    if t == "kill":
        return f"kill {o['entity']}"
    if t == "dimension":
        return f"visit {o['dimension']}"
    if t == "advancement":
        return f"advancement {o['advancement']}"
    return t


def reward(r):
    t = r["type"]
    if t == "item":
        return f"{r['item']} ×{r.get('count', 1)}"
    if t == "xp":
        return f"{r['amount']} XP"
    if t == "command":
        return f"`{r['command']}`"
    return t


def main():
    book = json.loads((ROOT / "json/book.json").read_text())
    n = 0
    for group in book["groups"]:
        for i, fname in enumerate(group["chapters"]):
            ch = json.loads((ROOT / "json" / fname).read_text())
            roots = [q for q in ch["quests"] if not q.get("dependencies")]
            entry = [q["key"] for q in roots if not q.get("start")]
            entry_txt = f"`{entry[0]}`" if entry else "none (independent starts only; no automatic link from the previous chapter)"
            lines = [f"# {ch['name']}", "", f"{group['title']} · {ch['description']}", "",
                     f"Kind: {ch.get('kind', 'progression')}. Entry: {entry_txt}. Generated from `json/{fname}` by "
                     f"`tools/chapter_tables.py`; edit the JSON, not this file.", "",
                     "| Key | Quest | Objectives | Depends on | Rewards |", "|---|---|---|---|---|"]
            for q in ch["quests"]:
                title = q["title"]
                if q.get("optional"):
                    title += " *(optional)*"
                if q.get("start"):
                    title += " **(independent start)**"
                objs = ", ".join(objective(o) for o in q.get("objectives", []))
                deps = ", ".join(q.get("dependencies", [])) or "—"
                rews = ", ".join(reward(r) for r in q.get("rewards", [])) or "—"
                lines.append(f"| `{q['key']}` | {title} | {objs} | {deps} | {rews} |")
            (ROOT / "chapters" / fname.replace(".json", ".md")).write_text("\n".join(lines) + "\n")
            n += 1
    print(f"wrote {n} chapter tables")


if __name__ == "__main__":
    main()

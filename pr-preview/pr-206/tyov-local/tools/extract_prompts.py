#!/usr/bin/env python3
"""Extract every prompt from your own copy of Thousand Year Old Vampire
(the itch.io text-only download) into data/prompts.json.

Usage:  python3 -I tools/extract_prompts.py PATH/TO/Thousand_Year_Old_Vampire_TextOnly.txt [OUT.json]

The output is a copy of the book's text: it is written to data/, which is
git-ignored. Never commit it.
"""
import json
import re
import sys
from pathlib import Path

ENTRY_KEY = re.compile(r"^(\d{1,3})([a-f])?\s*\.?\s*$")      # "1a", "74", "56c.", "114. "
LETTER_ITEM = re.compile(r"^([A-E])\.\s*(\S.*)$")             # "A. text", "C.The ..."
STRAY_KEY = re.compile(r"^(\d{1,3})([a-f])\.\s+\S")           # "4b. text" inside 4a
RULE = re.compile(r"^_{4,}\s*$")

TEGU_GROUPS = {"Memories", "Object", "Art", "Body", "Doom", "Weird Place",
               "Legend", "Marks and Weirdos", "Hunters"}

# Section headings, in book order: (exact line, section id)
HEADINGS = [
    ("Prompts", "main"),
    ("Appendix One", None),
    ("Alternative Prompts", "alternative"),
    ("Additional Prompts by Jessie Rainbow", "rainbow"),
    ("Additional Prompts by Elizabeth Bellisario and Amber Autumn Faebrooke", "faebrooke"),
    ("Alternate Starting Prompts", "starts"),
    ("Alternate Ending Prompt", "endings"),
    ("Additional Prompts by Jackson Tegu", "tegu"),
    ("Appendix Two", "stop"),
]

SET_INFO = {
    "main": "Thousand Year Old Vampire, prompts 1-80",
    "alternative": "Appendix One: Alternative Prompts (replace the same-numbered main prompt)",
    "rainbow": "Appendix One: Additional Prompts by Jessie Rainbow",
    "faebrooke": "Appendix One: Additional Prompts by Elizabeth Bellisario and Amber Autumn Faebrooke",
    "tegu": "Appendix One: Additional Prompts by Jackson Tegu",
}


def read_lines(path):
    text = Path(path).read_text(encoding="utf-8-sig")
    return [ln.rstrip() for ln in text.replace("\r\n", "\n").replace("\r", "\n").split("\n")]


def find_sections(lines):
    """Return [(section_id, start, end)] using the first match of each heading, in order."""
    marks, pos = [], 0
    # "Prompts" also opens many prose lines; it must be the line alone, after the rules.
    for heading, sid in HEADINGS:
        for i in range(pos, len(lines)):
            if lines[i].strip() == heading:
                marks.append((sid, i))
                pos = i + 1
                break
        else:
            raise SystemExit(f"Heading not found: {heading!r}. Is this the right file?")
    out = []
    for (sid, start), (_, end) in zip(marks, marks[1:]):
        if sid and sid != "stop":
            out.append((sid, start + 1, end))
    return out


def parse_numbered(lines, start, end, sid, notes):
    prompts = {}          # num -> {"num", "group", "entries": [...]}
    order = []
    cur = None
    group = None
    preface = []
    for i in range(start, end):
        raw = lines[i]
        s = raw.strip()
        if not s or RULE.match(s):
            continue
        if sid == "tegu" and s in TEGU_GROUPS:
            group, cur = s, None
            continue
        m = ENTRY_KEY.match(s)
        if m:
            num, letter = int(m.group(1)), m.group(2) or ""
            p = prompts.get(num)
            if p is None:
                p = prompts[num] = {"num": num, "group": group, "entries": []}
                order.append(num)
            cur = {"bookKey": f"{num}{letter}", "text": [], "line": i + 1}
            p["entries"].append(cur)
            continue
        if cur is None:
            preface.append(s)
            continue
        sm = STRAY_KEY.match(s)
        if sm and cur["bookKey"] != f"{sm.group(1)}{sm.group(2)}":
            notes.append(f"{sid} {cur['bookKey']}: dropped stray '{sm.group(1)}{sm.group(2)}.' "
                         f"line at {i + 1} (duplicate of the real heading)")
            continue
        cur["text"].append(s)

    result = []
    for num in order:
        p = prompts[num]
        letters = [e["bookKey"][len(str(num)):] for e in p["entries"]]
        want = [chr(ord("a") + k) for k in range(len(letters))] if len(letters) > 1 else letters
        if letters != want:
            notes.append(f"{sid} {num}: book labels {letters} relabelled {want} in book order")
        entries = []
        for e, letter in zip(p["entries"], want):
            if not e["text"]:
                notes.append(f"{sid} {e['bookKey']}: empty entry (line {e['line']})")
            entries.append({
                "key": f"{num}{letter}",
                "bookKey": e["bookKey"],
                "text": "\n".join(e["text"]),
                "gameOver": "The game is over." in " ".join(e["text"]),
            })
        result.append({"num": num, "group": p["group"], "entries": entries})
    return result, preface


def parse_letters(lines, start, end, sid):
    """Lettered items (A-E) up to the first numbered key; returns items and where it stopped."""
    items, cur = [], None
    i = start
    while i < end:
        s = lines[i].strip()
        if ENTRY_KEY.match(s):
            break
        m = LETTER_ITEM.match(s)
        if m:
            cur = {"key": m.group(1), "text": [m.group(2)]}
            items.append(cur)
        elif s and not RULE.match(s) and cur is not None:
            cur["text"].append(s)
        i += 1
    for it in items:
        it["text"] = "\n".join(it["text"])
        it["gameOver"] = "The game is over." in it["text"]
    return items, i


def extract(path):
    lines = read_lines(path)
    notes = []
    sets, starts, endings = {}, [], []
    for sid, start, end in find_sections(lines):
        if sid == "starts":
            starts, stop = parse_letters(lines, start, end, sid)
            # Faebrooke's numbered prompts continue after the starting prompts.
            more, _ = parse_numbered(lines, stop, end, "faebrooke", notes)
            sets["faebrooke"]["prompts"].extend(more)
            continue
        if sid == "endings":
            endings, _ = parse_letters(lines, start, end, sid)
            continue
        prompts, preface = parse_numbered(lines, start, end, sid, notes)
        sets[sid] = {"id": sid, "title": SET_INFO[sid], "intro": "\n".join(preface),
                     "prompts": prompts}
    return {"source": Path(path).name, "sets": sets, "starts": starts,
            "endings": endings, "notes": notes}


def check(book):
    """Fail loudly if the structure doesn't match what we expect from the book."""
    s = book["sets"]
    main = s["main"]["prompts"]
    errs = []
    if [p["num"] for p in main] != list(range(1, 81)):
        errs.append("main prompts are not exactly 1-80")
    for p in main:
        want = 3 if p["num"] <= 71 else 1
        if len(p["entries"]) != want:
            errs.append(f"main {p['num']} has {len(p['entries'])} entries, expected {want}")
    n_main = sum(len(p["entries"]) for p in main)
    if n_main != 222:
        errs.append(f"main has {n_main} entries, expected 222")
    alt = [p["num"] for p in s["alternative"]["prompts"]]
    if alt != list(range(1, 41)):
        errs.append("alternative prompts are not exactly 1-40")
    teg = [p["num"] for p in s["tegu"]["prompts"]]
    if teg[0] != 74 or teg[-1] != 135 or len(teg) != 62:
        errs.append(f"tegu prompts run {teg[0]}-{teg[-1]} ({len(teg)}), expected 74-135")
    fae = [p["num"] for p in s["faebrooke"]["prompts"]]
    if fae[-1] != 74:
        errs.append(f"faebrooke prompts end at {fae[-1]}, expected 74")
    if [x["key"] for x in book["starts"]] != list("ABCDE"):
        errs.append("alternate starts are not A-E")
    if [x["key"] for x in book["endings"]] != list("ABCDE"):
        errs.append("alternate endings are not A-E")
    for sid, st in s.items():
        for p in st["prompts"]:
            for e in p["entries"]:
                if not e["text"]:
                    errs.append(f"{sid} {e['key']} is empty")
    return errs


def summary(book):
    out = []
    for sid, st in book["sets"].items():
        ps = st["prompts"]
        n = sum(len(p["entries"]) for p in ps)
        over = [e["key"] for p in ps for e in p["entries"] if e["gameOver"]]
        out.append(f"{sid:12} prompts {ps[0]['num']}-{ps[-1]['num']} ({len(ps)}), "
                   f"{n} entries; game over at: {', '.join(over) or '-'}")
    out.append(f"{'starts':12} {', '.join(x['key'] for x in book['starts'])}")
    out.append(f"{'endings':12} {', '.join(x['key'] for x in book['endings'])}; "
               f"game over in: {', '.join(x['key'] for x in book['endings'] if x['gameOver']) or '-'}")
    return "\n".join(out)


def main():
    if len(sys.argv) < 2:
        raise SystemExit(__doc__)
    src = sys.argv[1]
    dst = Path(sys.argv[2] if len(sys.argv) > 2 else Path(__file__).resolve().parent.parent / "data" / "prompts.json")
    book = extract(src)
    print(summary(book))
    for n in book["notes"]:
        print("note:", n)
    errs = check(book)
    for e in errs:
        print("ERROR:", e)
    dst.parent.mkdir(parents=True, exist_ok=True)
    dst.write_text(json.dumps(book, ensure_ascii=False, indent=1), encoding="utf-8")
    print(f"wrote {dst}")
    sys.exit(1 if errs else 0)


if __name__ == "__main__":
    main()

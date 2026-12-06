#!/usr/bin/env python3
"""Build the app's book data from your own downloaded copy of Thousand Year Old Vampire.

    python3 tools/build_book.py [--from DIR] [--art PDF] [--txt TXT] [--dpi N] [--force]

It looks in ~/Downloads (and one folder level below it) unless --from is given, then:
  1. extracts every prompt from the text-only file (tools/extract_prompts.py),
  2. inspects every TYOV PDF it finds (pages, text layer, art pages) -> data/inspect.txt,
  3. maps each prompt entry to its page(s) in the art PDF by matching text,
  4. renders every page of the art PDF to data/pages/pNNNN.jpg.

Everything goes to data/, which is git-ignored. Nothing leaves your computer.
"""
import argparse
import hashlib
import json
import re
import sys
import time
import unicodedata
from pathlib import Path

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent
DATA = ROOT / "data"
sys.path.insert(0, str(HERE))
import extract_prompts  # noqa: E402

try:
    import pymupdf as fitz
except ImportError:  # older releases only ship the "fitz" name
    try:
        import fitz
    except ImportError:
        raise SystemExit("PyMuPDF is missing. Run start.py (it installs it), or: pip install pymupdf")

NAME_HINTS = ("thousand", "tyov", "vampire")


# ---------------------------------------------------------------- finding files
def candidates(dirs):
    seen, out = set(), []
    for d in dirs:
        d = Path(d).expanduser()
        if not d.is_dir():
            continue
        for p in list(d.glob("*")) + list(d.glob("*/*")):
            if p.is_file() and p.suffix.lower() in (".pdf", ".txt"):
                n = p.name.lower().replace("_", " ")
                if any(h in n for h in NAME_HINTS) and p.resolve() not in seen:
                    seen.add(p.resolve())
                    out.append(p)
    return out


def pick_text(files, explicit):
    if explicit:
        return Path(explicit).expanduser()
    txts = [p for p in files if p.suffix.lower() == ".txt"]
    # prefer the official name, then the newest
    txts.sort(key=lambda p: ("textonly" not in p.name.lower().replace("_", ""), -p.stat().st_mtime))
    return txts[0] if txts else None


# ---------------------------------------------------------------- text matching
def norm(s):
    """Letters and digits only, lower case: robust to line breaks, hyphenation, ligatures, quotes."""
    s = unicodedata.normalize("NFKD", s)
    s = s.replace("­", "")
    return re.sub(r"[^a-z0-9]", "", s.lower())


def page_texts(doc):
    return [norm(page.get_text("text")) for page in doc]


def all_entries(book):
    """Yield (mapkey, text) in book order. mapkey looks like 'main:12b', 'start:A', 'end:C'."""
    for sid, st in book["sets"].items():
        for p in st["prompts"]:
            for e in p["entries"]:
                yield f"{sid}:{e['key']}", e["text"]
    for s in book["starts"]:
        yield f"start:{s['key']}", s["text"]
    for s in book["endings"]:
        yield f"end:{s['key']}", s["text"]


def find_pages(needle, texts):
    return [i for i, t in enumerate(texts) if needle and needle in t]


def map_pages(book, texts):
    """Return {mapkey: {"pages": [...], "how": "text"|"guess"}} using a monotonic book-order preference."""
    result, last = {}, 0
    order = list(all_entries(book))
    for key, text in order:
        n = norm(text)
        head = n[:60]
        tail = n[-60:]
        pages = find_pages(head, texts)
        if not pages and len(n) > 30:
            pages = find_pages(n[:30], texts)  # shorter needle in case of a page/column break
        k = 30
        while not pages and k + 25 <= len(n):
            pages = find_pages(n[k:k + 25], texts)  # small wording differences between txt and PDF
            k += 25
        if not pages:
            result[key] = None
            continue
        forward = [p for p in pages if p >= last]
        first = (forward or pages)[0]
        found = [first]
        # entry continues onto the next page?
        if tail and tail not in texts[first]:
            nxt = [p for p in find_pages(tail, texts) if p > first]
            if nxt and nxt[0] - first <= 2:
                found = list(range(first, nxt[0] + 1))
        last = first
        result[key] = {"pages": found, "how": "text"}
    # fill gaps by interpolating between matched neighbours
    keys = [k for k, _ in order]
    for i, k in enumerate(keys):
        if result[k] is not None:
            continue
        prev = next((result[keys[j]]["pages"][-1] for j in range(i - 1, -1, -1)
                     if result[keys[j]] and result[keys[j]]["how"] == "text"), 0)
        result[k] = {"pages": [prev], "how": "guess"}
    return result


# ---------------------------------------------------------------- repairs from the PDF
def clean_block(t):
    t = t.replace("­", "").replace("�", "'")
    t = re.sub(r"-\n(?=[a-z])", "", t)
    return re.sub(r"\s+", " ", t).strip()


def repair_duplicates(book, doc, texts, notes):
    """An entry whose text repeats an earlier entry of the same prompt is a slip in the text file.
    Take the real text from the PDF: the block on that prompt's page that no other entry accounts for."""
    known = [norm(t) for _, t in all_entries(book)]
    for sid, st in book["sets"].items():
        for p in st["prompts"]:
            es = p["entries"]
            for j, e in enumerate(es):
                if not any(norm(e["text"]) == norm(o["text"]) for o in es[:j]):
                    continue
                pages = sorted({k for o in es for k in find_pages(norm(o["text"])[:60], texts)})
                found = []
                for k in pages:
                    for b in doc[k].get_text("blocks"):
                        t = clean_block(b[4])
                        n = norm(t)
                        if len(n) < 40 or any(n in x or x in n for x in known if x):
                            continue
                        found.append(t)
                if len(found) == 1:
                    notes.append(f"{sid} {e['key']}: the text file repeats an earlier entry; used the PDF's text instead")
                    e["text"] = found[0]
                    e["gameOver"] = "The game is over." in found[0]
                    e["fromPdf"] = True
                    known.append(norm(found[0]))
                else:
                    notes.append(f"{sid} {e['key']}: repeats an earlier entry and the PDF didn't settle it ({len(found)} candidates)")


# ---------------------------------------------------------------- rules pages
# Section titles of the rules (before the prompts). Only titles live here: each section's
# page is found by matching the first line under that title in your text file to the PDF.
RULE_SECTIONS = ["Your Vampire", "Memories", "Diary", "Skills", "Resources", "Characters", "Marks",
                 "What is a Vampire?", "Vampire Creation", "Playing the Game", "The Game Ends...",
                 "Two Styles of Play", "Answering Prompts", "The Passage of Time", "The Prompts"]


def map_rules(txt, texts, first_prompt_page):
    lines = extract_prompts.read_lines(txt)
    heads = [("Introduction", next(k for k, ln in enumerate(lines) if len(ln) > 100) - 1)]
    for title in RULE_SECTIONS:
        i = next((k for k, ln in enumerate(lines) if ln.strip() == title), None)
        if i is not None:
            heads.append((title, i))
    sections, lo = [], 0
    for title, i in heads:
        body = next((ln for ln in lines[i + 1:] if ln.strip()), "")
        needle = norm(body)[:40]
        hits = [k for k in range(lo, first_prompt_page) if needle and needle in texts[k]]
        if not hits:
            hits = [k for k in range(lo, first_prompt_page) if norm(title) in texts[k]]
        if hits:
            lo = hits[0]
            sections.append({"title": title.rstrip("."), "page": hits[0] + 1})
    start = sections[0]["page"] if sections else 1
    return {"start": start, "end": first_prompt_page, "sections": sections}


# ---------------------------------------------------------------- inspecting
def inspect_pdf(path):
    doc = fitz.open(path)
    pages = []
    for i, page in enumerate(doc):
        txt = page.get_text("text")
        area = abs(page.rect)
        cover = 0.0
        try:
            for info in page.get_image_info():
                r = fitz.Rect(info["bbox"]) & page.rect
                cover += abs(r)
        except Exception:
            pass
        pages.append({
            "page": i + 1,
            "chars": len(txt.strip()),
            "imageCover": round(min(cover / area, 1.0), 2) if area else 0,
            "firstLine": next((ln.strip() for ln in txt.splitlines() if ln.strip()), "")[:40],
        })
    info = {
        "file": str(path), "bytes": path.stat().st_size, "pages": len(doc),
        "pagesWithText": sum(1 for p in pages if p["chars"] > 20),
        "size": [round(doc[0].rect.width), round(doc[0].rect.height)] if len(doc) else None,
        "perPage": pages,
    }
    doc.close()
    return info


def is_art_page(p):
    return p["chars"] < 40 and p["imageCover"] >= 0.5


def describe(info, mapping=None):
    lines = [f"{Path(info['file']).name}", f"  {info['bytes'] / 1e6:.1f} MB, {info['pages']} pages, "
             f"{info['pagesWithText']} with a text layer, page size {info['size']} pt"]
    if info["pagesWithText"] == 0:
        lines.append("  No extractable text: the text is part of the images.")
    art = [p["page"] for p in info["perPage"] if is_art_page(p)]
    lines.append(f"  Full-art pages (no text, mostly image): {compress(art) or 'none'}")
    if mapping:
        by_set = {}
        for k, v in mapping.items():
            sid = k.split(":")[0]
            pg = [p + 1 for p in v["pages"]]
            by_set.setdefault(sid, []).append((k.split(":")[1], pg, v["how"]))
        for sid, items in by_set.items():
            ps = sorted({p for _, pg, _ in items for p in pg})
            guessed = [k for k, _, how in items if how != "text"]
            lines.append(f"  {sid:12} on pages {compress(ps)}"
                         + (f"; NOT matched by text (guessed): {', '.join(guessed)}" if guessed else ""))
    return "\n".join(lines)


def compress(nums):
    nums = sorted(set(nums))
    out, i = [], 0
    while i < len(nums):
        j = i
        while j + 1 < len(nums) and nums[j + 1] == nums[j] + 1:
            j += 1
        out.append(str(nums[i]) if i == j else f"{nums[i]}-{nums[j]}")
        i = j + 1
    return ", ".join(out)


# ---------------------------------------------------------------- rendering
def fingerprint(path):
    st = path.stat()
    return hashlib.sha1(f"{path.name}:{st.st_size}:{int(st.st_mtime)}".encode()).hexdigest()[:16]


def render(path, dpi, force):
    out = DATA / "pages"
    out.mkdir(parents=True, exist_ok=True)
    stamp = out / "source.json"
    fp = {"fingerprint": fingerprint(path), "dpi": dpi}
    doc = fitz.open(path)
    if not force and stamp.exists() and json.loads(stamp.read_text()) == fp \
            and all((out / f"p{i + 1:04d}.jpg").exists() for i in range(len(doc))):
        print(f"Page images are up to date ({len(doc)} pages).")
        return len(doc)
    for f in out.glob("p*.jpg"):
        f.unlink()
    t = time.time()
    zoom = dpi / 72
    for i, page in enumerate(doc):
        pix = page.get_pixmap(matrix=fitz.Matrix(zoom, zoom), alpha=False)
        (out / f"p{i + 1:04d}.jpg").write_bytes(pix.tobytes("jpeg", jpg_quality=85))
        if (i + 1) % 20 == 0 or i + 1 == len(doc):
            print(f"  rendered {i + 1}/{len(doc)} pages ({time.time() - t:.0f}s)", flush=True)
    stamp.write_text(json.dumps(fp))
    return len(doc)


# ---------------------------------------------------------------- main
def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--from", dest="dirs", action="append", help="folder to search (default ~/Downloads)")
    ap.add_argument("--txt", help="the text-only file")
    ap.add_argument("--art", help="the full art-layout PDF (default: the single pages PDF, else the largest)")
    ap.add_argument("--dpi", type=int, default=170, help="page image resolution (default 170)")
    ap.add_argument("--force", action="store_true", help="re-render page images even if up to date")
    ap.add_argument("--inspect-only", action="store_true", help="report on the files and stop")
    a = ap.parse_args()

    dirs = a.dirs or ["~/Downloads", ROOT / "book"]
    files = candidates(dirs)
    if a.txt:
        files.append(Path(a.txt).expanduser())
    if a.art:
        files.append(Path(a.art).expanduser())
    print("Found:")
    for f in files:
        print(f"  {f}  ({f.stat().st_size / 1e6:.1f} MB)")

    txt = pick_text(files, a.txt)
    if not txt:
        raise SystemExit("Couldn't find Thousand_Year_Old_Vampire_TextOnly.txt. Use --from DIR or --txt FILE.")
    pdfs = [p for p in files if p.suffix.lower() == ".pdf"]
    if a.art:
        art = Path(a.art).expanduser()
    else:
        # single pages read best beside the journal, so prefer that layout, then the largest
        art = max(pdfs, key=lambda p: ("single" in p.name.lower(), p.stat().st_size)) if pdfs else None

    DATA.mkdir(exist_ok=True)
    print(f"\nPrompts from: {txt.name}")
    book = extract_prompts.extract(txt)
    print(extract_prompts.summary(book))
    errs = extract_prompts.check(book)
    for e in errs:
        print("WARNING:", e)

    report = ["TYOV local data build", time.strftime("%Y-%m-%d %H:%M"), ""]
    infos = {}
    for p in sorted(set(pdfs), key=lambda p: p.stat().st_size):
        infos[str(p)] = inspect_pdf(p)

    mapping, meta, rules = {}, None, None
    if art:
        doc = fitz.open(art)
        texts = page_texts(doc)
        fixes = []
        repair_duplicates(book, doc, texts, fixes)
        doc.close()
        for f in fixes:
            print("FIXED:", f)
        report.extend(["Fixes to the text file:"] + [f"  {f}" for f in fixes] + [""] if fixes else [])
        mapping = map_pages(book, texts)
        first = mapping.get("main:1a", {}).get("pages", [0])[0]
        rules = map_rules(txt, texts, first) if first else None
        meta = infos.get(str(art)) or inspect_pdf(art)
    for p, info in infos.items():
        report.append(("ART PDF (used for pages): " if art and p == str(art) else "PDF: ")
                      + describe(info, mapping if art and p == str(art) else None))
        report.append("")
    if not art:
        report.append("No PDF found: the app will run without page art.")
    report_text = "\n".join(report)
    (DATA / "inspect.txt").write_text(report_text, encoding="utf-8")
    if meta:
        (DATA / "inspect.json").write_text(json.dumps(infos, indent=1), encoding="utf-8")
    print("\n" + report_text)
    if a.inspect_only:
        return

    pages = 0
    if art:
        print(f"Rendering {art.name} at {a.dpi} dpi into data/pages ...")
        pages = render(art, a.dpi, a.force)

    out = {
        "built": time.strftime("%Y-%m-%dT%H:%M:%S"),
        "text": txt.name,
        "art": {
            "file": art.name if art else None,
            "pages": pages,
            "size": meta["size"] if meta else None,
            "artPages": [p["page"] for p in meta["perPage"] if is_art_page(p)] if meta else [],
            "hasText": bool(meta and meta["pagesWithText"]),
        },
        # page numbers are 1-based in the app
        "rules": rules,
        "pageMap": {k: {"pages": [p + 1 for p in v["pages"]], "how": v["how"]} for k, v in mapping.items()},
        "book": book,
    }
    (DATA / "book.json").write_text(json.dumps(out, ensure_ascii=False), encoding="utf-8")
    matched = sum(1 for v in mapping.values() if v["how"] == "text")
    print(f"\nWrote data/book.json: {len(mapping)} entries, {matched} matched to pages by text.")


if __name__ == "__main__":
    main()

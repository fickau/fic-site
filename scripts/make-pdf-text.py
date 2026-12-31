#!/usr/bin/env python3
"""نص صفحات ملفات PDF سطرًا سطرًا بمكانه، فوق صور القارئ، فيقدر الزائر يحدد الكلام وينسخه ويبحث فيه (ملاحظة عبدالرحمن، 31 ديسمبر).

التشغيل من جذر المشروع بعد make-pdf-pages.py، ثم رفع الملفات الناتجة مع التعديل:
    python3 -I scripts/make-pdf-text.py
يحتاج: pip install pdfplumber pypdfium2 Pillow. بناء Cloudflare لا يشغّله، ولذلك يُحفظ النص في المستودع.
الناتج text.json جنب manifest.json: لكل صفحة قائمة أسطر [يسار، أعلى، عرض، ارتفاع] بالنسبة المئوية من الصفحة، ثم النص، ثم 1 لو كان عريضًا.
"""
import hashlib
import json
import logging
import re
import runpy
import unicodedata
from pathlib import Path

import pdfplumber

logging.getLogger("pdfminer").setLevel(logging.ERROR)
LTR = re.compile(r"[0-9A-Za-z\u0660-\u0669%$&@/+]")
MARK = lambda t: bool(t) and all(unicodedata.combining(c) for c in t)
PAIR = str.maketrans("()[]{}«»<>", ")(][}{»«><")


def clean(t):
    t = unicodedata.normalize("NFKC", t) if any("\ufb50" <= c <= "\ufefc" for c in t) else t
    t = re.sub("[\u200b-\u200f\u202a-\u202e\u2066-\u2069\x00\ufffd]", "", t).replace("\xa0", " ")
    return t.strip() if MARK(t.strip()) else t


def order(units):
    """من ترتيب العين (يمين إلى يسار) إلى ترتيب الكتابة: الأرقام والكلام اللاتيني يرجع من اليسار."""
    rtl = any("\u0590" < c < "\u08ff" for u in units for c in u)
    if not rtl:
        return "".join(reversed(units))
    units = [u.translate(PAIR) for u in units]  # القوس في سطر عربي ينعكس
    ltr = lambda u: bool(LTR.match(u[:1]))
    latin = lambda u: bool(re.match("[A-Za-z]", u))
    out, i = [], 0
    while i < len(units):
        if not ltr(units[i]):
            out.append(units[i]); i += 1; continue
        j = i  # آخر حرف في المقطع. يمتد عبر فاصل داخل الرقم (1.5)، أو عبر مسافات لو بعدها كلمة لاتينية (IFRS 17)
        while True:
            k = j + 1
            while k < len(units) and not ltr(units[k]) and not any("\u0590" < c < "\u08ff" for c in units[k]):
                k += 1
            if k >= len(units) or not ltr(units[k]):
                break
            gap, e = units[j + 1:k], k
            while e < len(units) and ltr(units[e]):
                e += 1
            if gap and not (len(gap) == 1 and gap[0] in ".,:'-") and not any(map(latin, units[k:e])):
                break
            j = k
        out += reversed(units[i:j + 1]); i = j + 1
    return "".join(out)


def lines(page):
    W, H = page.width, page.height
    chars = []
    for c in page.chars:
        t = clean(c["text"])
        if t:
            chars.append({**c, "t": t})
    base = [c for c in chars if not MARK(c["t"])]
    marks = [c for c in chars if MARK(c["t"])]
    base.sort(key=lambda c: c["bottom"])
    rows = []
    for c in base:
        for r in reversed(rows[-6:]):
            if abs(r["b"] - c["bottom"]) < 0.28 * min(r["s"], c["size"]) + .6:
                r["c"].append(c); break
        else:
            rows.append({"b": c["bottom"], "s": c["size"], "c": [c]})
    out = []
    for r in rows:
        cs = sorted(r["c"], key=lambda c: -(c["x0"] + c["x1"]) / 2)
        seg = [[cs[0]]]
        for c in cs[1:]:
            p = seg[-1][-1]
            if p["x0"] - c["x1"] > 1.15 * max(p["size"], c["size"]):
                seg.append([c])
            else:
                seg[-1].append(c)
        for s in seg:
            if not "".join(c["t"] for c in s).strip():
                continue
            for m in marks:  # الحركة ترجع على حرفها
                mx = (m["x0"] + m["x1"]) / 2
                if abs(m["bottom"] - s[0]["bottom"]) < 1.2 * m["size"] and min(c["x0"] for c in s) - 1 <= mx <= max(c["x1"] for c in s) + 1 and not m.get("used"):
                    near = min((c for c in s if c["t"].strip()), key=lambda c: 0 if c["x0"] - .1 <= mx <= c["x1"] + .1 else abs((c["x0"] + c["x1"]) / 2 - mx) + 1)
                    near.setdefault("m", []).append(m["t"]); m["used"] = True
            units, prev = [], None
            for c in s:
                t = c["t"]
                if prev is not None and prev["x0"] - c["x1"] > .16 * c["size"] and units[-1] != " " and t != " ":
                    units.append(" ")
                units.append(t + "".join(c.get("m", []))); prev = c
            text = re.sub(r"\s+", " ", order(units)).strip()
            if not re.search(r"\w", text):
                continue
            x0, x1 = min(c["x0"] for c in s), max(c["x1"] for c in s)
            top, bot = min(c["top"] for c in s), max(c["bottom"] for c in s)
            bold = sum("Bold" in c["fontname"] for c in s) * 2 > len(s)
            out.append([round(x0 / W * 100, 2), round(top / H * 100, 2), round((x1 - x0) / W * 100, 2), round((bot - top) / H * 100, 2), text] + ([1] if bold else []))
    return out


def pages(source):
    with pdfplumber.open(source) as doc:
        return [lines(p) for p in doc.pages]


if __name__ == "__main__":
    here = Path(__file__).resolve().parent
    for pdf, folder in runpy.run_path(str(here / "make-pdf-pages.py"))["entries"]():
        source = here.parent / "public" / pdf.lstrip("/")
        text = {"hash": hashlib.sha256(source.read_bytes()).hexdigest(), "pages": pages(source)}
        (folder / "text.json").write_text(json.dumps(text, ensure_ascii=False, separators=(",", ":")) + "\n", encoding="utf-8")
        print(folder.relative_to(here.parent), sum(map(len, text["pages"])))

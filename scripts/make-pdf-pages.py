#!/usr/bin/env python3
"""صفحات ملفات PDF كصور (WebP) لقارئ الموقع (src/components/Reader.astro).

التشغيل من جذر المشروع بعد إضافة ملف PDF أو استبداله، ثم رفع الصور الناتجة مع التعديل:
    python3 -I scripts/make-pdf-pages.py          (يتخطى الملفات التي لم تتغيّر)
    python3 -I scripts/make-pdf-pages.py --force  (يعيد كل الصور)
يحتاج: pip install pypdfium2 Pillow. بناء Cloudflare لا يشغّله (Node فقط)، ولذلك تُحفظ الصور في المستودع.
المصدر: خانة pdf في src/content/articles/*.yaml و src/content/newsletter/*.yaml.
الناتج: public/files/articles/<slug>/pages/ و public/newsletter/<issue>/pages/ ومعها manifest.json.
"""
import hashlib
import json
import re
import sys
from pathlib import Path

import pypdfium2 as pdfium

ROOT = Path(__file__).resolve().parent.parent
PUBLIC = ROOT / "public"
WIDTH, QUALITY, LIMIT = 1400, 72, 150 * 1024


def field(text, name):
    """قيمة خانة في أعلى ملف YAML (سطر واحد)."""
    m = re.search(rf"^{name}:[ \t]*(.+?)[ \t]*$", text, re.M)
    value = m.group(1).strip("\"'") if m else ""
    return "" if value in ("null", "~") else value


def entries():
    for f in sorted((ROOT / "src/content/articles").glob("*.yaml")):
        pdf = field(f.read_text(encoding="utf-8"), "pdf")
        if pdf:
            yield pdf, PUBLIC / "files/articles" / f.stem / "pages"
    for f in sorted((ROOT / "src/content/newsletter").glob("*.yaml")):
        text = f.read_text(encoding="utf-8")
        pdf = field(text, "pdf")
        if pdf:
            yield pdf, PUBLIC / "newsletter" / (field(text, "issue") or f.stem) / "pages"


def render(source, out, digest):
    out.mkdir(parents=True, exist_ok=True)
    doc, pages = pdfium.PdfDocument(source), []
    for i in range(len(doc)):
        page = doc[i]
        image = page.render(scale=WIDTH / page.get_size()[0]).to_pil().convert("RGB")
        name, quality = f"p{i + 1:02d}.webp", QUALITY
        while True:  # الصفحات المزدحمة بالصور تنزل جودتها قليلًا حتى تبقى خفيفة
            image.save(out / name, "WEBP", quality=quality, method=6)
            if (out / name).stat().st_size <= LIMIT or quality <= 52:
                break
            quality -= 10
        pages.append({"file": name, "width": image.width, "height": image.height})
    for old in out.glob("p*.webp"):  # ملف أقصر من السابق: نحذف الصفحات الزائدة
        if old.name not in {p["file"] for p in pages}:
            old.unlink()
    manifest = {"hash": digest, "count": len(pages), "pages": pages}
    (out / "manifest.json").write_text(json.dumps(manifest, indent=1) + "\n", encoding="utf-8")
    return sum((out / p["file"]).stat().st_size for p in pages), len(pages)


def main():
    force, failed = "--force" in sys.argv, False
    for pdf, out in entries():
        source = PUBLIC / pdf.lstrip("/")
        if not source.is_file():
            print(f"✗ الملف غير موجود: {pdf}")
            failed = True
            continue
        digest = hashlib.sha256(source.read_bytes()).hexdigest()
        try:
            old = json.loads((out / "manifest.json").read_text(encoding="utf-8"))
        except (OSError, ValueError):
            old = {}
        if not force and old.get("hash") == digest and all((out / p["file"]).is_file() for p in old.get("pages", [])):
            print(f"= {pdf}: لم يتغيّر ({old['count']} صفحة)")
            continue
        size, count = render(source, out, digest)
        print(f"+ {pdf}: {count} صفحة، {size // 1024} KB")
    sys.exit(1 if failed else 0)


if __name__ == "__main__":
    main()

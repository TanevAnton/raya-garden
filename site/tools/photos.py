#!/usr/bin/env python3
"""Turns the original photographs into the web sizes the site serves.

    python3 site/tools/photos.py <folder with the originals> [ID ...]

For every photograph three WebP files are written to site/static/photos/:

    <ID>-s.webp   up to  660 px wide   cards, thumbnails, slow connections
    <ID>-m.webp   up to 1080 px wide   full-width on a phone
    <ID>-l.webp   up to 1750 px wide   full-width on a computer, the viewer

A size that would only repeat the next smaller one is not written; the build
reads the real widths from the files, so nothing has to be kept in step by
hand. The originals stay outside the repository. To replace a photograph, run
the script with the new original under the same ID: the build gives the file a
new address, so returning guests see it at once.
"""
import os
import sys
from PIL import Image, ImageOps

SIZES = (("s", 660, 74), ("m", 1080, 74), ("l", 1750, 78))
HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, "..", "static", "photos")


def main(source, only):
    os.makedirs(OUT, exist_ok=True)
    total = 0
    for name in sorted(os.listdir(source)):
        ident, ext = os.path.splitext(name)
        if ext.lower() not in (".jpg", ".jpeg", ".webp", ".png"):
            continue
        if not (len(ident) == 3 and ident[0].isupper() and ident[1:].isdigit()):
            continue
        if only and ident not in only:
            continue
        image = ImageOps.exif_transpose(Image.open(os.path.join(source, name))).convert("RGB")
        previous = 0
        for suffix, width, quality in SIZES:
            target = os.path.join(OUT, f"{ident}-{suffix}.webp")
            w = min(width, image.width)
            if previous and w < previous * 1.15:
                if os.path.exists(target):
                    os.remove(target)
                continue
            previous = w
            h = round(image.height * w / image.width)
            out = image if w == image.width else image.resize((w, h), Image.LANCZOS)
            out.save(target, "WEBP", quality=quality, method=6)
            total += os.path.getsize(target)
    print(f"{total // 1024} KB in {os.path.normpath(OUT)}")


if __name__ == "__main__":
    if len(sys.argv) < 2:
        sys.exit(__doc__)
    main(sys.argv[1], set(sys.argv[2:]))

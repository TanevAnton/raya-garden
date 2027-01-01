#!/usr/bin/env python3
"""Cuts the 1200 x 630 pictures shown when a page is shared (Facebook, Viber).

    python3 site/tools/share.py <folder with the original photographs>

JPEG on purpose: some messengers do not show WebP in a link preview.
"""
import os
import sys
from PIL import Image

CARDS = {  # page: (photograph, vertical centre of the cut, 0 top .. 1 bottom)
    "home": ("H03", 0.62),
    "hotel": ("H01", 0.45),
    "restaurant": ("N18", 0.55),
    "events": ("A55", 0.62),
    "wedding": ("E28", 0.62),
    "corporate": ("N54", 0.6),
    "winery": ("V54", 0.5),
    "park": ("P34", 0.6),
}
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "static", "share")


def main(source):
    os.makedirs(OUT, exist_ok=True)
    for page, (ident, centre) in CARDS.items():
        name = next(n for n in (ident + ".jpg", ident + ".webp") if os.path.exists(os.path.join(source, n)))
        image = Image.open(os.path.join(source, name)).convert("RGB")
        height = round(image.width * 630 / 1200)
        top = max(0, min(image.height - height, round(image.height * centre - height / 2)))
        cut = image.crop((0, top, image.width, top + height)).resize((1200, 630), Image.LANCZOS)
        cut.save(os.path.join(OUT, page + ".jpg"), quality=82, optimize=True, progressive=True)


if __name__ == "__main__":
    if len(sys.argv) != 2:
        sys.exit(__doc__)
    main(sys.argv[1])

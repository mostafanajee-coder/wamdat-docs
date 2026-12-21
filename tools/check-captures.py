"""Check that the W4 captures are linked and accessible in both guides."""
from html.parser import HTMLParser
from pathlib import Path
import re
import sys

root = Path(__file__).resolve().parents[1]
assets = {p.name for p in (root / "assets/w4").glob("*.webp")}
seen = set()
errors = []


class CaptureParser(HTMLParser):
    def __init__(self, lang):
        super().__init__()
        self.lang = lang

    def handle_starttag(self, tag, attrs):
        values = dict(attrs)
        for attr in ("src", "srcset", "href"):
            url = values.get(attr, "")
            if not url.startswith("../assets/w4/"):
                continue
            name = url.rsplit("/", 1)[-1]
            seen.add(name)
            if name not in assets:
                errors.append(f"{self.lang}: missing {name}")
            if not re.search(rf"-{self.lang}-(desktop|mobile)\.webp$", name):
                errors.append(f"{self.lang}: wrong language for {name}")
            if tag == "img" and not all(values.get(k) for k in ("alt", "width", "height")):
                errors.append(f"{self.lang}: missing image description or dimensions for {name}")


for lang in ("ar", "en"):
    parser = CaptureParser(lang)
    parser.feed((root / lang / "index.html").read_text(encoding="utf-8"))
if assets - seen:
    errors.append("Unreferenced captures: " + ", ".join(sorted(assets - seen)))
if not assets:
    errors.append("No W4 captures found")
if errors:
    sys.exit("\n".join(errors))
print(f"{len(assets)} W4 captures linked in Arabic and English guides")

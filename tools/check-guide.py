"""Run python3 tools/check-guide.py /path/to/theme/twilight.json before release."""
from pathlib import Path
import json
import re
import sys

root = Path(__file__).resolve().parents[1]
manifest = json.loads(Path(sys.argv[1]).read_text(encoding="utf-8-sig"))
components = manifest["components"]
settings = {item["id"] for item in manifest["settings"] if not item["id"].startswith("static")}
errors = []
for lang in ("ar", "en"):
    guide = (root / lang / "index.html").read_text(encoding="utf-8")
    home = guide.split('id="homepage-components"', 1)[-1].split("</section>", 1)[0]
    ids = re.findall(r' id="([^"]+)"', guide)
    if len(ids) != len(set(ids)):
        errors.append(f"{lang}: duplicate IDs")
    for link in re.findall(r'(?:href|src|srcset)="([^"]+)"', guide):
        if link.startswith("#"):
            if link[1:] not in ids:
                errors.append(f"{lang}: broken anchor {link}")
        elif ":" not in link and not (root / lang / link.split("#")[0]).is_file():
            errors.append(f"{lang}: missing file {link}")
    expected = [c["path"].split(".", 1)[1] for c in components]
    if re.findall(r'<article class="component-card" id="comp-([^"]+)"', home) != expected:
        errors.append(f"{lang}: check component order and coverage")
    for c in components:
        row = f'<code>{c["path"]}</code></td><td><code>{c["key"]}</code>'
        if row not in home:
            errors.append(f'{lang}: check manifest reference for {c["path"]}')
    for setting in sorted(settings):
        if f"<code>{setting}</code>" not in guide:
            errors.append(f"{lang}: missing setting {setting}")
    if str(len(components)) not in home.split("</h2>", 1)[0]:
        errors.append(f"{lang}: incorrect component count")
if errors:
    sys.exit("\n".join(errors))
print(f'AR/EN passed for {len(components)} components and {len(settings)} settings')

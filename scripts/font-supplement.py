"""Build the OFL fallback font for codepoints missing from Fontsource's published subsets."""
from hashlib import sha256
from pathlib import Path
from urllib.request import urlopen
import json
import re
import subprocess
import sys

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / ".cache/font-tools"))
from fontTools import subset
from fontTools.ttLib import TTFont

UPSTREAM = "https://raw.githubusercontent.com/notofonts/noto-cjk/523d033d6cb47f4a80c58a35753646f5c3608a78/"
FAMILY = "CangjieLab TC Supplement"
POSTSCRIPT = "CangjieLabTCSupplement-Regular"


def source_file(filename, remote, digest):
    path = ROOT / ".cache/font-build" / filename
    if not path.exists():
        path.parent.mkdir(parents=True, exist_ok=True)
        with urlopen(UPSTREAM + remote, timeout=120) as response:
            path.write_bytes(response.read())
    if sha256(path.read_bytes()).hexdigest() != digest:
        raise ValueError(f"Upstream digest mismatch: {path.name}")
    return path


def required_points():
    # Keep the catalog as the source of truth for auxiliary forms and new lessons.
    query = """
      import { lessons, dictionary } from './src/curriculum.ts'
      const glyphs = [...Object.keys(dictionary), ...lessons.flatMap(l => l.items.map(i => i.glyph))]
      console.log(JSON.stringify([...new Set(glyphs.flatMap(g => [...g].map(c => c.codePointAt(0))))]))
    """
    result = subprocess.run(["node", "--input-type=module", "-e", query], cwd=ROOT,
                            capture_output=True, text=True, check=True)
    css = (ROOT / "node_modules/@fontsource-variable/noto-sans-tc/index.css").read_text("utf-8")
    available = set()
    for start, end in re.findall(r"U\+([0-9a-f]+)(?:-([0-9a-f]+))?", css, re.I):
        available.update(range(int(start, 16), int(end or start, 16) + 1))
    return set(json.loads(result.stdout)) - available


def build():
    path = source_file("source.otf", "Sans/OTF/TraditionalChinese/NotoSansCJKtc-Regular.otf",
                       "dce08bd4fd91aa8aa76ed8fea4b694c2dfb8550f67871e326843212ddbeb88b4")
    license_file = source_file("OFL.txt", "LICENSE",
                               "6a73f9541c2de74158c0e7cf6b0a58ef774f5a780bf191f2d7ec9cc53efe2bf2")
    font = TTFont(path, recalcTimestamp=False)
    points = required_points()
    missing = points.difference(font.getBestCmap())
    if missing:
        raise ValueError(f"Missing upstream codepoints: {sorted(missing)}")
    copyright_text = font["name"].getDebugName(0)
    options = subset.Options()
    options.name_IDs = ["*"]
    options.name_languages = ["*"]
    builder = subset.Subsetter(options=options)
    builder.populate(unicodes=points)
    builder.subset(font)
    values = {1: FAMILY, 2: "Regular", 3: POSTSCRIPT, 4: FAMILY, 6: POSTSCRIPT,
              16: FAMILY, 17: "Regular"}
    for record in font["name"].names:
        if record.nameID in values:
            record.string = values[record.nameID].encode(record.getEncoding())
    cff = font["CFF "].cff
    cff.fontNames = [POSTSCRIPT]
    cff.topDictIndex[0].FamilyName = FAMILY
    cff.topDictIndex[0].FullName = FAMILY
    font.flavor = "woff2"
    output = ROOT / "src/pages/fonts/supplement.woff2"
    output.parent.mkdir(parents=True, exist_ok=True)
    font.save(output)
    if set(TTFont(output).getBestCmap()) != points:
        raise ValueError("Output codepoints differ from the required set")
    notice = (f"{FAMILY}\n{copyright_text}\n\n"
              "Subset of Noto Sans CJK TC Regular (Sans2.004), renamed and converted to WOFF2.\n"
              f"Source: {UPSTREAM}\n\n" + license_file.read_text("utf-8"))
    (ROOT / "public/font-notice.txt").write_text(notice, encoding="utf-8", newline="\n")
    print(f"{len(points)} codepoints; {output.stat().st_size} bytes; SHA256 {sha256(output.read_bytes()).hexdigest()}")


if __name__ == "__main__":
    build()

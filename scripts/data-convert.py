"""Convert only digest-verified public input. Requires Python 3.9+ standard library."""
from collections import defaultdict
from hashlib import sha256
import json
from pathlib import Path
import re
import unicodedata
from xml.etree import ElementTree as ET
from zipfile import ZipFile

ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / "data"
CACHE = ROOT / ".local" / "data"


def text_cell(node):
    return "".join(node.itertext())


def core_letters():
    with ZipFile(CACHE / "common.ods") as archive:
        rows = ET.fromstring(archive.read("content.xml")).findall(".//{*}table-row")
    members = []
    for row in rows:
        values = [text_cell(cell) for cell in row.findall("{*}table-cell")]
        if len(values) < 4 or not re.fullmatch("A[0-9]{5}", values[1]):
            continue
        number, identifier, codepoint, glyph = values[:4]
        assert int(number) == int(identifier[1:]) == len(members) + 1
        # Both the MOE variant dictionary and stroke-order index confirm A02149 as U+6C68.
        if (identifier, codepoint, glyph) != ("A02149", "6c69", "汨"):
            assert chr(int(codepoint, 16)) == glyph
        members.append(glyph)
    assert len(set(members)) == len(members) == 4808
    return members


def frequencies():
    with ZipFile(CACHE / "freq-identity.xlsx") as archive:
        book = ET.fromstring(archive.read("xl/workbook.xml"))
        sheet = next(s for s in book.findall(".//{*}sheet") if s.get("name") == "112年語料字頻表")
        rel = next(v for k, v in sheet.attrib.items() if k.endswith("}id"))
        links = ET.fromstring(archive.read("xl/_rels/workbook.xml.rels"))
        sheet_path = next(link.get("Target") for link in links if link.get("Id") == rel)
        strings = [text_cell(s) for s in ET.fromstring(archive.read("xl/sharedStrings.xml"))]
        rows = ET.fromstring(archive.read("xl/" + sheet_path)).findall(".//{*}row")
    counts = {}
    for row in rows:
        values = {}
        for cell in row.findall("{*}c"):
            value = cell.findtext("{*}v")
            if value is not None:
                column = re.sub(r"[0-9]", "", cell.get("r"))
                values[column] = strings[int(value)] if cell.get("t") == "s" else value
        if values.get("A") == "序位":
            assert values["B"] == "字" and values["C"] == "字頻"
        elif "B" in values:
            assert values["B"] not in counts
            counts[values["B"]] = int(values["C"])
    return counts


def read_codes(members):
    records = defaultdict(dict)
    rows = (CACHE / "table.txt").read_text("utf-8-sig").splitlines()
    header = rows.index("漢字\t倉頡碼\t標註")
    assert rows[header+1].startswith("---")
    for line in rows[header+2:]:
        if not line:
            continue
        glyph, code, *notes = line.split("\t")
        assert len(glyph) == 1 and re.fullmatch("[a-z]{1,5}", code), line
        if code.startswith("z") or not unicodedata.name(glyph, "").startswith("CJK UNIFIED"):
            continue
        if glyph not in members:
            try:
                glyph.encode("big5")
            except UnicodeEncodeError:
                continue
        flags = "".join(notes)
        # Published Taiwan glyph tags, then official or unmarked forms, then regional variants.
        priority = 0 if "[T]" in flags else 1 if "[O]" in flags else 2 if not flags else 3
        records[glyph][code] = min(priority, records[glyph].get(code, 4))
    return {glyph: sorted(forms, key=lambda code: (forms[code], len(code), code)) for glyph, forms in records.items()}


def write_json(name, value):
    payload = json.dumps(value, ensure_ascii=False, separators=(",", ":")) + "\n"
    (DATA / name).write_bytes(payload.encode())


def main():
    for file, source in json.loads((DATA / "sources.json").read_text("utf-8")).items():
        assert sha256((CACHE / file).read_bytes()).hexdigest() == source["sha256"], file
    core = core_letters()
    counts = frequencies()
    codes = read_codes(set(core))
    assert set(core) <= codes.keys()
    secondary = defaultdict(set)
    for line in (CACHE / "rime.yaml").read_text("utf-8").splitlines():
        fields = line.split("\t")
        if len(fields) >= 2 and len(fields[0]) == 1:
            secondary[fields[0]].add(fields[1])
    # The upstream table also lists alternate-component spellings (e.g. 賺 BCCMC / BCHHC beside BCTXC).
    # Keep only spellings the independent Rime table confirms; fall back to upstream if none match.
    for glyph in codes:
        confirmed = [code for code in codes[glyph] if code in secondary[glyph]]
        if confirmed:
            codes[glyph] = confirmed
    unmatched = [g for g in core if not secondary[g].intersection(codes[g])]
    handbook = json.loads((DATA / "handbook-forms.json").read_text("utf-8"))
    for key, rows in handbook.items():
        for page, glyph, marked, _ in rows:
            code = marked.lower()
            assert marked.count(key.upper()) == 1 and code in codes[glyph], (key, page, glyph)
            assert code in secondary[glyph], ("rime", key, page, glyph, code)
    ranked = sorted(core, key=lambda g: -counts.get(g, 0))
    write_json("dictionary.json", {g: codes[g] for g in sorted(codes)})
    write_json("common.json", [[g, counts.get(g)] for g in ranked])
    report = {
        "core": len(core), "covered": len(set(core) & codes.keys()), "dictionary": len(codes),
        "multipleCodes": sum(len(codes[g]) > 1 for g in core),
        "noFrequency": [g for g in core if g not in counts],
        "noSharedCodeWithRime": unmatched,
    }
    write_json("coverage.json", report)
    notice = (CACHE / "license.txt").read_bytes().rstrip() + b"\n\n"
    notice += ("碼表版本及轉換方式見 docs/DATA_SOURCES.md。\n"
               "核心範圍取自教育部公告《常用國字標準字體表》。\n"
               "字頻來源：國家教育研究院，吳鑑城、林韋均《解讀媒體字詞：新聞與社群媒體用語調查（112年）》附錄一，"
               "依臺灣教育研究資訊網網站資料開放宣告標示出處。\n"
               "https://teric.naer.edu.tw/wSite/ct?ctNode=645&mp=teric_b&xItem=2068770\n"
               "https://github.com/Jackchows/Cangjie5\n").encode()
    (DATA / "NOTICES.txt").write_bytes(notice)
    print(json.dumps(report, ensure_ascii=True))


if __name__ == "__main__":
    main()

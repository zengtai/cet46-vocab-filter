"""
CEFR-J Wordlist Ver1.6 Excel 解析与增强管线（零第三方 Excel 依赖）：
- 读取 CEFR-J Wordlist Ver1.6.xlsx 的 ALL_sep 工作表（一行一词头）
- 保留 CEFR-J 官方 CEFR 级别（A1 / A2 / B1 / B2，按最早出现级别去重）与官方词性
- 复用 pipeline/enricher.py 统一补全 15 场景主题、wordfreq Zipf 日常词频、英美拼写与语法分层
- 输出 vocab/cefr_j.json 与一行一词 data/cefr_j_all.txt，并注册到 vocab/manifest.json
"""

from collections import Counter
import json
from pathlib import Path
import re
import sys
import xml.etree.ElementTree as ET
import zipfile

BASE_DIR = Path(__file__).resolve().parent.parent
VOCAB_DIR = BASE_DIR / "vocab"
DATA_DIR = BASE_DIR / "data"
sys.path.insert(0, str(BASE_DIR))

from pipeline.enricher import enrich_records, is_valid_word

CEFR_LEVELS = ["A1", "A2", "B1", "B2"]

CEFRJ_POS_MAP = {
    "noun": "n.",
    "verb": "v.",
    "be-verb": "v.",
    "do-verb": "v.",
    "have-verb": "v.",
    "modal auxiliary": "v.",
    "adjective": "adj.",
    "adverb": "adv.",
}


def read_xlsx_sheet(xlsx_path: Path, sheet_name: str) -> list[list[str]]:
    ns = {"m": "http://schemas.openxmlformats.org/spreadsheetml/2006/main"}
    with zipfile.ZipFile(xlsx_path) as zf:
        wb = ET.fromstring(zf.read("xl/workbook.xml"))
        rels = ET.fromstring(zf.read("xl/_rels/workbook.xml.rels"))
        rel_map = {el.attrib["Id"]: el.attrib["Target"] for el in rels}
        target = None
        for s in wb.findall(".//m:sheet", ns):
            if s.attrib["name"] == sheet_name:
                rid = s.attrib["{http://schemas.openxmlformats.org/officeDocument/2006/relationships}id"]
                target = "xl/" + rel_map[rid].lstrip("/")
                break
        if not target:
            raise ValueError(f"Sheet {sheet_name!r} not found in {xlsx_path.name}")

        shared = []
        if "xl/sharedStrings.xml" in zf.namelist():
            sst = ET.fromstring(zf.read("xl/sharedStrings.xml"))
            for si in sst.findall("m:si", ns):
                # 排除 <rPh> 日文注音节点，仅读取正文 <t> 与 <r><t>
                parts = []
                for child in si:
                    tag = child.tag.split("}")[-1]
                    if tag == "t":
                        parts.append(child.text or "")
                    elif tag == "r":
                        t_el = child.find("m:t", ns)
                        if t_el is not None:
                            parts.append(t_el.text or "")
                shared.append("".join(parts))

        root = ET.fromstring(zf.read(target))
        rows = []
        for row in root.findall(".//m:sheetData/m:row", ns):
            vals = {}
            for c in row.findall("m:c", ns):
                m_ref = re.match(r"([A-Z]+)", c.attrib.get("r", ""))
                if not m_ref:
                    continue
                ref = m_ref.group(1)
                t = c.attrib.get("t")
                v = c.find("m:v", ns)
                if v is None:
                    is_el = c.find("m:is", ns)
                    vals[ref] = "".join(x.text or "" for x in is_el.findall(".//m:t", ns)) if is_el is not None else ""
                elif t == "s":
                    vals[ref] = shared[int(v.text)]
                else:
                    vals[ref] = v.text or ""
            rows.append([vals.get(col, "") for col in ("A", "B", "C", "D", "E", "F")])
        return rows


def main():
    xlsx_path = BASE_DIR / "CEFR-J Wordlist Ver1.6.xlsx"
    if not xlsx_path.exists():
        print(f"❌ 未找到 CEFR-J Excel 文件: {xlsx_path}")
        return

    raw_rows = read_xlsx_sheet(xlsx_path, "ALL_sep")[1:]
    entries = []
    cefrj_pos_map: dict[str, set[str]] = {}
    dropped = []

    for headword, pos_raw, cefr, *_ in raw_rows:
        w = headword.replace("\u00a0", " ").replace("\u202f", " ").replace("’", "'").strip()
        lvl = cefr.strip()
        if not w or lvl not in CEFR_LEVELS:
            continue

        # 称谓缩写去尾句点（Dr. / Mr. / Mrs. / Ms. -> Dr / Mr / Mrs / Ms）
        if w in ("Dr.", "Mr.", "Mrs.", "Ms."):
            w = w[:-1]

        # 保留 a.m. / p.m. 时间副词独立词头（与动词 am 区分，大小写合并为小写 a.m. / p.m.）
        if w in ("A.M.", "P.M."):
            w = w.lower()

        if not is_valid_word(w):
            dropped.append(w)
            continue

        mapped_pos = CEFRJ_POS_MAP.get(pos_raw.strip().lower(), "other")
        cefrj_pos_map.setdefault(w.lower(), set()).add(mapped_pos)
        entries.append({"word": w, "level": lvl, "is_headword": True})

    records = enrich_records(entries, level_priority=CEFR_LEVELS)

    # 优先使用 CEFR-J 官方词性
    for rec in records:
        k = rec["word"].lower()
        if k in cefrj_pos_map:
            pos_set = cefrj_pos_map[k]
            if len(pos_set) > 1 and "other" in pos_set:
                pos_set = pos_set - {"other"}
            rec["pos"] = sorted(pos_set)

    VOCAB_DIR.mkdir(parents=True, exist_ok=True)
    DATA_DIR.mkdir(parents=True, exist_ok=True)

    out_json = VOCAB_DIR / "cefr_j.json"
    out_json.write_text(json.dumps(records, ensure_ascii=False, indent=2), encoding="utf-8")
    (DATA_DIR / "cefr_j_all.txt").write_text("\n".join(r["word"] for r in records) + "\n", encoding="utf-8")

    lvl_counts = Counter(r["level"] for r in records)
    tier_counts = Counter(r["freq_tier"] for r in records)
    print(f"=== CEFR-J Wordlist Ver1.6 ===")
    print(f"  Raw ALL_sep rows: {len(raw_rows)}")
    print(f"  Final unique words: {len(records)}")
    print(f"  Levels: {dict(lvl_counts)}")
    print(f"  Freq tiers: {dict(tier_counts)}")
    print(f"  Dropped ({len(dropped)}): {dropped}")

    # 注册到 vocab/manifest.json（保留原有顺序与分组）
    manifest_path = VOCAB_DIR / "manifest.json"
    manifest = json.loads(manifest_path.read_text(encoding="utf-8"))
    new_entry = {
        "id": "cefr_j",
        "group": "国际通用分级词表",
        "name": "CEFR-J Wordlist Ver1.6 (A1–B2)",
        "shortName": "CEFR-J",
        "badge": "CEFR A1–B2",
        "file": "./vocab/cefr_j.json",
        "source": "Tokyo University of Foreign Studies (CEFR-J Wordlist Ver1.6 · ALL_sep)",
        "description": f"基于亚洲主流英语教材语料构建的 CEFR-J Ver1.6 词表（共 {len(records):,} 词），按最早出现级别去重并保留官方词性。",
        "hasHeadwordFlag": False,
        "levels": [
            {"value": "A1", "label": "A1（入门基础）"},
            {"value": "A2", "label": "A2（初级进阶）"},
            {"value": "B1", "label": "B1（中级核心）"},
            {"value": "B2", "label": "B2（中高级）"},
        ],
    }
    decks = manifest.get("decks", [])
    idx = next((i for i, d in enumerate(decks) if d["id"] == "cefr_j"), None)
    if idx is not None:
        decks[idx] = new_entry
    else:
        decks.append(new_entry)
    manifest["decks"] = decks
    manifest_path.write_text(json.dumps(manifest, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"✅ 已生成 {out_json} 并注册到 {manifest_path}")


if __name__ == "__main__":
    main()

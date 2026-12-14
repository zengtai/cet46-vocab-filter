"""
义务教育英语课程标准（2022年版）附录3 分级词汇表解析与增强管线（零第三方 Excel 依赖）：
- 读取《附录3 分级词汇表（2022年版）.xlsx》：
  - 主词表：二级词汇（小学 505 词头）+ 三级词汇（初中增量 1,095 词头，合计 1,600 课标主词头）
  - 附表拓展：数词表、月份星期、地理名称、机构缩写、节日文化专有名词（按主词表优先去重）
- 清洗斜杠词、缩写/全称、英美拼写变体、2 处源表折行/笔误（policeman 折行、postman pi.）
- 复用 pipeline/enricher.py 统一补全词性、15 场景主题、词元聚合 Zipf 日常词频及英美拼写分层
- 输出 vocab/compulsory2022.json 与 data/compulsory2022_all.txt，并注册到 vocab/manifest.json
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

from pipeline.enricher import enrich_records

XLSX_PATH = BASE_DIR / "附录3 分级词汇表（2022年版）.xlsx"
LEVEL_PRIORITY = {"二级": 0, "三级": 1, "附表拓展": 2}

# 人工核对的特殊词条展开规则（处理括号全称、英美拼写、别名、源表折行等）
SPECIAL_EXPANSIONS = {
    "a/an": ["a", "an"],
    "according (to)": ["according to"],
    "ad (=advertisement)": ["ad", "advertisement"],
    "AI (=artificial intelligence)": ["AI", "artificial intelligence"],
    "app (=application)": ["app", "application"],
    "be (am, is, are)": ["be"],
    "bike (=bicycle)": ["bike", "bicycle"],
    "centre (AmE center)": ["centre", "center"],
    "colour (AmE color)": ["colour", "color"],
    "dialogue (AmE dialog)": ["dialogue", "dialog"],
    "exam (=examination)": ["exam", "examination"],
    "father (dad)": ["father", "dad"],
    "favourite (AmE favorite)": ["favourite", "favorite"],
    "fridge (=refrigerator)": ["fridge", "refrigerator"],
    "goodbye (bye)": ["goodbye", "bye"],
    "grandfather (grandpa)": ["grandfather", "grandpa"],
    "grandmother (grandma)": ["grandmother", "grandma"],
    "grey (AmE gray)": ["grey", "gray"],
    "gym (=gymnasium)": ["gym", "gymnasium"],
    "have (has)": ["have"],
    "honour (AmE honor)": ["honour", "honor"],
    "humour (AmE humor)": ["humour", "humor"],
    "kilo (=kilogram)": ["kilo", "kilogram"],
    "kilometre (AmE kilometer)": ["kilometre", "kilometer"],
    "lab (=laboratory)": ["lab", "laboratory"],
    "maths (=mathematics, AmE math)": ["maths", "mathematics", "math"],
    "metre (AmE meter)": ["metre", "meter"],
    "mother (mum AmE mom)": ["mother", "mum", "mom"],
    "Mr (AmE Mr. )": ["Mr"],
    "Mrs (AmE Mrs. )": ["Mrs"],
    "Ms (AmE Ms. )": ["Ms"],
    "neighbour (AmE neighbor)": ["neighbour", "neighbor"],
    "organise (AmE organize)": ["organise", "organize"],
    "PE (=physical education)": ["PE", "physical education"],
    "per cent (AmE percent)": ["per cent", "percent"],
    "photo (=photograph)": ["photo", "photograph"],
    "policeman / policewoman (pl": ["policeman", "policewoman"],
    "policemen / policewomen)": [],
    "postman (pi. postmen)": ["postman"],
    "programme (AmE program)": ["programme", "program"],
    "realise (AmE realize)": ["realise", "realize"],
    "recognise (AmE recognize)": ["recognise", "recognize"],
    "theatre (AmE theater)": ["theatre", "theater"],
    "towards (AmE toward)": ["towards", "toward"],
    "TV (=television)": ["TV", "television"],
    "until (till)": ["until", "till"],
    "The United Kingdom (UK)": ["The United Kingdom", "UK"],
    "The United States of America (USA)": ["The United States of America", "USA"],
    "Beijing opera (Peking opera)": ["Beijing opera", "Peking opera"],
    "The Changjiang River (The Yangtze River)": ["The Changjiang River", "The Yangtze River"],
    "Traditional Chinese Medicine (TCM)": ["Traditional Chinese Medicine", "TCM"],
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
                    if t == "inlineStr":
                        vals[ref] = "".join(x.text or "" for x in c.iter("{http://schemas.openxmlformats.org/spreadsheetml/2006/main}t")).strip()
                    continue
                vals[ref] = (shared[int(v.text)] if t == "s" else (v.text or "")).strip()
            if vals:
                max_col = max(ord(k) - ord("A") for k in vals if len(k) == 1)
                rows.append([vals.get(chr(ord("A") + i), "") for i in range(max_col + 1)])
        return rows


def expand_entry(raw: str) -> list[str]:
    s = raw.strip()
    if not s or s in ("—", "-"):
        return []
    if s in SPECIAL_EXPANSIONS:
        return SPECIAL_EXPANSIONS[s]
    # 去掉 (pl. xxx)
    s = re.sub(r"\s*\(pl\.\s*[^)]+\)\s*", "", s).strip()
    if "/" in s:
        return [p.strip() for p in s.split("/") if p.strip()]
    return [s]


def load_learner_pos_maps() -> tuple[dict[str, list[str]], dict[str, list[str]]]:
    """加载已内置的 CEFR-J（亚洲中小学教材语料）与 Oxford 5000 官方学习者词性作为 2022 课标词性收口参考。"""
    cefrj_map: dict[str, list[str]] = {}
    oxford_map: dict[str, list[str]] = {}
    cefrj_path = VOCAB_DIR / "cefr_j.json"
    if cefrj_path.exists():
        for rec in json.loads(cefrj_path.read_text(encoding="utf-8")):
            if rec.get("pos"):
                cefrj_map[rec["word"].lower()] = rec["pos"]
    for name in ("oxford5000_uk.json", "oxford5000_us.json"):
        p = VOCAB_DIR / name
        if p.exists():
            for rec in json.loads(p.read_text(encoding="utf-8")):
                k = rec["word"].lower()
                if k not in oxford_map and rec.get("pos"):
                    oxford_map[k] = rec["pos"]
    return cefrj_map, oxford_map


def parse_compulsory_2022() -> list[dict]:
    cefrj_pos, oxford_pos = load_learner_pos_maps()
    dedup: dict[str, dict] = {}

    def resolve_learner_pos(word: str, fallback_pos: list[str] | None = None) -> list[str] | None:
        k = word.lower().strip()
        if k in cefrj_pos:
            return cefrj_pos[k]
        if k in oxford_pos:
            return oxford_pos[k]
        return fallback_pos

    def add_word(word: str, level: str, is_headword: bool, fallback_pos: list[str] | None = None):
        w = word.strip()
        if not w:
            return
        key = w.lower()
        pos_override = resolve_learner_pos(w, fallback_pos)
        existing = dedup.get(key)
        if existing:
            if LEVEL_PRIORITY[level] < LEVEL_PRIORITY[existing["level"]]:
                existing["level"] = level
            if is_headword:
                existing["is_headword"] = True
            if existing["pos_override"] is None and pos_override is not None:
                existing["pos_override"] = pos_override
            return
        dedup[key] = {
            "word": w,
            "level": level,
            "is_headword": is_headword,
            "pos_override": pos_override,
        }

    # 1. 主词表（三级词汇表包含全部 1,600 词条，并以“二级词汇=是”标记 505 个二级词）
    main_rows = read_xlsx_sheet(XLSX_PATH, "三级词汇表")
    for row in main_rows[1:]:
        if len(row) < 3:
            continue
        raw_word = row[2].strip()
        is_lvl2 = len(row) >= 4 and row[3].strip() == "是"
        level = "二级" if is_lvl2 else "三级"
        for w in expand_entry(raw_word):
            add_word(w, level, True)

    # 2. 附表拓展：数词表、月份星期、地理名称、机构缩写、节日文化专有名词
    for row in read_xlsx_sheet(XLSX_PATH, "数词表")[1:]:
        for col in row[1:3]:
            for w in expand_entry(col):
                add_word(w, "附表拓展", False, ["other"])

    for row in read_xlsx_sheet(XLSX_PATH, "月份星期")[1:]:
        if len(row) >= 2:
            for w in expand_entry(row[1]):
                add_word(w, "附表拓展", False, ["n."])

    for row in read_xlsx_sheet(XLSX_PATH, "地理名称")[1:]:
        if len(row) >= 1:
            for w in expand_entry(row[0]):
                add_word(w, "附表拓展", False, ["n."])
        if len(row) >= 2:
            for w in expand_entry(row[1]):
                add_word(w, "附表拓展", False, ["adj.", "n."])

    for row in read_xlsx_sheet(XLSX_PATH, "机构缩写")[1:]:
        if row:
            for w in expand_entry(row[0]):
                add_word(w, "附表拓展", False, ["n."])

    for row in read_xlsx_sheet(XLSX_PATH, "节日文化专有名词")[1:]:
        for col in row[:3]:
            for w in expand_entry(col):
                add_word(w, "附表拓展", False, ["n."])

    records = sorted(dedup.values(), key=lambda r: r["word"].lower())
    return records


def update_manifest(total_count: int, lvl_counts: Counter):
    manifest_path = VOCAB_DIR / "manifest.json"
    manifest = json.loads(manifest_path.read_text(encoding="utf-8"))
    entry = {
        "id": "compulsory2022",
        "name": "义务教育英语新课标 (2022年版)",
        "shortName": "2022 新课标",
        "badge": "义务教育 2022",
        "file": "./vocab/compulsory2022.json",
        "source": "《义务教育英语课程标准（2022年版）》附录3 分级词汇表",
        "description": (
            f"收录 2022 版新课标二级（小学 {lvl_counts['二级']} 词）、三级增量（初中 {lvl_counts['三级']} 词）"
            f"及附表拓展（数词/月份星期/地理/缩写/节日文化 {lvl_counts['附表拓展']} 词），共 {total_count:,} 词；"
            "原表无词性，已优先按 CEFR-J / Oxford 学习者教学词性收口参考。"
        ),
        "hasHeadwordFlag": False,
        "levels": [
            {"value": "二级", "label": "二级（小学）"},
            {"value": "三级", "label": "三级（初中）"},
            {"value": "附表拓展", "label": "附表拓展"},
        ],
    }

    decks = manifest.get("decks", [])
    idx = next((i for i, d in enumerate(decks) if d.get("id") == "compulsory2022"), None)
    if idx is not None:
        decks[idx] = entry
    else:
        decks.append(entry)
    manifest["decks"] = decks
    manifest_path.write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")


def main():
    raw_records = parse_compulsory_2022()
    print(f"Parsed {len(raw_records)} deduplicated entries from {XLSX_PATH.name}")
    enriched = enrich_records(raw_records)
    lvl_counts = Counter(r["level"] for r in enriched)
    freq_counts = Counter(r["freq_tier"] for r in enriched)

    out_json = VOCAB_DIR / "compulsory2022.json"
    out_json.write_text(json.dumps(enriched, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")

    out_txt = DATA_DIR / "compulsory2022_all.txt"
    out_txt.write_text("\n".join(r["word"] for r in enriched) + "\n", encoding="utf-8")

    update_manifest(len(enriched), lvl_counts)
    print("Levels:", dict(lvl_counts))
    print("Freq tiers:", dict(freq_counts))
    print(f"Wrote {out_json} ({len(enriched)} words) & {out_txt}")


if __name__ == "__main__":
    main()

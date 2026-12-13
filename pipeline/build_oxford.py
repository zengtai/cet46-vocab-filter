"""
Oxford 3000 & 5000 (英式 BrE / 美式 AmE) PDF 解析与增强管线：
- 解析官方按 CEFR (A1 / A2 / B1 / B2 / C1) 编排的 4 份 PDF
- 复用 pipeline/enricher.py 统一生成词性、15 场景主题、wordfreq Zipf 日常词频、英美拼写与语法分层
- 输出 vocab/oxford5000_uk.json、vocab/oxford5000_us.json 及一行一词 data/*.txt，并注册到 vocab/manifest.json
"""

from collections import Counter
import json
from pathlib import Path
import re
import sys
import pymupdf

BASE_DIR = Path(__file__).resolve().parent.parent
VOCAB_DIR = BASE_DIR / "vocab"
DATA_DIR = BASE_DIR / "data"
sys.path.insert(0, str(BASE_DIR))

from pipeline.enricher import enrich_records

CEFR_LEVELS = ["A1", "A2", "B1", "B2", "C1"]
CEFR_RE = re.compile(r"^(A1|A2|B1|B2|C1)$")

# 匹配牛津官方行内词性起始位置（含 exit v 漏句点兼容）
OXFORD_POS_RE = re.compile(
    r"(?:^|\s)(?:indefinite article|definite article|auxiliary v\.|modal v\.|infinitive marker|"
    r"exclam\.|number|noun\.|prep\.|pron\.|conj\.|det\.|adj\.|adv\.|n\.|v\.|v$)"
)

HEADER_SKIP_RE = re.compile(
    r"^(?:©\s*Oxford.*|\d+\s*/\s*\d+|The Oxford.*|\(American English\)|3000,\s*it includes.*)$"
)

OXFORD_POS_MAP = [
    (re.compile(r"\b(?:n\.|noun\.)"), "n."),
    (re.compile(r"\b(?:v\.|auxiliary v\.|modal v\.|v$)"), "v."),
    (re.compile(r"\badj\."), "adj."),
    (re.compile(r"\badv\."), "adv."),
]


def parse_oxford_pos(pos_str: str) -> list[str]:
    found = [tag for rx, tag in OXFORD_POS_MAP if rx.search(pos_str)]
    return sorted(found) if found else ["other"]


def parse_oxford_pdf(pdf_path: Path, is_ox3000: bool) -> list[dict]:
    doc = pymupdf.open(pdf_path)
    entries: list[dict] = []
    cur_level: str | None = None

    for p_idx, page in enumerate(doc):
        for raw_line in page.get_text("text").splitlines():
            line = raw_line.replace("\u00a0", " ").replace("\u202f", " ").strip()
            if not line or HEADER_SKIP_RE.match(line):
                continue

            m_cefr = CEFR_RE.match(line)
            if m_cefr:
                cur_level = m_cefr.group(1)
                continue

            if not cur_level:
                continue

            m_pos = OXFORD_POS_RE.search(line)
            if not m_pos:
                continue

            head_part = line[: m_pos.start()].strip()
            pos_part = line[m_pos.start() :].strip()

            # 无词头文本 -> 上一行词性折行延续（如 "v." / "number"）
            if not head_part:
                if entries:
                    prev_pos = set(entries[-1].get("oxford_pos", []))
                    prev_pos.update(parse_oxford_pos(pos_part))
                    entries[-1]["oxford_pos"] = sorted(prev_pos)
                continue

            # 去除括号释义说明（如 "bank (money)"、"last1 (final)"）及同形序号（can1 / close2）
            head_clean = re.sub(r"\([^)]*\)", "", head_part).strip()
            head_clean = re.sub(r"\s+", " ", head_clean)

            # 拆分 "a, an" 类逗号并列词头
            raw_words = [w.strip() for w in head_clean.split(",") if w.strip()]
            ox_pos = parse_oxford_pos(pos_part)

            for w in raw_words:
                w = (
                    w.replace("’", "'")
                    .replace("‘", "'")
                    .replace("™", "")
                    .replace("®", "")
                )
                w = re.sub(r"[123¹²³]$", "", w).strip()
                if not w:
                    continue
                entries.append({
                    "word": w,
                    "level": cur_level,
                    "is_headword": is_ox3000,
                    "oxford_pos": ox_pos,
                    "source_page": p_idx + 1,
                })

    return entries


def build_deck(deck_id: str, pdf_3000: Path, pdf_5000: Path) -> tuple[list[dict], dict]:
    e3000 = parse_oxford_pdf(pdf_3000, is_ox3000=True)
    e5000 = parse_oxford_pdf(pdf_5000, is_ox3000=False)
    combined = e3000 + e5000

    # 汇总牛津官方词性（按小写词合并）
    ox_pos_map: dict[str, set[str]] = {}
    for item in combined:
        k = item["word"].lower()
        ox_pos_map.setdefault(k, set()).update(item["oxford_pos"])

    records = enrich_records(combined, level_priority=CEFR_LEVELS)

    # 优先使用牛津官方标注的词性（比 WordNet 自动猜测更贴合牛津大纲）
    for rec in records:
        k = rec["word"].lower()
        if k in ox_pos_map:
            pos_set = ox_pos_map[k]
            if len(pos_set) > 1 and "other" in pos_set:
                pos_set = pos_set - {"other"}
            rec["pos"] = sorted(pos_set)

    VOCAB_DIR.mkdir(parents=True, exist_ok=True)
    DATA_DIR.mkdir(parents=True, exist_ok=True)

    out_json = VOCAB_DIR / f"{deck_id}.json"
    out_json.write_text(json.dumps(records, ensure_ascii=False, indent=2), encoding="utf-8")
    (DATA_DIR / f"{deck_id}_all.txt").write_text("\n".join(r["word"] for r in records) + "\n", encoding="utf-8")
    (DATA_DIR / f"{deck_id}_3000.txt").write_text(
        "\n".join(r["word"] for r in records if r["is_headword"]) + "\n", encoding="utf-8"
    )

    stats = {
        "total": len(records),
        "ox3000": sum(1 for r in records if r["is_headword"]),
        "ox5000_extra": sum(1 for r in records if not r["is_headword"]),
        "levels": dict(Counter(r["level"] for r in records)),
        "tiers": dict(Counter(r["freq_tier"] for r in records)),
        "raw_3000_rows": len(e3000),
        "raw_5000_rows": len(e5000),
    }
    return records, stats


def main():
    uk_records, uk_stats = build_deck(
        "oxford5000_uk",
        BASE_DIR / "The_Oxford_3000_by_CEFR_level.pdf",
        BASE_DIR / "The_Oxford_5000_by_CEFR_level.pdf",
    )
    us_records, us_stats = build_deck(
        "oxford5000_us",
        BASE_DIR / "American_Oxford_3000_by_CEFR_level.pdf",
        BASE_DIR / "American_Oxford_5000_by_CEFR_level.pdf",
    )

    print("=== Oxford 3000 & 5000 (BrE) ===")
    print(" ", uk_stats)
    print("=== American Oxford 3000 & 5000 (AmE) ===")
    print(" ", us_stats)

    # 注册到 vocab/manifest.json
    manifest_path = VOCAB_DIR / "manifest.json"
    manifest = json.loads(manifest_path.read_text(encoding="utf-8"))
    decks = [d for d in manifest.get("decks", []) if d["id"] not in ("oxford5000_uk", "oxford5000_us")]

    cefr_level_defs = [
        {"value": "A1", "label": "A1（入门基础）"},
        {"value": "A2", "label": "A2（初级进阶）"},
        {"value": "B1", "label": "B1（中级核心）"},
        {"value": "B2", "label": "B2（中高级）"},
        {"value": "C1", "label": "C1（高级学术）"},
    ]

    decks.append({
        "id": "oxford5000_uk",
        "name": "Oxford 3000 & 5000 (英式 BrE)",
        "shortName": "Oxford 5000 (英式)",
        "badge": "CEFR A1–C1",
        "file": "./vocab/oxford5000_uk.json",
        "source": "Oxford University Press (The Oxford 3000 & 5000 by CEFR level)",
        "description": f"合并牛津官方英式 3000 核心词（{uk_stats['ox3000']} 词）与 5000 拓展词（+{uk_stats['ox5000_extra']} 词），按最早出现的 CEFR 级别去重，保留牛津官方词性。",
        "hasHeadwordFlag": True,
        "headwordAllLabel": "全部 (Oxford 5000)",
        "headwordOnlyLabel": "仅 Oxford 3000 核心词",
        "levels": cefr_level_defs,
    })

    decks.append({
        "id": "oxford5000_us",
        "name": "American Oxford 3000 & 5000 (美式 AmE)",
        "shortName": "Oxford 5000 (美式)",
        "badge": "CEFR A1–C1",
        "file": "./vocab/oxford5000_us.json",
        "source": "Oxford University Press (American Oxford 3000 & 5000 by CEFR level)",
        "description": f"合并牛津官方美式 3000 核心词（{us_stats['ox3000']} 词）与 5000 拓展词（+{us_stats['ox5000_extra']} 词），按最早出现的 CEFR 级别去重，保留牛津官方词性。",
        "hasHeadwordFlag": True,
        "headwordAllLabel": "全部 (American Oxford 5000)",
        "headwordOnlyLabel": "仅 American Oxford 3000 核心词",
        "levels": cefr_level_defs,
    })

    manifest["decks"] = decks
    manifest_path.write_text(json.dumps(manifest, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"\n✅ 已注册 oxford5000_uk & oxford5000_us 到 {manifest_path}")


if __name__ == "__main__":
    main()

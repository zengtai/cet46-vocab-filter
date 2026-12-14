"""
英语不规则动词专项词库构建管线：
- 基于 pipeline/irregular_verbs.py 权威 ~195 词表
- 级别 (level) 直接采用教学四大变形规律：AAA / ABB / ABA / ABC
- 自动交叉比对已内置的 4 套大纲词库（2022新课标、CET-4/6、Oxford 5000、CEFR-J），
  为每个动词标注所属词库与具体级别 (in_decks / deck_tags)，并标记 2022 新课标核心词为 is_headword=True
- 输出 vocab/irregular_verbs.json 与 data/irregular_verbs_all.txt，并更新 vocab/manifest.json 分组信息
"""

from collections import Counter
import json
from pathlib import Path
import sys

BASE_DIR = Path(__file__).resolve().parent.parent
VOCAB_DIR = BASE_DIR / "vocab"
DATA_DIR = BASE_DIR / "data"
sys.path.insert(0, str(BASE_DIR))

from pipeline.enricher import enrich_records
from pipeline.irregular_verbs import IRREGULAR_VERBS, classify_pattern

DECK_REF_FILES = [
    ("compulsory2022", "新课标", VOCAB_DIR / "compulsory2022.json"),
    ("cet46", "CET-4/6", VOCAB_DIR / "cet46.json"),
    ("oxford5000_uk", "Oxford", VOCAB_DIR / "oxford5000_uk.json"),
    ("cefr_j", "CEFR-J", VOCAB_DIR / "cefr_j.json"),
]


def load_deck_membership() -> dict[str, list[dict]]:
    """返回 {word_lower: [{id, label, level}, ...]}"""
    membership: dict[str, list[dict]] = {}
    for deck_id, short_label, path in DECK_REF_FILES:
        if not path.exists():
            continue
        recs = json.loads(path.read_text(encoding="utf-8"))
        for r in recs:
            raw_w = (r.get("word") or "").strip()
            if raw_w == "May":
                continue
            k = raw_w.lower()
            if k not in IRREGULAR_VERBS:
                continue
            pos = r.get("pos") or []
            if "v." not in pos and raw_w not in {"can", "may", "must", "shall", "will"}:
                continue
            membership.setdefault(k, []).append({
                "id": deck_id,
                "label": short_label,
                "level": r.get("level", ""),
            })
    return membership


def update_manifest(total_count: int, pat_counts: Counter, core_count: int):
    manifest_path = VOCAB_DIR / "manifest.json"
    manifest = json.loads(manifest_path.read_text(encoding="utf-8"))

    group_map = {
        "compulsory2022": "中国大陆教育大纲",
        "cet46": "中国大陆教育大纲",
        "oxford5000_uk": "国际通用分级词表",
        "oxford5000_us": "国际通用分级词表",
        "cefr_j": "国际通用分级词表",
        "irregular_verbs": "语法专题词库",
    }

    decks = [d for d in manifest.get("decks", []) if d.get("id") != "irregular_verbs"]
    # Reorder neatly by group: 2022新课标, CET-4/6, Oxford UK, Oxford US, CEFR-J
    order = ["compulsory2022", "cet46", "oxford5000_uk", "oxford5000_us", "cefr_j"]
    decks.sort(key=lambda d: order.index(d["id"]) if d.get("id") in order else 99)

    irr_entry = {
        "id": "irregular_verbs",
        "group": "语法专题词库",
        "name": "英语不规则动词专项 (AAA–ABC)",
        "shortName": "不规则动词",
        "badge": "语法专项",
        "file": "./vocab/irregular_verbs.json",
        "source": "综合 2022 义务教育新课标、CET-4/6、Oxford 5000 与 CEFR-J 常用不规则动词",
        "description": (
            f"收录 {total_count} 个高频与进阶不规则动词，按 AAA ({pat_counts['AAA']}) / ABB ({pat_counts['ABB']}) / "
            f"ABA ({pat_counts['ABA']}) / ABC ({pat_counts['ABC']}) 四大变形规律分级；"
            f"逐词标注在 2022 新课标（核心 {core_count} 词）、CET-4/6、Oxford 与 CEFR-J 中的收录情况，"
            "并在「复制预览」中提供原形 / 三态对照 / 展开全形态 3 种导出。"
        ),
        "hasHeadwordFlag": True,
        "headwordAllLabel": f"全部不规则动词 ({total_count})",
        "headwordOnlyLabel": f"仅 2022 新课标核心 ({core_count} 词)",
        "isIrregularDeck": True,
        "levels": [
            {"value": "AAA", "label": "AAA（三形同）"},
            {"value": "ABB", "label": "ABB（后两同）"},
            {"value": "ABA", "label": "ABA（首尾同）"},
            {"value": "ABC", "label": "ABC（三形异）"},
        ],
    }
    decks.append(irr_entry)

    for d in decks:
        d["group"] = group_map.get(d["id"], d.get("group", "其他词库"))

    manifest["decks"] = decks
    manifest_path.write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")


def main():
    membership = load_deck_membership()
    raw_entries = []
    for base, (past, pp) in sorted(IRREGULAR_VERBS.items()):
        pat = classify_pattern(base, past, pp)
        in_decks = membership.get(base, [])
        is_c22 = any(d["id"] == "compulsory2022" for d in in_decks)
        raw_entries.append({
            "word": base,
            "level": pat,
            "is_headword": is_c22,
            "pos_override": ["v."],
        })

    enriched = enrich_records(raw_entries)
    for rec in enriched:
        k = rec["word"].lower()
        in_decks = membership.get(k, [])
        if in_decks:
            rec["in_decks"] = in_decks

    pat_counts = Counter(r["level"] for r in enriched)
    core_count = sum(1 for r in enriched if r.get("is_headword"))

    out_json = VOCAB_DIR / "irregular_verbs.json"
    out_json.write_text(json.dumps(enriched, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")

    out_txt = DATA_DIR / "irregular_verbs_all.txt"
    out_txt.write_text(
        "\n".join(f"{r['word']} - {r.get('irr_past', '')} - {r.get('irr_pp', '')}" for r in enriched) + "\n",
        encoding="utf-8",
    )

    update_manifest(len(enriched), pat_counts, core_count)
    print(f"Wrote {out_json} ({len(enriched)} irregular verbs, core2022={core_count})")
    print("Patterns:", dict(sorted(pat_counts.items())))


if __name__ == "__main__":
    main()

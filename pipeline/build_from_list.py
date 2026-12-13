"""
通用新词库构建脚手架（支持 TXT / CSV / TSV 一键生成 vocab/<deck_id>.json 并注册到 vocab/manifest.json）：

示例：
  .venv/bin/python3 pipeline/build_from_list.py \
    --id oxford5000 \
    --name "Oxford 3000 / 5000" \
    --short-name "Oxford 5000" \
    --badge "CEFR A1–C1" \
    --source "Oxford University Press (Oxford 3000 & 5000)" \
    --input raw_oxford5000.csv \
    --levels A1,A2,B1,B2,C1

输入文件格式支持：
- CSV/TSV：表头含 word（必填）、level（可选，默认 Core）、is_headword（可选，默认 true）
- 纯 TXT：每行一个单词（或 "word<Tab>level"）
"""

import argparse
import csv
import json
from pathlib import Path
import sys

BASE_DIR = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(BASE_DIR))
from pipeline.enricher import enrich_records


def load_entries(input_path: Path, default_level: str) -> list[dict]:
    entries = []
    suffix = input_path.suffix.lower()
    text = input_path.read_text(encoding="utf-8-sig")

    if suffix in (".csv", ".tsv"):
        delim = "\t" if suffix == ".tsv" else ","
        reader = csv.DictReader(text.splitlines(), delimiter=delim)
        for row in reader:
            w = (row.get("word") or "").strip()
            if not w:
                continue
            lvl = (row.get("level") or default_level).strip()
            hw_raw = str(row.get("is_headword", "true")).strip().lower()
            is_hw = hw_raw not in ("0", "false", "no")
            entries.append({"word": w, "level": lvl, "is_headword": is_hw})
    else:
        for line in text.splitlines():
            line = line.strip()
            if not line or line.startswith("#"):
                continue
            parts = line.split("\t")
            w = parts[0].strip()
            lvl = parts[1].strip() if len(parts) > 1 and parts[1].strip() else default_level
            entries.append({"word": w, "level": lvl, "is_headword": True})

    return entries


def main():
    parser = argparse.ArgumentParser(description="Build a new vocabulary deck JSON and register it in vocab/manifest.json")
    parser.add_argument("--id", required=True, help="Deck ID, e.g. oxford5000, tem48, ielts")
    parser.add_argument("--name", required=True, help="Display name, e.g. Oxford 3000 / 5000")
    parser.add_argument("--short-name", default="", help="Short name for badges")
    parser.add_argument("--badge", default="词库", help="Header badge text")
    parser.add_argument("--source", default="", help="Source citation")
    parser.add_argument("--description", default="", help="Brief overview description")
    parser.add_argument("--input", required=True, help="Path to CSV / TSV / TXT word list")
    parser.add_argument("--levels", default="", help="Comma-separated level priority order, e.g. A1,A2,B1,B2,C1")
    parser.add_argument("--default-level", default="Core", help="Default level if input lacks level column")
    parser.add_argument("--has-headword", action="store_true", help="Enable headword-only filter for this deck")
    args = parser.parse_args()

    input_path = Path(args.input)
    if not input_path.exists():
        print(f"❌ 未找到输入文件: {input_path}")
        return

    level_priority = [x.strip() for x in args.levels.split(",") if x.strip()]
    raw_entries = load_entries(input_path, args.default_level)
    records = enrich_records(raw_entries, level_priority=level_priority)

    vocab_dir = BASE_DIR / "vocab"
    vocab_dir.mkdir(parents=True, exist_ok=True)
    out_json = vocab_dir / f"{args.id}.json"
    out_json.write_text(json.dumps(records, ensure_ascii=False, indent=2), encoding="utf-8")

    # 同步更新 vocab/manifest.json
    manifest_path = vocab_dir / "manifest.json"
    if manifest_path.exists():
        manifest = json.loads(manifest_path.read_text(encoding="utf-8"))
    else:
        manifest = {"defaultDeck": args.id, "decks": []}

    found_levels = level_priority or sorted({r["level"] for r in records})
    deck_entry = {
        "id": args.id,
        "name": args.name,
        "shortName": args.short_name or args.name,
        "badge": args.badge,
        "file": f"./vocab/{args.id}.json",
        "source": args.source or args.name,
        "description": args.description or f"共收录 {len(records)} 词。",
        "hasHeadwordFlag": bool(args.has_headword),
        "levels": [{"value": lv, "label": lv} for lv in found_levels],
    }

    decks = [d for d in manifest.get("decks", []) if d["id"] != args.id]
    decks.append(deck_entry)
    manifest["decks"] = decks
    manifest_path.write_text(json.dumps(manifest, ensure_ascii=False, indent=2), encoding="utf-8")

    print(f"✅ 已生成 {out_json}（{len(records)} 词）并注册到 {manifest_path}")


if __name__ == "__main__":
    main()

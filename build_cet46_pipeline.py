from collections import Counter
import csv
import json
import os
from pathlib import Path
import re
import shutil
import unicodedata

# 兼容本地代理环境加载 NLTK 数据
os.environ["NLTK_ALLOW_PROXIED_URLOPEN"] = "1"
import nltk

if hasattr(nltk, "pathsec"):
    nltk.pathsec.ALLOW_PROXIED_FETCH = True

from nltk.corpus import wordnet as wn
from nltk.stem import WordNetLemmatizer
import pymupdf

for pkg in ("wordnet", "omw-1.4"):
    try:
        wn.synsets("test")
    except LookupError:
        nltk.download(pkg, quiet=True)

lemmatizer = WordNetLemmatizer()

# 文件路径配置
BASE_DIR = Path(__file__).resolve().parent
DATA_DIR = BASE_DIR / "data"
PDF_PATH = BASE_DIR / "vocabulary_cet46_unlocked.pdf"
OUT_ENRICHED_JSON = BASE_DIR / "cet46_enriched.json"
OUT_FULL_JSON = DATA_DIR / "cet46_vocab_full.json"
OUT_CSV = DATA_DIR / "cet46_vocab_full.csv"
OUT_HEADWORDS_TXT = DATA_DIR / "cet46_headwords.txt"
OUT_ALL_TXT = DATA_DIR / "cet46_all.txt"

# 大纲中 "主词/-后缀"（PDF 中 '-' 被编码为 'G'）英美拼写变体精确替换表
SLASH_SUFFIX_REPLACEMENTS = {
    "er": ("or", "er"),                   # advisor/-er -> adviser
    "yse": ("yze", "yse"),                # analyze/-yse -> analyse
    "ise": ("ize", "ise"),                # realize/-ise -> realise
    "sation": ("zation", "sation"),       # organization/-sation -> organisation
    "sational": ("zational", "sational"), # organizational/-sational -> organisational
    "tre": ("ter", "tre"),                # center/-tre -> centre
    "xion": ("ction", "xion"),            # connection/-xion -> connexion
    "sy": ("zy", "sy"),                   # cozy/-sy -> cosy
    "ce": ("se", "ce"),                   # defense/-ce -> defence
    "iser": ("izer", "iser"),             # fertilizer/-iser -> fertiliser
    "bre": ("ber", "bre"),                # fiber/-bre -> fibre
    "ice": ("ise", "ice"),                # practise/-ice -> practice
}

# 修正大纲 PDF 印刷瑕疵或机械展开会生成错拼的 7 处特殊词条
EXACT_TOKEN_OVERRIDES = {
    "jewel(l)ery": ["jewelry", "jewellery"],  # 原括号展开会误生成错拼 jewelery
    "hono(u)rary": ["honorary"],              # 英美标准均为 honorary（无 honourary）
    "humo(u)rous": ["humorous"],              # 英美标准均为 humorous（无 humourous）
    "glamo(u)rous": ["glamorous"],            # 英美标准均为 glamorous
    "instal(l)ation": ["installation"],       # 英美标准均为 installation（无 instalation）
    "sober/Gre": ["sober"],                   # 疑为大纲与 somber/sombre 混淆，标准均为 sober
    "Celsius/Gcius": ["Celsius"],             # 专有名词标准拼写为 Celsius（无 Celcius）
}

# 大纲括号词中属于英美拼写/习惯差异的词条（标明类型与不含括号形对应的体系：US 或 UK）
# 类型: spelling(纯拼写可互换) | semantic(语义/语境分化) | style(风格/词形习惯)
US_UK_PAREN_META = {
    # 纯拼写变体 (-or/-our, -l/-ll, -log/-logue, -ae-/-e-, -me, -e)
    "alumin(i)um": ("spelling", "US", "UK"),
    "appal(l)": ("spelling", "UK", "US"),
    "armo(u)r": ("spelling", "US", "UK"),
    "ax(e)": ("spelling", "US", "UK"),
    "behavio(u)r": ("spelling", "US", "UK"),
    "behavio(u)ral": ("spelling", "US", "UK"),
    "catalog(ue)": ("spelling", "US", "UK"),
    "colo(u)r": ("spelling", "US", "UK"),
    "colo(u)rful": ("spelling", "US", "UK"),
    "council(l)or": ("spelling", "US", "UK"),
    "counsel(l)or": ("spelling", "US", "UK"),
    "dialog(ue)": ("spelling", "US", "UK"),
    "distil(l)": ("spelling", "UK", "US"),
    "encyclop(a)edia": ("spelling", "US", "UK"),
    "endeavo(u)r": ("spelling", "US", "UK"),
    "enrol(l)": ("spelling", "UK", "US"),
    "enrol(l)ment": ("spelling", "UK", "US"),
    "favo(u)r": ("spelling", "US", "UK"),
    "favo(u)rable": ("spelling", "US", "UK"),
    "favo(u)rite": ("spelling", "US", "UK"),
    "flavo(u)r": ("spelling", "US", "UK"),
    "fulfil(l)": ("spelling", "UK", "US"),
    "fulfil(l)ment": ("spelling", "UK", "US"),
    "glamo(u)r": ("spelling", "US", "UK"),
    "gram(me)": ("spelling", "US", "UK"),
    "harbo(u)r": ("spelling", "US", "UK"),
    "hono(u)r": ("spelling", "US", "UK"),
    "hono(u)rable": ("spelling", "US", "UK"),
    "humo(u)r": ("spelling", "US", "UK"),
    "instal(l)": ("style", "UK", "BOTH"),
    "instal(l)ment": ("spelling", "UK", "US"),
    "kilogram(me)": ("spelling", "US", "UK"),
    "labo(u)r": ("spelling", "US", "UK"),
    "marvel(l)ous": ("spelling", "US", "UK"),
    "mo(u)ld": ("spelling", "US", "UK"),
    "mo(u)ldy": ("spelling", "US", "UK"),
    "neighbo(u)r": ("spelling", "US", "UK"),
    "neighbo(u)rhood": ("spelling", "US", "UK"),
    "odo(u)r": ("spelling", "US", "UK"),
    "rigo(u)r": ("spelling", "US", "UK"),
    "rumo(u)r": ("spelling", "US", "UK"),
    "skil(l)ful": ("spelling", "UK", "US"),
    "splendo(u)r": ("spelling", "US", "UK"),
    "tumo(u)r": ("spelling", "US", "UK"),
    "vapo(u)r": ("spelling", "US", "UK"),
    "wool(l)en": ("spelling", "US", "UK"),
    # 语义/语境分化
    "program(me)": ("semantic", "BOTH", "UK"),
    "stor(e)y": ("semantic", "BOTH", "UK"),
    # 风格/习惯变体
    "afterward(s)": ("style", "US", "UK"),
    "ag(e)ing": ("style", "US", "UK"),
    "amid(st)": ("style", "US", "UK"),
    "among(st)": ("style", "US", "UK"),
    "cigaret(te)": ("style", "US", "BOTH"),
    "judg(e)ment": ("style", "US", "UK"),
    "toward(s)": ("style", "US", "UK"),
    "wag(g)on": ("style", "US", "UK"),
}

# 显式词对（含语法词性区分、语义语境分化、斜杠并行纯拼写与风格变体）
# (word1, word2, type, reg1, reg2, note1, note2)
US_UK_EXPLICIT_PAIRS = [
    # 词性/语法区分（英式严格分 n. / v.）
    ("practice", "practise", "grammar", "BOTH", "UK", "美 n.&v. / 英仅 n.", "英仅 v.（美通用 practice）"),
    ("license", "licence", "grammar", "BOTH", "UK", "美 n.&v. / 英仅 v.", "英仅 n.（美通用 license）"),
    # 语义/语境分化（仅特定义项英美不同）
    ("check", "cheque", "semantic", "BOTH", "UK", "英美通用；支票义英用 cheque", "英仅指“支票”"),
    ("story", "storey", "semantic", "BOTH", "UK", "故事英美通用；楼层义英用 storey", "英仅指“楼层”"),
    ("meter", "metre", "semantic", "BOTH", "UK", "仪表英美通用；长度“米”英用 metre", "英指长度“米”"),
    ("program", "programme", "semantic", "BOTH", "UK", "计算机程序英美通用；节目英用 programme", "英指“节目/计划”"),
    ("tire", "tyre", "semantic", "BOTH", "UK", "疲劳英美通用；轮胎义英用 tyre", "英仅指“轮胎”"),
    ("disk", "disc", "semantic", "BOTH", "BOTH", "计算机磁盘多用 disk", "光盘/圆盘多用 disc"),
    # 纯拼写变体（并行词对 + 修正后的 jewelry/jewellery）
    ("jewelry", "jewellery", "spelling", "US", "UK", "", ""),
    ("airplane", "aeroplane", "spelling", "US", "UK", "", ""),
    ("esthetic", "aesthetic", "spelling", "US", "BOTH", "", ""),
    ("esthetics", "aesthetics", "spelling", "US", "BOTH", "", ""),
    ("gray", "grey", "spelling", "US", "UK", "", ""),
    ("jail", "gaol", "spelling", "BOTH", "UK", "", "英旧式拼法"),
    ("maneuver", "manoeuvre", "spelling", "US", "UK", "", ""),
    ("math", "maths", "spelling", "US", "UK", "", ""),
    ("plow", "plough", "spelling", "US", "UK", "", ""),
    ("skeptic", "sceptic", "spelling", "US", "UK", "", ""),
    ("skeptical", "sceptical", "spelling", "US", "UK", "", ""),
    ("skepticism", "scepticism", "spelling", "US", "UK", "", ""),
    ("sulfur", "sulphur", "spelling", "US", "UK", "", ""),
    # 风格/词形习惯变体（补齐大纲中 4 组 -ward/-wards）
    ("advisor", "adviser", "style", "US", "UK", "", ""),
    ("connection", "connexion", "style", "BOTH", "UK", "", "英旧式拼法"),
    ("dispatch", "despatch", "style", "BOTH", "UK", "", ""),
    ("inquire", "enquire", "style", "BOTH", "UK", "", ""),
    ("inquiry", "enquiry", "style", "BOTH", "UK", "", ""),
    ("specialty", "speciality", "style", "US", "UK", "", ""),
    ("while", "whilst", "style", "BOTH", "UK", "", ""),
    ("backward", "backwards", "style", "US", "UK", "", ""),
    ("downward", "downwards", "style", "US", "UK", "", ""),
    ("outward", "outwards", "style", "US", "UK", "", ""),
    ("upward", "upwards", "style", "US", "UK", "", ""),
]

# 大纲仅收录单侧拼写、但实际存在英美拼写差异的漏标词条
# word -> (pair_label, type, note)
US_UK_SINGLE_SIDE = {
    "hospitalize": ("hospitalize (英: hospitalise)", "spelling", "大纲仅收美式 -ize"),
    "victimize": ("victimize (英: victimise)", "spelling", "大纲仅收美式 -ize"),
    "vigor": ("vigor (英: vigour)", "spelling", "大纲仅收美式 -or"),
    "artifact": ("artifact (英: artefact)", "spelling", "大纲仅收美式"),
    "acknowledgement": ("acknowledgement (美: acknowledgment)", "style", "大纲仅收英式带 e"),
    "analogue": ("analogue (美: analog)", "spelling", "大纲仅收英式 -logue"),
    "medieval": ("medieval (英旧: mediaeval)", "style", "英美现均常用 medieval"),
    "curb": ("curb (英路缘义: kerb)", "semantic", "“抑制”英美皆用 curb；“路缘”英用 kerb"),
    "draft": ("draft (英气流/生啤义: draught)", "semantic", "“草稿”英美皆用 draft；“气流”英用 draught"),
}

HEADER_FOOTER_PATTERNS = [
    re.compile(r"^全国大学英语四[、,]?六级考试大纲.*$"),
    re.compile(r"^词\s*表$"),
    re.compile(r"^５４１８\s*２５５１$"),
    re.compile(r"^[☑☐]+$"),
]

# 合法词条正则：允许纯字母、词中连字符(-)、词中撇号(')、词中单个空格(如 coup d'état)、重音字母(é/à/ê等)
VALID_WORD_RE = re.compile(r"^[a-zA-Z\u00C0-\u017F]+(?:[-' ][a-zA-Z\u00C0-\u017F]+)*$")
VOWEL_WHITELIST = {"bbq", "tv", "cd", "dvd", "id", "pc", "uk", "us", "un", "vip", "dj", "iq", "eq", "mr", "ms", "dr"}

POS_MAP = {
    wn.NOUN: "n.",
    wn.VERB: "v.",
    wn.ADJ: "adj.",
    wn.ADJ_SAT: "adj.",
    wn.ADV: "adv.",
}


def to_halfwidth(s: str, fix_tracker: dict | None = None) -> str:
    if "\U001001b3" in s and fix_tracker is not None:
        fix_tracker["pua_fixed"].append(s.strip())

    s = (
        s.replace("\U001001b3", "'")
        .replace("’", "'")
        .replace("‘", "'")
        .replace("‐", "-")
        .replace("–", "-")
        .replace("—", "-")
        .replace("－", "-")
        .replace("（", "(")
        .replace("）", ")")
        .replace("／", "/")
    )
    s = "".join(chr(ord(c) - 0xFEE0) if 0xFF01 <= ord(c) <= 0xFF5E else c for c in s)

    if re.search(r"(?<=[a-z])G(?=[a-z])", s):
        fixed_s = re.sub(r"(?<=[a-z])G(?=[a-z])", "-", s)
        if fix_tracker is not None:
            fix_tracker["g_hyphen_fixed"].append(f"{s.strip()} -> {fixed_s.strip()}")
        s = fixed_s

    return s


def clean_word_text(s: str) -> tuple[str, str]:
    """返回 (纯净词形, 保留同形序号的原始词形)"""
    s = to_halfwidth(s.replace("★", "")).strip()
    s = re.sub(r"\s*/\s*", "/", s)
    s = re.sub(r"\s*\(\s*", "(", s)
    s = re.sub(r"\)\s*", ")", s)
    s = re.sub(r"\s*-\s*", "-", s)
    s = re.sub(r"\s+", " ", s).strip()
    base = re.sub(r"[¹²³123]$", "", s).strip()
    return base, s


def expand_cell_variants(
    base_text: str,
    fix_tracker: dict | None = None,
    us_uk_map: dict[str, dict] | None = None,
) -> list[str]:
    """
    展开大纲单元格内的特殊写法，拆分为独立单词列表：
    - 完整外来借词短语：coup(d'état) -> ['coup d'état']
    - 印刷瑕疵纠偏：jewel(l)ery -> ['jewelry', 'jewellery']，hono(u)rary -> ['honorary'] 等
    - 词尾/词中括号缀合：act(or) -> ['act', 'actor']，exam(ination) -> ['exam', 'examination']，colo(u)r -> ['color', 'colour']
    - 斜杠英美后缀变体：practise/Gice -> ['practise', 'practice']，center/Gtre -> ['center', 'centre']
    - 斜杠并行变体：colour/color -> ['colour', 'color']
    - 空格分隔派生词：administration administrative -> ['administration', 'administrative']
    """
    if re.search(r"\bcoup\s*\(?\s*d'état\s*\)?", base_text, flags=re.IGNORECASE):
        if fix_tracker is not None:
            fix_tracker["phrase_preserved"].append(f"{base_text} -> coup d'état")
        return ["coup d'état"]

    # 仅剔除带句点的语法/地区缩写标注（避免误删正词如 sing、US、UK）
    text = re.sub(r"\b(?:AmE|BrE|pl|pp|pt|sing|etc)\.", " ", base_text)
    text = re.sub(r"\b\d+\b", " ", text)

    results = []
    # 先按空格切分，保留每个 token 内的斜杠结构以支持 "word/G<suffix>" 变体展开
    for space_tok in text.split():
        clean_tok = space_tok.strip(".,;:!?\"'")
        if clean_tok in EXACT_TOKEN_OVERRIDES:
            overrides = EXACT_TOKEN_OVERRIDES[clean_tok]
            results.extend(overrides)
            if fix_tracker is not None:
                fix_tracker["override_fixed"].append(f"{clean_tok} -> {overrides}")
            continue

        slash_parts = [p.strip(".,;:!?\"'") for p in space_tok.split("/") if p.strip(".,;:!?\"'")]
        if not slash_parts:
            continue

        prev_base = None
        for part in slash_parts:
            # 处理大纲英美拼写后缀变体（如 practise/Gice, center/Gtre, realize/Gise）
            suf_match = re.fullmatch(r"(?:-|G)([a-z]+)", part)
            if suf_match:
                suf = suf_match.group(1)
                if prev_base and suf in SLASH_SUFFIX_REPLACEMENTS:
                    old_suf, new_suf = SLASH_SUFFIX_REPLACEMENTS[suf]
                    if prev_base.lower().endswith(old_suf):
                        variant = prev_base[: -len(old_suf)] + new_suf
                        results.append(variant)
                        if us_uk_map is not None:
                            pair_label = f"{prev_base} / {variant}"
                            # 仅当未被显式词对（grammar/semantic/style）覆盖时写入默认纯拼写元数据
                            us_uk_map.setdefault(
                                prev_base.lower(),
                                {"pair": pair_label, "type": "spelling", "region": "US", "note": ""},
                            )
                            us_uk_map.setdefault(
                                variant.lower(),
                                {"pair": pair_label, "type": "spelling", "region": "UK", "note": ""},
                            )
                        if fix_tracker is not None:
                            fix_tracker["suffix_expanded"].append(f"{space_tok} -> {prev_base}, {variant}")
                        continue
                if fix_tracker is not None:
                    fix_tracker["dropped"].append(part)
                continue

            # 统一括号展开规则：所有括号均代表“可省略的字母组合”，直接生成 [不含括号词形, 含括号词形]
            m = re.fullmatch(
                r"([a-zA-Z\u00C0-\u017F-]+)\(([a-zA-Z\u00C0-\u017F]+)\)([a-zA-Z\u00C0-\u017F-]*)",
                part,
            )
            if m:
                prefix, opt, suffix = m.group(1), m.group(2), m.group(3)
                candidates = [prefix + suffix, prefix + opt + suffix]
                if us_uk_map is not None and part in US_UK_PAREN_META:
                    vtype, reg0, reg1 = US_UK_PAREN_META[part]
                    pair_label = f"{candidates[0]} / {candidates[1]}"
                    us_uk_map.setdefault(
                        candidates[0].lower(),
                        {"pair": pair_label, "type": vtype, "region": reg0, "note": ""},
                    )
                    us_uk_map.setdefault(
                        candidates[1].lower(),
                        {"pair": pair_label, "type": vtype, "region": reg1, "note": ""},
                    )
                if fix_tracker is not None:
                    fix_tracker["paren_expanded"].append(f"{part} -> {candidates}")
            else:
                candidates = [p for p in re.split(r"[()\[\]]+", part) if p]

            for c in candidates:
                w = c.strip(".,;:!?\"'-")
                if w:
                    results.append(w)
                    prev_base = w

    if len(results) > 1 and fix_tracker is not None:
        fix_tracker["multi_split"].append(f"{base_text} -> {results}")

    return results


def is_valid_word(w: str) -> bool:
    if not VALID_WORD_RE.fullmatch(w):
        return False
    w_lower = w.lower()
    if len(w) == 1 and w_lower not in ("a", "i"):
        return False
    ascii_form = unicodedata.normalize("NFKD", w_lower).encode("ascii", "ignore").decode("ascii")
    if ascii_form not in VOWEL_WHITELIST and not re.search(r"[aeiouy]", ascii_form):
        return False
    if len(w) > 22:
        return False
    return True


def extract_page_rows(page: pymupdf.Page, fix_tracker: dict) -> list[dict]:
    h = page.rect.height
    w = page.rect.width
    raw_words = page.get_text("words")

    items = []
    for x0, y0, x1, y1, text, *_ in raw_words:
        if y0 < h * 0.085 or y1 > h * 0.935:
            continue
        t = to_halfwidth(text.strip(), fix_tracker=fix_tracker)
        if not t or any(p.match(t) for p in HEADER_FOOTER_PATTERNS):
            continue
        if t.isdigit() and (x0 < w * 0.14 or x1 > w * 0.86) and len(t) >= 2:
            continue
        items.append([x0, y0, x1, y1, t])

    if not items:
        return []

    items.sort(key=lambda it: (round(it[0] / 14.0), it[1]))
    col_fixed = []
    i = 0
    while i < len(items):
        x0, y0, x1, y1, t = items[i]
        if len(t) == 1 and t not in {"I", "a", "★", "1", "2", "3"} and i + 1 < len(items):
            nx0, ny0, nx1, ny1, nt = items[i + 1]
            if len(nt) == 1 and nt not in {"★", "1", "2", "3"} and abs(nx0 - x0) < 12.0 and 0 < (ny0 - y1) < 28.0:
                chars = [t]
                cur_y1 = y1
                j = i + 1
                while j < len(items):
                    jx0, jy0, jx1, jy1, jt = items[j]
                    if (
                        len(jt) == 1
                        and jt not in {"★", "1", "2", "3"}
                        and abs(jx0 - x0) < 12.0
                        and 0 < (jy0 - cur_y1) < 28.0
                    ):
                        chars.append(jt)
                        cur_y1 = jy1
                        j += 1
                    else:
                        break
                joined_vertical = "".join(chars)
                col_fixed.append([x0, y0, x1, cur_y1, joined_vertical])
                fix_tracker["vertical_rebuilt"].append(joined_vertical)
                i = j
                continue
        col_fixed.append([x0, y0, x1, y1, t])
        i += 1

    col_fixed.sort(key=lambda it: (round(it[1] / 6.0), it[0]))
    rows = []
    for item in col_fixed:
        if rows and abs(item[1] - rows[-1]["y"]) < 6.5:
            rows[-1]["tokens"].append(item)
        else:
            rows.append({"y": item[1], "tokens": [item]})

    merged_rows = []
    pending_star = False
    for r in rows:
        toks = sorted(r["tokens"], key=lambda it: it[0])
        texts = [t[4] for t in toks]
        if texts == ["★"]:
            pending_star = True
            continue
        if pending_star:
            toks.insert(0, [toks[0][0] - 10, r["y"], toks[0][0] - 2, r["y"] + 8, "★"])
            pending_star = False
        merged_rows.append(toks)

    results = []
    for toks in merged_rows:
        has_star = any("★" in t[4] for t in toks)
        cells = []
        for x0, y0, x1, y1, t in toks:
            if t == "★":
                continue
            if cells:
                px0, py0, px1, py1, pt = cells[-1]
                is_superscript = t in {"1", "2", "3", "¹", "²", "³"} and (x0 - px1) < 12.0
                is_attached_punct = pt.endswith(("/", "-", "(")) or t.startswith(("/", "-", ")"))
                is_same_phrase = (x0 - px1) < 7.5 or is_attached_punct
                if is_superscript or is_same_phrase:
                    sep = "" if (is_superscript or is_attached_punct) else " "
                    cells[-1] = [px0, min(py0, y0), max(px1, x1), max(py1, y1), pt + sep + t]
                    continue
            cells.append([x0, y0, x1, y1, t])

        if not cells:
            continue

        level = "CET-6" if has_star else "CET-4"
        for idx, (cx0, cy0, cx1, cy1, ctext) in enumerate(cells):
            base, raw_clean = clean_word_text(ctext)
            if len(base) == 1 and base not in {"I", "a"}:
                continue
            if not re.search(r"[A-Za-z]", base):
                continue
            results.append({
                "word": base,
                "raw": raw_clean,
                "level": level,
                "is_headword": (idx == 0 and cx0 < w * 0.38),
            })

    return results


def lookup_pos_and_topics(word: str) -> tuple[list[str], list[str]]:
    w_lower = word.lower()
    ascii_lower = unicodedata.normalize("NFKD", w_lower).encode("ascii", "ignore").decode("ascii")

    candidates = [w_lower]
    if ascii_lower != w_lower:
        candidates.append(ascii_lower)
    if " " in w_lower:
        candidates.append(w_lower.replace(" ", "_"))
        candidates.append(ascii_lower.replace(" ", "_"))
    if "-" in w_lower:
        candidates.append(w_lower.replace("-", "_"))
        candidates.extend([p for p in w_lower.split("-") if len(p) > 2])
    if "'" in w_lower:
        candidates.append(w_lower.split("'")[0])

    pos_set = set()
    topic_counter = Counter()

    for cand in candidates:
        synsets = wn.synsets(cand)
        if not synsets:
            for pos_tag in (wn.NOUN, wn.VERB, wn.ADJ, wn.ADV):
                lemma = lemmatizer.lemmatize(cand, pos=pos_tag)
                synsets.extend(wn.synsets(lemma, pos=pos_tag))
        for syn in synsets:
            if syn.pos() in POS_MAP:
                pos_set.add(POS_MAP[syn.pos()])
            lex = syn.lexname().split(".")[-1]
            if lex not in ("Tops", "all", "pert"):
                topic_counter[lex] += 1
        if pos_set and cand in (w_lower, ascii_lower, w_lower.replace("-", "_"), w_lower.replace(" ", "_"), ascii_lower.replace(" ", "_")):
            break

    return (sorted(pos_set) if pos_set else ["other"]), ([t for t, _ in topic_counter.most_common(3)] or ["general"])


def unique_keep_order(seq: list[str]) -> list[str]:
    return list(dict.fromkeys(seq))


def main():
    pdf_file = PDF_PATH
    if not pdf_file.exists():
        candidates = list(BASE_DIR.glob("*unlocked*.pdf"))
        if not candidates:
            print("❌ 未找到解锁 PDF 文件，请检查项目目录:", [p.name for p in BASE_DIR.glob("*.pdf")])
            return
        pdf_file = candidates[0]

    DATA_DIR.mkdir(parents=True, exist_ok=True)
    print(f"📄 正在从源 PDF 提取: {pdf_file.name}")

    if OUT_ENRICHED_JSON.exists():
        shutil.copy2(OUT_ENRICHED_JSON, OUT_ENRICHED_JSON.with_suffix(".bak.json"))
        print(f"💾 已备份旧版数据至: {OUT_ENRICHED_JSON.with_suffix('.bak.json')}")

    fix_tracker = {
        "g_hyphen_fixed": [],
        "pua_fixed": [],
        "vertical_rebuilt": [],
        "phrase_preserved": [],
        "override_fixed": [],
        "paren_expanded": [],
        "suffix_expanded": [],
        "multi_split": [],
        "symbol_words": [],
        "accent_words": [],
        "dropped": [],
    }

    doc = pymupdf.open(pdf_file)
    all_entries = []

    for page_idx in range(1, len(doc)):
        p_num = page_idx + 1
        for entry in extract_page_rows(doc[page_idx], fix_tracker):
            entry["source_page"] = p_num
            all_entries.append(entry)

    dedup_map = {}
    for item in all_entries:
        key = item["raw"]
        if key in dedup_map:
            if item["level"] == "CET-4":
                dedup_map[key]["level"] = "CET-4"
            if item["is_headword"]:
                dedup_map[key]["is_headword"] = True
        else:
            dedup_map[key] = item

    final_list = list(dedup_map.values())
    headwords = [x for x in final_list if x["is_headword"]]
    level_all = Counter(x["level"] for x in final_list)
    level_head = Counter(x["level"] for x in headwords)

    print(f"\n📊 【阶段一：PDF 原始结构还原】")
    print(f"   - 原始全量词条（含派生词）: {len(final_list)} | CET-4: {level_all['CET-4']} | CET-6: {level_all['CET-6']}")
    print(f"   - 原始主词头（不含派生词）: {len(headwords)} | CET-4: {level_head['CET-4']} | CET-6: {level_head['CET-6']}")

    OUT_FULL_JSON.write_text(json.dumps(final_list, ensure_ascii=False, indent=2), encoding="utf-8")
    with OUT_CSV.open("w", encoding="utf-8-sig", newline="") as f:
        writer = csv.DictWriter(f, fieldnames=["word", "raw", "level", "is_headword", "source_page"])
        writer.writeheader()
        writer.writerows(final_list)
    OUT_HEADWORDS_TXT.write_text("\n".join(x["word"] for x in headwords) + "\n", encoding="utf-8")
    OUT_ALL_TXT.write_text("\n".join(x["word"] for x in final_list) + "\n", encoding="utf-8")

    us_uk_map: dict[str, dict] = {}
    for w1, w2, vtype, reg1, reg2, note1, note2 in US_UK_EXPLICIT_PAIRS:
        pair_label = f"{w1} / {w2}"
        us_uk_map[w1.lower()] = {"pair": pair_label, "type": vtype, "region": reg1, "note": note1}
        us_uk_map[w2.lower()] = {"pair": pair_label, "type": vtype, "region": reg2, "note": note2}
    for w_single, (pair_label, vtype, note) in US_UK_SINGLE_SIDE.items():
        us_uk_map.setdefault(
            w_single.lower(),
            {"pair": pair_label, "type": vtype, "region": "SINGLE", "note": note},
        )

    enriched_map = {}
    for item in final_list:
        level = item["level"]
        is_hw = item["is_headword"]
        expanded_words = expand_cell_variants(item["word"], fix_tracker=fix_tracker, us_uk_map=us_uk_map)

        if not expanded_words:
            fix_tracker["dropped"].append(item["word"])
            continue

        for w in expanded_words:
            if not is_valid_word(w):
                fix_tracker["dropped"].append(w)
                continue

            w_key = w.lower()
            if w_key in enriched_map:
                if level == "CET-4":
                    enriched_map[w_key]["level"] = "CET-4"
                if is_hw:
                    enriched_map[w_key]["is_headword"] = True
                continue

            has_symbol = bool(re.search(r"[^a-zA-Z]", w))
            has_accent = bool(re.search(r"[^\x00-\x7F]", w))
            if has_symbol:
                fix_tracker["symbol_words"].append(w)
            if has_accent:
                fix_tracker["accent_words"].append(w)

            pos_list, topics_list = lookup_pos_and_topics(w)
            enriched_map[w_key] = {
                "word": w,
                "level": level,
                "is_headword": is_hw,
                "pos": pos_list,
                "topics": topics_list,
                "has_symbol": has_symbol,
            }

    # 统一回填英美差异结构化元数据（is_us_uk, us_uk_type, us_uk_region, us_uk_pair, us_uk_note）
    for w_key, meta in us_uk_map.items():
        if w_key in enriched_map:
            enriched_map[w_key]["is_us_uk"] = True
            enriched_map[w_key]["us_uk_type"] = meta["type"]
            enriched_map[w_key]["us_uk_region"] = meta["region"]
            enriched_map[w_key]["us_uk_pair"] = meta["pair"]
            if meta["note"]:
                enriched_map[w_key]["us_uk_note"] = meta["note"]

    enriched_records = list(enriched_map.values())
    OUT_ENRICHED_JSON.write_text(json.dumps(enriched_records, ensure_ascii=False, indent=2), encoding="utf-8")

    bad_g = [r["word"] for r in enriched_records if re.search(r"[a-z]G[a-z]", r["word"])]
    bad_pua = [r["word"] for r in enriched_records if re.search(r"[\uE000-\uF8FF\U000F0000-\U0010FFFF]", r["word"])]

    g_fixed_u = unique_keep_order(fix_tracker["g_hyphen_fixed"])
    pua_fixed_u = unique_keep_order(fix_tracker["pua_fixed"])
    vert_u = unique_keep_order(fix_tracker["vertical_rebuilt"])
    phrase_u = unique_keep_order(fix_tracker["phrase_preserved"])
    paren_u = unique_keep_order(fix_tracker["paren_expanded"])
    suf_u = unique_keep_order(fix_tracker["suffix_expanded"])
    split_u = unique_keep_order(fix_tracker["multi_split"])
    sym_u = unique_keep_order(fix_tracker["symbol_words"])
    acc_u = unique_keep_order(fix_tracker["accent_words"])
    drop_u = unique_keep_order(fix_tracker["dropped"])

    print(f"\n✅ 【阶段二：前端增强词库已生成 -> {OUT_ENRICHED_JSON.name}】")
    print(f"   - 最终有效总词数: {len(enriched_records)}")
    print(f"   - CET-4 词数: {sum(1 for r in enriched_records if r['level'] == 'CET-4')}")
    print(f"   - CET-6 增量词数: {sum(1 for r in enriched_records if r['level'] == 'CET-6')}")

    print(f"\n📋 【阶段三：特殊处理词条完整清单】")
    print(f"   1. 修复 PDF 字体 'G' 错位连字符 ({len(g_fixed_u)}): {g_fixed_u}")
    print(f"   2. 修复 PDF 私有区编码 ({len(pua_fixed_u)}): {pua_fixed_u}")
    print(f"   3. 整体借词短语保护 ({len(phrase_u)}): {phrase_u}")
    print(f"   4. 括号缀合展开 ({len(paren_u)}): {paren_u[:10]} ... (共 {len(paren_u)} 组)")
    print(f"   5. 斜杠英美后缀展开 ({len(suf_u)}): {suf_u[:10]} ... (共 {len(suf_u)} 组)")
    print(f"   6. 同单元格多词/斜杠拆分 ({len(split_u)}): 共 {len(split_u)} 组")
    print(f"   7. 竖排单字母列重组 ({len(vert_u)}): {vert_u}")
    print(f"   8. 最终保留含连字符/撇号/空格/重音词条 ({len(sym_u)}): {sym_u}")
    print(f"   9. 其中含重音字母词条 ({len(acc_u)}): {acc_u}")
    print(f"  10. 过滤掉的噪声/残片去重列表 ({len(drop_u)}): {drop_u}")

    print(f"\n🔍 【阶段四：自动化回归质检】")
    print(f"   - 孤立 'G' 字符乱码数: {len(bad_g)} {'(PASS)' if not bad_g else bad_g}")
    print(f"   - 私有区字符残留数: {len(bad_pua)} {'(PASS)' if not bad_pua else bad_pua}")


if __name__ == "__main__":
    main()
"""
通用词库增强引擎（词库无关）：
为任意标准词条流 [(word, level, is_headword), ...] 统一补全：
- NLTK WordNet 词性 (pos) 与 15 个高精度场景主题 (topics，SemCor 主义项门禁)
- wordfreq Zipf 日常使用频次 (zipf) 与四档频次标签 (freq_tier)
- 英美拼写 / 语法 / 语义 / 风格四层元数据 (is_us_uk, us_uk_type, us_uk_region, us_uk_pair, us_uk_note)
- 特殊符号标记 (has_symbol) 与回归质检
"""

from collections import Counter
import math
import os
import re
import unicodedata

os.environ["NLTK_ALLOW_PROXIED_URLOPEN"] = "1"
import nltk

if hasattr(nltk, "pathsec"):
    nltk.pathsec.ALLOW_PROXIED_FETCH = True

from nltk.corpus import wordnet as wn
from nltk.stem import WordNetLemmatizer
from wordfreq import word_frequency, zipf_frequency

from pipeline.irregular_verbs import assign_irregular_verbs

for _pkg in ("wordnet", "omw-1.4"):
    try:
        wn.synsets("test")
    except LookupError:
        nltk.download(_pkg, quiet=True)

lemmatizer = WordNetLemmatizer()

VALID_WORD_RE = re.compile(r"^[a-zA-Z\u00C0-\u017F]+(?:(?:' |[-' .])[a-zA-Z\u00C0-\u017F]+)*\.?$")
VOWEL_WHITELIST = {"bbq", "tv", "cd", "dvd", "id", "pc", "uk", "us", "un", "vip", "dj", "iq", "eq", "mr", "mrs", "ms", "dr", "cv", "ph", "pm", "p.m.", "cpc", "prc", "tcm"}

POS_MAP = {
    wn.NOUN: "n.",
    wn.VERB: "v.",
    wn.ADJ: "adj.",
    wn.ADJ_SAT: "adj.",
    wn.ADV: "adv.",
}

DOMAIN_TO_TOPIC = {
    "medicine": "health", "pathology": "health", "anatomy": "health",
    "pharmacology": "health", "physiology": "health", "surgery": "health",
    "dentistry": "health", "psychiatry": "health", "immunology": "health",
    "law": "politics_law", "jurisprudence": "politics_law", "politics": "politics_law",
    "government": "politics_law", "military": "politics_law", "armed_forces": "politics_law",
    "diplomacy": "politics_law", "crime": "politics_law",
    "economics": "business_finance", "finance": "business_finance",
    "commerce": "business_finance", "business": "business_finance",
    "accounting": "business_finance", "banking": "business_finance",
    "stock_market": "business_finance", "taxation": "business_finance",
    "computer_science": "science_tech", "technology": "science_tech",
    "electronics": "science_tech", "engineering": "science_tech",
    "physics": "science_tech", "chemistry": "science_tech",
    "mathematics": "science_tech", "geometry": "science_tech",
    "algebra": "science_tech", "statistics": "science_tech",
    "astronomy": "science_tech", "electricity": "science_tech",
    "mechanics": "science_tech", "optics": "science_tech",
    "telecommunication": "science_tech",
    "education": "education_academic", "academia": "education_academic",
    "linguistics": "education_academic", "grammar": "education_academic",
    "philosophy": "education_academic", "logic": "education_academic",
    "history": "education_academic", "archaeology": "education_academic",
    "music": "arts_media", "art": "arts_media", "fine_arts": "arts_media",
    "literature": "arts_media", "theater": "arts_media", "theatre": "arts_media",
    "cinema": "arts_media", "film": "arts_media", "painting": "arts_media",
    "sculpture": "arts_media", "photography": "arts_media", "dance": "arts_media",
    "journalism": "arts_media", "broadcasting": "arts_media", "television": "arts_media",
    "sport": "sports_leisure", "sports": "sports_leisure", "game": "sports_leisure",
    "athletics": "sports_leisure", "football": "sports_leisure", "baseball": "sports_leisure",
    "basketball": "sports_leisure", "tennis": "sports_leisure", "golf": "sports_leisure",
    "boxing": "sports_leisure", "chess": "sports_leisure", "card_game": "sports_leisure",
    "cricket": "sports_leisure", "hockey": "sports_leisure", "swimming": "sports_leisure",
    "cooking": "food_dining", "gastronomy": "food_dining",
    "clothing": "clothing_appearance", "fashion": "clothing_appearance",
    "sewing": "clothing_appearance", "textile": "clothing_appearance",
    "architecture": "home_building", "carpentry": "home_building", "plumbing": "home_building",
    "nautical": "transport_geo", "aviation": "transport_geo", "aeronautics": "transport_geo",
    "railroad": "transport_geo", "automotive": "transport_geo", "geography": "transport_geo",
    "geology": "nature_bio", "meteorology": "nature_bio", "biology": "nature_bio",
    "botany": "nature_bio", "zoology": "nature_bio", "ecology": "nature_bio",
    "agriculture": "nature_bio", "forestry": "nature_bio",
    "psychology": "emotion_mind", "psychoanalysis": "emotion_mind",
    "sociology": "society_people", "anthropology": "society_people",
    "religion": "society_people", "christianity": "society_people",
    "theology": "society_people", "mythology": "society_people",
}

HYPERNYM_TO_TOPIC = {
    "clothing.n.01": "clothing_appearance", "garment.n.01": "clothing_appearance",
    "footwear.n.02": "clothing_appearance", "fabric.n.01": "clothing_appearance",
    "jewelry.n.01": "clothing_appearance", "cosmetic.n.01": "clothing_appearance",
    "headgear.n.01": "clothing_appearance",
    "vehicle.n.01": "transport_geo", "conveyance.n.03": "transport_geo",
    "road.n.01": "transport_geo", "geographical_area.n.01": "transport_geo",
    "body_of_water.n.01": "transport_geo", "geological_formation.n.01": "transport_geo",
    "travel.n.01": "transport_geo", "journey.n.01": "transport_geo",
    "vessel.n.02": "transport_geo", "aircraft.n.01": "transport_geo",
    "building.n.01": "home_building", "housing.n.01": "home_building",
    "room.n.01": "home_building", "furniture.n.01": "home_building",
    "furnishing.n.02": "home_building", "home_appliance.n.01": "home_building",
    "kitchenware.n.01": "home_building", "tableware.n.01": "home_building",
    "building_material.n.01": "home_building",
    "machine.n.01": "science_tech", "tool.n.01": "science_tech",
    "electronic_equipment.n.01": "science_tech", "computer.n.01": "science_tech",
    "software.n.01": "science_tech", "scientific_instrument.n.01": "science_tech",
    "measuring_instrument.n.01": "science_tech", "chemical_element.n.01": "science_tech",
    "chemical_compound.n.01": "science_tech", "metal.n.01": "science_tech",
    "mineral.n.01": "science_tech", "scientific_discipline.n.01": "science_tech",
    "food.n.01": "food_dining", "food.n.02": "food_dining",
    "beverage.n.01": "food_dining", "dish.n.02": "food_dining",
    "fruit.n.01": "food_dining", "vegetable.n.01": "food_dining",
    "meal.n.01": "food_dining", "meat.n.01": "food_dining", "grain.n.02": "food_dining",
    "disease.n.01": "health", "illness.n.01": "health", "symptom.n.01": "health",
    "injury.n.01": "health", "medicine.n.02": "health", "drug.n.01": "health",
    "medical_care.n.01": "health", "body_part.n.01": "health",
    "organ.n.01": "health", "anatomical_structure.n.01": "health",
    "health_professional.n.01": "health",
    "animal.n.01": "nature_bio", "plant.n.02": "nature_bio",
    "atmospheric_phenomenon.n.01": "nature_bio", "weather.n.01": "nature_bio",
    "celestial_body.n.01": "nature_bio", "natural_phenomenon.n.01": "nature_bio",
    "soil.n.02": "nature_bio", "rock.n.01": "nature_bio",
    "money.n.01": "business_finance", "currency.n.01": "business_finance",
    "commerce.n.01": "business_finance", "enterprise.n.02": "business_finance",
    "business_activity.n.01": "business_finance", "financial_institution.n.01": "business_finance",
    "tax.n.01": "business_finance", "income.n.01": "business_finance",
    "trade.n.01": "business_finance", "payment.n.01": "business_finance",
    "debt.n.01": "business_finance", "commodity.n.01": "business_finance",
    "law.n.01": "politics_law", "legal_document.n.01": "politics_law",
    "crime.n.01": "politics_law", "court.n.01": "politics_law",
    "government.n.01": "politics_law", "polity.n.02": "politics_law",
    "politics.n.01": "politics_law", "weapon.n.01": "politics_law",
    "military_unit.n.01": "politics_law", "military_personnel.n.01": "politics_law",
    "war.n.01": "politics_law", "politician.n.02": "politics_law",
    "punishment.n.01": "politics_law",
    "educational_institution.n.01": "education_academic", "school.n.01": "education_academic",
    "academic_degree.n.01": "education_academic", "humanistic_discipline.n.01": "education_academic",
    "language.n.01": "education_academic", "book.n.01": "education_academic",
    "examination.n.02": "education_academic", "educator.n.01": "education_academic",
    "student.n.01": "education_academic",
    "art.n.01": "arts_media", "musical_instrument.n.01": "arts_media",
    "music.n.01": "arts_media", "literature.n.02": "arts_media",
    "work_of_art.n.01": "arts_media", "entertainment.n.01": "arts_media",
    "publication.n.01": "arts_media", "broadcast.n.02": "arts_media",
    "artist.n.01": "arts_media", "performer.n.01": "arts_media",
    "sport.n.01": "sports_leisure", "game.n.01": "sports_leisure",
    "contest.n.01": "sports_leisure", "athlete.n.01": "sports_leisure",
    "plaything.n.01": "sports_leisure",
    "feeling.n.01": "emotion_mind", "emotion.n.01": "emotion_mind",
    "mental_state.n.01": "emotion_mind",
    "relative.n.01": "society_people", "family.n.01": "society_people",
    "community.n.01": "society_people", "social_relation.n.01": "society_people",
    "religion.n.01": "society_people", "ceremony.n.01": "society_people",
    "time_period.n.01": "time_quantity", "time_unit.n.01": "time_quantity",
    "calendar_month.n.01": "time_quantity", "day_of_the_week.n.01": "time_quantity",
    "unit_of_measurement.n.01": "time_quantity", "number.n.02": "time_quantity",
}

CONCRETE_LEX_TO_TOPIC = {
    "noun.food": "food_dining",
    "noun.animal": "nature_bio",
    "noun.plant": "nature_bio",
    "verb.weather": "nature_bio",
    "noun.body": "health",
    "noun.feeling": "emotion_mind",
    "verb.emotion": "emotion_mind",
    "noun.time": "time_quantity",
}

FUNCTION_WORDS = {
    "a", "an", "the", "as", "at", "by", "for", "from", "in", "into", "of", "off", "on", "onto",
    "out", "over", "per", "to", "under", "up", "upon", "via", "with", "within", "without",
    "and", "but", "or", "nor", "so", "yet", "if", "than", "that", "though", "although", "while",
    "i", "me", "my", "we", "us", "you", "he", "him", "she", "her", "it", "they", "them",
    "be", "is", "are", "was", "were", "do", "does", "did", "have", "has", "had",
    "can", "could", "may", "might", "must", "shall", "should", "will", "would",
    "no", "not", "yes", "all", "any", "each", "every", "some", "such", "own", "same", "other",
}

# 通用英美拼写/语法/语义/风格词对表（可被任意新词库复用）
US_UK_EXPLICIT_PAIRS = [
    ("practice", "practise", "grammar", "BOTH", "UK", "美 n.&v. / 英仅 n.", "英仅 v.（美通用 practice）"),
    ("license", "licence", "grammar", "BOTH", "UK", "美 n.&v. / 英仅 v.", "英仅 n.（美通用 license）"),
    ("check", "cheque", "semantic", "BOTH", "UK", "英美通用；支票义英用 cheque", "英仅指“支票”"),
    ("story", "storey", "semantic", "BOTH", "UK", "故事英美通用；楼层义英用 storey", "英仅指“楼层”"),
    ("meter", "metre", "semantic", "BOTH", "UK", "仪表英美通用；长度“米”英用 metre", "英指长度“米”"),
    ("program", "programme", "semantic", "BOTH", "UK", "计算机程序英美通用；节目英用 programme", "英指“节目/计划”"),
    ("tire", "tyre", "semantic", "BOTH", "UK", "疲劳英美通用；轮胎义英用 tyre", "英仅指“轮胎”"),
    ("disk", "disc", "semantic", "BOTH", "BOTH", "计算机磁盘多用 disk", "光盘/圆盘多用 disc"),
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


def is_valid_word(w: str) -> bool:
    if not VALID_WORD_RE.fullmatch(w):
        return False
    w_lower = w.lower()
    if len(w) == 1 and w_lower not in ("a", "i"):
        return False
    ascii_form = unicodedata.normalize("NFKD", w_lower).encode("ascii", "ignore").decode("ascii")
    if ascii_form not in VOWEL_WHITELIST and not w.isupper() and not re.search(r"[aeiouy]", ascii_form):
        return False
    if len(w) > 40:
        return False
    return True


def _synset_scene_hits(syn) -> list[tuple[str, float]]:
    hits = []
    for dom in syn.topic_domains():
        dom_name = dom.name().split(".")[0]
        if dom_name in DOMAIN_TO_TOPIC:
            hits.append((DOMAIN_TO_TOPIC[dom_name], 2.5))
    ancestors = {syn.name()}
    for anc in syn.closure(lambda s: s.hypernyms()):
        ancestors.add(anc.name())
    for anc_name in ancestors:
        if anc_name in HYPERNYM_TO_TOPIC:
            hits.append((HYPERNYM_TO_TOPIC[anc_name], 1.6))
    if not hits:
        lex = syn.lexname()
        if lex in CONCRETE_LEX_TO_TOPIC:
            hits.append((CONCRETE_LEX_TO_TOPIC[lex], 1.0))
    return hits


def _lemma_freq(syn, cand: str) -> int:
    return sum(l.count() for l in syn.lemmas() if l.name().lower() == cand)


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
    primary_synsets = []
    matched_cand = w_lower

    for cand in candidates:
        synsets = wn.synsets(cand)
        if not synsets:
            for pos_tag in (wn.NOUN, wn.VERB, wn.ADJ, wn.ADV):
                lemma = lemmatizer.lemmatize(cand, pos=pos_tag)
                synsets.extend(wn.synsets(lemma, pos=pos_tag))
        for syn in synsets:
            if syn.pos() in POS_MAP:
                pos_set.add(POS_MAP[syn.pos()])
        if synsets and not primary_synsets and cand in (w_lower, ascii_lower, w_lower.replace("-", "_"), w_lower.replace(" ", "_"), ascii_lower.replace(" ", "_")):
            primary_synsets = synsets
            matched_cand = cand
        if pos_set and cand in (w_lower, ascii_lower, w_lower.replace("-", "_"), w_lower.replace(" ", "_"), ascii_lower.replace(" ", "_")):
            break

    pos_out = sorted(pos_set) if pos_set else ["other"]

    if w_lower in FUNCTION_WORDS or not primary_synsets:
        return pos_out, ["general"]

    ranked = sorted(primary_synsets, key=lambda s: _lemma_freq(s, matched_cand), reverse=True)
    top_freq = _lemma_freq(ranked[0], matched_cand)
    primary_hits = _synset_scene_hits(ranked[0])
    if not primary_hits and top_freq >= 2:
        return pos_out, ["general"]

    scores = Counter()
    for idx, syn in enumerate(ranked[:2]):
        f = _lemma_freq(syn, matched_cand)
        if idx == 1 and top_freq >= 3 and f < top_freq * 0.25:
            continue
        w = 1.0 if idx == 0 else 0.45
        for t, s_val in _synset_scene_hits(syn):
            scores[t] += w * s_val

    if not scores:
        return pos_out, ["general"]

    best_topic, best_score = scores.most_common(1)[0]
    return pos_out, ([best_topic] if best_score >= 0.9 else ["general"])


def build_default_us_uk_map() -> dict[str, dict]:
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
    return us_uk_map


def enrich_records(
    entries: list[dict],
    level_priority: list[str] | None = None,
    us_uk_map: dict[str, dict] | None = None,
) -> list[dict]:
    """
    将标准词条列表 [{"word": str, "level": str, "is_headword": bool}, ...] 增强为前端 JSON 结构。
    - level_priority: 级别优先级顺序（靠前的优先级更高，如 ["CET-4", "CET-6"] 或 ["A1", "A2", "B1", "B2", "C1"]）
    """
    prio_rank = {lvl: idx for idx, lvl in enumerate(level_priority or [])}
    us_uk = us_uk_map if us_uk_map is not None else build_default_us_uk_map()

    enriched_map: dict[str, dict] = {}
    for item in entries:
        w = str(item.get("word", "")).strip()
        if not w or not is_valid_word(w):
            continue
        lvl = str(item.get("level", "Default")).strip() or "Default"
        is_hw = bool(item.get("is_headword", True))
        w_key = w.lower()

        if w_key in enriched_map:
            existing = enriched_map[w_key]
            if prio_rank:
                old_r = prio_rank.get(existing["level"], 999)
                new_r = prio_rank.get(lvl, 999)
                if new_r < old_r:
                    existing["level"] = lvl
            if is_hw:
                existing["is_headword"] = True
            continue

        has_symbol = bool(re.search(r"[^a-zA-Z]", w))
        pos_list, topics_list = lookup_pos_and_topics(w)
        if item.get("pos_override"):
            pos_list = list(item["pos_override"])
        enriched_map[w_key] = {
            "word": w,
            "level": lvl,
            "is_headword": is_hw,
            "pos": pos_list,
            "topics": topics_list,
            "has_symbol": has_symbol,
        }

    # 回填英美差异元数据
    for w_key, meta in us_uk.items():
        if w_key in enriched_map:
            enriched_map[w_key]["is_us_uk"] = True
            enriched_map[w_key]["us_uk_type"] = meta["type"]
            enriched_map[w_key]["us_uk_region"] = meta["region"]
            enriched_map[w_key]["us_uk_pair"] = meta["pair"]
            if meta.get("note"):
                enriched_map[w_key]["us_uk_note"] = meta["note"]

    # 计算 wordfreq 词元聚合 Zipf 日常使用频次
    assign_zipf_tiers(enriched_map.values())
    # 标注英语不规则动词及其过去式/过去分词/规律分型
    assign_irregular_verbs(enriched_map.values())

    return list(enriched_map.values())


LEMMA_STOP_FORMS = {
    "as", "is", "us", "in", "on", "at", "to", "of", "or", "by", "he", "we", "me", "my",
    "no", "so", "up", "do", "go", "be", "an", "am", "if", "it", "its", "his", "her",
    "was", "has", "had", "are", "for", "not", "but", "can", "all", "one", "out", "new",
    "now", "way", "may", "day", "man", "men", "red", "bed", "led", "fed", "wed",
    "sing", "ring", "king", "wing", "thing", "bring", "string", "spring", "swing",
    "sting", "sling", "fling", "cling",
}


def compute_lemma_zipf(word: str, pos_list=None, us_uk_pair: str = "") -> float:
    """
    计算词元聚合 Zipf 日常使用频次：
    合并原形、英美拼写变体及常见屈折变化（复数/时态/分词/比较级）的线性出现概率后再转回 Zipf，
    避免 firework/fireworks、congratulation/congratulations、fascinate/fascinating 等因只查单数原形而被误判为生僻词。
    """
    w = (word or "").lower().strip()
    if not w:
        return 0.0
    forms = {w}
    if us_uk_pair and " / " in us_uk_pair:
        for p in us_uk_pair.split(" / "):
            p = p.strip().lower()
            if p:
                forms.add(p)

    if " " not in w and "-" not in w and len(w) >= 3 and w.isalpha():
        pos_set = set(pos_list or [])
        cands = []
        if "n." in pos_set or not pos_set:
            if w.endswith(("s", "x", "z", "ch", "sh")):
                cands.append(w + "es")
            elif w.endswith("y") and len(w) >= 4 and w[-2] not in "aeiou":
                cands.append(w[:-1] + "ies")
            elif w.endswith("f") and not w.endswith("ff"):
                cands.extend([w + "s", w[:-1] + "ves"])
            elif w.endswith("fe"):
                cands.extend([w + "s", w[:-2] + "ves"])
            else:
                cands.append(w + "s")
        if "v." in pos_set:
            if w.endswith(("s", "x", "z", "ch", "sh")):
                cands.extend([w + "es", w + "ed", w + "ing"])
            elif w.endswith("e") and not w.endswith("ee"):
                cands.extend([w + "s", w + "d", w[:-1] + "ing"])
            elif w.endswith("y") and len(w) >= 4 and w[-2] not in "aeiou":
                cands.extend([w[:-1] + "ies", w[:-1] + "ied", w + "ing"])
            else:
                cands.extend([w + "s", w + "ed", w + "ing"])
                if len(w) >= 3 and w[-1] not in "aeiouwxy" and w[-2] in "aeiou" and w[-3] not in "aeiou":
                    cands.extend([w + w[-1] + "ed", w + w[-1] + "ing"])
        if "adj." in pos_set and len(w) <= 8:
            if w.endswith("e"):
                cands.extend([w + "r", w + "st"])
            elif w.endswith("y") and len(w) >= 4 and w[-2] not in "aeiou":
                cands.extend([w[:-1] + "ier", w[:-1] + "iest"])
            else:
                cands.extend([w + "er", w + "est"])

        for f in cands:
            if f not in LEMMA_STOP_FORMS and f != w and word_frequency(f, "en") > 0:
                forms.add(f)

    total_p = sum(word_frequency(f, "en") for f in forms)
    base_z = zipf_frequency(w, "en")
    if total_p <= 0:
        return round(base_z, 2)
    return round(max(base_z, math.log10(total_p) + 9.0), 2)


def assign_zipf_tiers(records):
    for rec in records:
        pair = rec.get("us_uk_pair", "") if rec.get("us_uk_type") == "spelling" else ""
        z = compute_lemma_zipf(rec["word"], rec.get("pos"), pair)
        rec["zipf"] = z
        if z >= 5.0:
            rec["freq_tier"] = "core"
        elif z >= 4.0:
            rec["freq_tier"] = "common"
        elif z >= 3.0:
            rec["freq_tier"] = "medium"
        else:
            rec["freq_tier"] = "rare"

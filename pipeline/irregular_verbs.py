"""
权威英语不规则动词词表与规律分型引擎（~190 词）：
- 完整覆盖《义务教育英语课程标准（2022年版）》不规则动词表（106 词）
- 补齐 CET-4/6、Oxford 3000/5000 与 CEFR-J 常见进阶不规则动词（~85 词）
- 自动归类四大教学规律分型：AAA / ABB / ABA / ABC
"""

# 格式: base: (past, past_participle)
IRREGULAR_VERBS: dict[str, tuple[str, str]] = {
    # === 2022 新课标 106 核心不规则动词 ===
    "awake": ("awoke", "awoken"),
    "be": ("was / were", "been"),
    "bear": ("bore", "born / borne"),
    "beat": ("beat", "beaten"),
    "become": ("became", "become"),
    "begin": ("began", "begun"),
    "bleed": ("bled", "bled"),
    "blow": ("blew", "blown"),
    "break": ("broke", "broken"),
    "bring": ("brought", "brought"),
    "build": ("built", "built"),
    "burn": ("burnt / burned", "burnt / burned"),
    "buy": ("bought", "bought"),
    "can": ("could", "—"),
    "catch": ("caught", "caught"),
    "choose": ("chose", "chosen"),
    "come": ("came", "come"),
    "cost": ("cost", "cost"),
    "cut": ("cut", "cut"),
    "deal": ("dealt", "dealt"),
    "dig": ("dug", "dug"),
    "do": ("did", "done"),
    "draw": ("drew", "drawn"),
    "dream": ("dreamt / dreamed", "dreamt / dreamed"),
    "drink": ("drank", "drunk"),
    "drive": ("drove", "driven"),
    "eat": ("ate", "eaten"),
    "fall": ("fell", "fallen"),
    "feed": ("fed", "fed"),
    "feel": ("felt", "felt"),
    "fight": ("fought", "fought"),
    "find": ("found", "found"),
    "fly": ("flew", "flown"),
    "forget": ("forgot", "forgotten"),
    "freeze": ("froze", "frozen"),
    "get": ("got", "got / gotten"),
    "give": ("gave", "given"),
    "go": ("went", "gone"),
    "grow": ("grew", "grown"),
    "hang": ("hung", "hung"),
    "have": ("had", "had"),
    "hear": ("heard", "heard"),
    "hide": ("hid", "hidden"),
    "hit": ("hit", "hit"),
    "hold": ("held", "held"),
    "hurt": ("hurt", "hurt"),
    "keep": ("kept", "kept"),
    "know": ("knew", "known"),
    "lay": ("laid", "laid"),
    "lead": ("led", "led"),
    "learn": ("learnt / learned", "learnt / learned"),
    "leave": ("left", "left"),
    "lend": ("lent", "lent"),
    "let": ("let", "let"),
    "lie": ("lay", "lain"),
    "light": ("lit / lighted", "lit / lighted"),
    "lose": ("lost", "lost"),
    "make": ("made", "made"),
    "may": ("might", "—"),
    "mean": ("meant", "meant"),
    "meet": ("met", "met"),
    "mistake": ("mistook", "mistaken"),
    "must": ("must", "—"),
    "pay": ("paid", "paid"),
    "put": ("put", "put"),
    "read": ("read", "read"),
    "ride": ("rode", "ridden"),
    "ring": ("rang", "rung"),
    "rise": ("rose", "risen"),
    "run": ("ran", "run"),
    "say": ("said", "said"),
    "see": ("saw", "seen"),
    "sell": ("sold", "sold"),
    "send": ("sent", "sent"),
    "set": ("set", "set"),
    "shake": ("shook", "shaken"),
    "shall": ("should", "—"),
    "shine": ("shone", "shone"),
    "shoot": ("shot", "shot"),
    "show": ("showed", "shown"),
    "shut": ("shut", "shut"),
    "sing": ("sang", "sung"),
    "sit": ("sat", "sat"),
    "sleep": ("slept", "slept"),
    "smell": ("smelt / smelled", "smelt / smelled"),
    "speak": ("spoke", "spoken"),
    "speed": ("sped / speeded", "sped / speeded"),
    "spell": ("spelt / spelled", "spelt / spelled"),
    "spend": ("spent", "spent"),
    "spread": ("spread", "spread"),
    "stand": ("stood", "stood"),
    "steal": ("stole", "stolen"),
    "stick": ("stuck", "stuck"),
    "sweep": ("swept", "swept"),
    "swim": ("swam", "swum"),
    "take": ("took", "taken"),
    "teach": ("taught", "taught"),
    "tell": ("told", "told"),
    "think": ("thought", "thought"),
    "throw": ("threw", "thrown"),
    "understand": ("understood", "understood"),
    "wake": ("woke", "woken"),
    "wear": ("wore", "worn"),
    "will": ("would", "—"),
    "win": ("won", "won"),
    "write": ("wrote", "written"),

    # === CET-4/6 & Oxford 5000 & CEFR-J 进阶不规则动词 ===
    "arise": ("arose", "arisen"),
    "babysit": ("babysat", "babysat"),
    "bend": ("bent", "bent"),
    "bet": ("bet", "bet"),
    "bid": ("bid", "bid"),
    "bind": ("bound", "bound"),
    "bite": ("bit", "bitten"),
    "breed": ("bred", "bred"),
    "broadcast": ("broadcast", "broadcast"),
    "burst": ("burst", "burst"),
    "cast": ("cast", "cast"),
    "cling": ("clung", "clung"),
    "clothe": ("clad / clothed", "clad / clothed"),
    "creep": ("crept", "crept"),
    "dive": ("dived / dove", "dived"),
    "dwell": ("dwelt / dwelled", "dwelt / dwelled"),
    "flee": ("fled", "fled"),
    "fling": ("flung", "flung"),
    "forbid": ("forbade", "forbidden"),
    "forecast": ("forecast", "forecast"),
    "foresee": ("foresaw", "foreseen"),
    "forgive": ("forgave", "forgiven"),
    "forsake": ("forsook", "forsaken"),
    "grind": ("ground", "ground"),
    "input": ("input", "input"),
    "kneel": ("knelt / kneeled", "knelt / kneeled"),
    "knit": ("knit / knitted", "knit / knitted"),
    "lean": ("leant / leaned", "leant / leaned"),
    "leap": ("leapt / leaped", "leapt / leaped"),
    "mislead": ("misled", "misled"),
    "misunderstand": ("misunderstood", "misunderstood"),
    "mow": ("mowed", "mown / mowed"),
    "offset": ("offset", "offset"),
    "outgrow": ("outgrew", "outgrown"),
    "output": ("output", "output"),
    "overcome": ("overcame", "overcome"),
    "overdo": ("overdid", "overdone"),
    "overhear": ("overheard", "overheard"),
    "override": ("overrode", "overridden"),
    "oversee": ("oversaw", "overseen"),
    "overtake": ("overtook", "overtaken"),
    "overthrow": ("overthrew", "overthrown"),
    "prove": ("proved", "proven / proved"),
    "quit": ("quit", "quit"),
    "rebuild": ("rebuilt", "rebuilt"),
    "redo": ("redid", "redone"),
    "remake": ("remade", "remade"),
    "repay": ("repaid", "repaid"),
    "reset": ("reset", "reset"),
    "retell": ("retold", "retold"),
    "rewrite": ("rewrote", "rewritten"),
    "rid": ("rid", "rid"),
    "saw": ("sawed", "sawn / sawed"),
    "seek": ("sought", "sought"),
    "sew": ("sewed", "sewn / sewed"),
    "shed": ("shed", "shed"),
    "shrink": ("shrank", "shrunk"),
    "sink": ("sank", "sunk"),
    "slay": ("slew", "slain"),
    "slide": ("slid", "slid"),
    "sling": ("slung", "slung"),
    "slit": ("slit", "slit"),
    "sow": ("sowed", "sown / sowed"),
    "spin": ("spun", "spun"),
    "spit": ("spat", "spat"),
    "split": ("split", "split"),
    "spoil": ("spoilt / spoiled", "spoilt / spoiled"),
    "spring": ("sprang", "sprung"),
    "sting": ("stung", "stung"),
    "stink": ("stank", "stunk"),
    "stride": ("strode", "stridden"),
    "strike": ("struck", "struck"),
    "string": ("strung", "strung"),
    "strive": ("strove", "striven"),
    "swear": ("swore", "sworn"),
    "swell": ("swelled", "swollen / swelled"),
    "swing": ("swung", "swung"),
    "tear": ("tore", "torn"),
    "thrust": ("thrust", "thrust"),
    "tread": ("trod", "trodden"),
    "undergo": ("underwent", "undergone"),
    "underlie": ("underlay", "underlain"),
    "undertake": ("undertook", "undertaken"),
    "undo": ("undid", "undone"),
    "unwind": ("unwound", "unwound"),
    "uphold": ("upheld", "upheld"),
    "upset": ("upset", "upset"),
    "weave": ("wove", "woven"),
    "weep": ("wept", "wept"),
    "wet": ("wet / wetted", "wet / wetted"),
    "wind": ("wound", "wound"),
    "withdraw": ("withdrew", "withdrawn"),
    "withhold": ("withheld", "withheld"),
    "withstand": ("withstood", "withstood"),
    "wring": ("wrung", "wrung"),
}


def classify_pattern(base: str, past: str, pp: str) -> str:
    b = base.lower().strip()
    p1 = past.split("/")[0].strip().lower()
    p2 = pp.split("/")[0].strip().lower()
    if p2 == "—":
        return "AAA" if b == p1 else "ABC"
    if b == p1 and p1 == p2:
        return "AAA"
    if b != p1 and p1 == p2:
        return "ABB"
    if b == p2 and b != p1:
        return "ABA"
    return "ABC"


MODAL_VERBS = {"can", "may", "must", "shall", "will"}


def assign_irregular_verbs(records) -> None:
    for rec in records:
        raw_word = (rec.get("word") or "").strip()
        key = raw_word.lower()
        pos_list = rec.get("pos") or []
        # 严格门禁：仅对具备动词词性（或小写情态动词）的词条打标，避免把五月 May、春天 spring、潮湿 wet 等名词/形容词误标为不规则动词
        is_verb_entry = ("v." in pos_list) or (raw_word in MODAL_VERBS)
        if key in IRREGULAR_VERBS and is_verb_entry and raw_word != "May":
            past, pp = IRREGULAR_VERBS[key]
            rec["is_irregular"] = True
            rec["irr_past"] = past
            rec["irr_pp"] = pp
            rec["irr_pattern"] = classify_pattern(key, past, pp)
        else:
            rec.pop("is_irregular", None)
            rec.pop("irr_past", None)
            rec.pop("irr_pp", None)
            rec.pop("irr_pattern", None)

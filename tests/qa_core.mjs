import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import {
  applyFilterPipeline,
  createDefaultFilter,
  createDefaultFormat,
  createDefaultSample,
  decodeShareParams,
  encodeShareParams,
  migrateFiltersForDeck,
  normalizeFontScale,
  normalizeWordRecord,
  orderAndFormatWords,
  selectExportSlice,
  serializeWords,
  validateInputs,
} from "../js/core.js";

const BASE = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const cetRaw = JSON.parse(fs.readFileSync(path.join(BASE, "vocab/cet46.json"), "utf-8"));
const oxRaw = JSON.parse(fs.readFileSync(path.join(BASE, "vocab/oxford5000_uk.json"), "utf-8"));
const manifest = JSON.parse(fs.readFileSync(path.join(BASE, "vocab/manifest.json"), "utf-8"));

const cetRecs = cetRaw.map((r, i) => normalizeWordRecord(r, i));
const oxRecs = oxRaw.map((r, i) => normalizeWordRecord(r, i));

// QA-01: Same-category OR (n. OR v.), cross-category AND (length 5..10)
{
  const f = { ...createDefaultFilter(), pos: ["n.", "v."], minLen: "5", maxLen: "10" };
  const { matched } = applyFilterPipeline(cetRecs, f);
  assert(matched.length > 0, "QA-01 should match words");
  for (const w of matched) {
    assert(w.pos.includes("n.") || w.pos.includes("v."), `QA-01 POS fail: ${w.word}`);
    assert(w.length >= 5 && w.length <= 10, `QA-01 length fail: ${w.word}`);
  }
  console.log(`PASS QA-01: (n. OR v.) AND len[5,10] -> ${matched.length} words`);
}

// QA-02: Invalid min > max and invalid regex must fail validation
{
  const f1 = { ...createDefaultFilter(), minLen: "10", maxLen: "5" };
  const v1 = validateInputs(f1, createDefaultSample());
  assert.equal(v1.valid, false);
  assert(v1.errors.length, "QA-02 should flag min > max");

  const f2 = { ...createDefaultFilter(), keyword: "[unclosed", regexMode: true };
  const v2 = validateInputs(f2, createDefaultSample());
  assert.equal(v2.valid, false);
  assert(v2.errors.keyword, "QA-02 should flag invalid regex");

  // Literal mode accepts '[' safely!
  const f3 = { ...createDefaultFilter(), keyword: "[unclosed", regexMode: false };
  const v3 = validateInputs(f3, createDefaultSample());
  assert.equal(v3.valid, true);
  console.log("PASS QA-02: min>max & invalid regex blocked; literal mode safe");
}

// QA-03 / FLT-01: Deck switch preserves compatible filters & drops invalid ones
{
  const f = { ...createDefaultFilter(), levels: ["CET-4"], pos: ["v."], minLen: "5" };
  const oxMeta = manifest.decks.find((d) => d.id === "oxford5000_uk");
  const { filter: migrated, removed } = migrateFiltersForDeck(f, oxMeta, oxRecs);
  assert.deepEqual(migrated.levels, [], "CET-4 level should be removed on Oxford");
  assert.deepEqual(migrated.pos, ["v."], "Compatible POS should be preserved");
  assert.equal(migrated.minLen, "5", "Compatible minLen should be preserved");
  assert(removed.length === 1, "Should report 1 removed filter");
  console.log("PASS QA-03 / FLT-01: deck filter migration preserved compatible filters");
}

// QA-05 / EXP-04: Changing sort/separator/lowercase does NOT change sampled members; preview==copy==download
{
  const f = createDefaultFilter();
  const { matched } = applyFilterPipeline(cetRecs, f);
  const sample = { ...createDefaultSample(), mode: "sample", count: 20, seed: 20261214 };
  const s1 = selectExportSlice(matched, sample);
  const s2 = selectExportSlice(matched, sample);
  assert.deepEqual(s1.items.map((x) => x.key), s2.items.map((x) => x.key), "Seeded sample must be reproducible");

  const o1 = orderAndFormatWords(s1.items, { ...createDefaultFormat(), sort: "default", separator: "space" });
  const o2 = orderAndFormatWords(s1.items, { ...createDefaultFormat(), sort: "freq_desc", lowercase: true, separator: "newline" });
  assert.deepEqual(
    o1.map((x) => x.key).sort(),
    o2.map((x) => x.key).sort(),
    "Format/sort change must not alter sampled members"
  );
  const ser = serializeWords(o2, "newline");
  assert.equal(ser.split("\n").length, 20);
  console.log("PASS QA-05: deterministic seeded sample & format invariance verified");
}

// QA-06 / EXP-02: Fixed batch last group & overflow clamping
{
  const fake100 = cetRecs.slice(0, 100);
  const f = { ...createDefaultFilter(), pos: ["v."] };
  const { matched } = applyFilterPipeline(fake100, f);
  const sample = { ...createDefaultSample(), mode: "batch", count: 10, groupIndex: 999 };
  const res = selectExportSlice(matched, sample);
  assert.equal(res.groupIndex, res.totalGroups);
  assert(res.items.length <= 10 && res.items.length > 0);

  const overSample = { ...createDefaultSample(), mode: "sample", count: 500, seed: 123 };
  const overRes = selectExportSlice(matched, overSample);
  assert.equal(overRes.items.length, matched.length);
  assert(overRes.clampedNotice.includes(String(matched.length)));
  console.log(`PASS QA-06: batch last group (${res.groupIndex}/${res.totalGroups}) & overflow clamp verified`);
}

// QA-09 / SAV-02: Share URL round-trip & malformed URL safety + fontScale migration
{
  const f = { ...createDefaultFilter(), levels: ["A1", "A2"], pos: ["n.", "v."], minLen: "4", maxLen: "8", keyword: "tion" };
  const s = { ...createDefaultSample(), mode: "sample", count: 50, seed: 777777 };
  const fmt = { ...createDefaultFormat(), sort: "freq_desc", lowercase: true, separator: "newline" };
  const qs = encodeShareParams("oxford5000_uk", f, s, fmt, "v2.0.0");
  const dec = decodeShareParams("?" + qs + "&evil=<script>alert(1)</script>&freq=BOGUS");
  assert.equal(dec.deck, "oxford5000_uk");
  assert.deepEqual(dec.filter.levels, ["A1", "A2"]);
  assert.deepEqual(dec.filter.pos, ["n.", "v."]);
  assert.equal(dec.sample.seed, 777777);
  assert.equal(dec.filter.freq, "ALL", "Invalid enum must fall back to default");
  assert(dec.warnings.length >= 2, "Should warn about unknown/invalid params");
  assert.equal(normalizeFontScale("1.15"), "1.125");
  assert.equal(normalizeFontScale("1.3"), "1.25");
  assert.equal(normalizeFontScale("1.45"), "1.5");
  console.log("PASS QA-09: share URL round-trip, malformed param fallback & fontScale migration verified");
}

console.log("\n✅ ALL AUTOMATED CORE QA CHECKS PASSED!");

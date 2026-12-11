"""Parallel lexicographer workflow for authoring all 20 Tech English vocabulary shards."""

from __future__ import annotations

import json
import re
from pathlib import Path

PROJECT_DIR = Path(r"C:\Users\1\.gemini\antigravity\scratch\tech-english")
SHARDS_IN = PROJECT_DIR / "scripts" / "shards_in"
SHARDS_OUT = PROJECT_DIR / "scripts" / "shards_out"

SHARD_RESULT_SCHEMA = {
    "type": "object",
    "properties": {
        "shard": {"type": "integer"},
        "count": {"type": "integer"},
        "ok": {"type": "boolean"},
    },
    "required": ["shard", "count", "ok"],
}


def validate_shard_file(shard_num: int) -> tuple[bool, list[dict], list[dict]]:
    """Return (is_complete, valid_entries, missing_or_broken_inputs)."""
    in_path = SHARDS_IN / f"shard_{shard_num:02d}.json"
    out_path = SHARDS_OUT / f"shard_{shard_num:02d}.json"
    expected_items = json.loads(in_path.read_text(encoding="utf-8"))

    if not out_path.exists():
        return False, [], expected_items

    try:
        raw_out = json.loads(out_path.read_text(encoding="utf-8"))
    except Exception:
        return False, [], expected_items

    if not isinstance(raw_out, list):
        return False, [], expected_items

    by_id: dict[str, dict] = {}
    for item in raw_out:
        if not isinstance(item, dict):
            continue
        eid = item.get("id")
        if not isinstance(eid, str) or not eid:
            continue
        ipa = item.get("ipa", "")
        pos = item.get("pos", [])
        zh = item.get("coreMeaningZh", "")
        examples = item.get("examples", [])
        if (
            isinstance(ipa, str)
            and ipa.startswith("/")
            and ipa.endswith("/")
            and len(ipa) >= 3
            and isinstance(pos, list)
            and len(pos) >= 1
            and isinstance(zh, str)
            and re.search(r"[\u4e00-\u9fff]", zh)
            and isinstance(examples, list)
            and len(examples) >= 1
            and isinstance(examples[0], dict)
            and bool(examples[0].get("en", "").strip())
            and bool(re.search(r"[\u4e00-\u9fff]", examples[0].get("zh", "")))
        ):
            by_id[eid] = item

    valid_list: list[dict] = []
    missing_list: list[dict] = []
    for exp in expected_items:
        eid = exp["id"]
        if eid in by_id:
            merged = dict(by_id[eid])
            # Guarantee canonical metadata from shard_in
            merged["id"] = exp["id"]
            merged["word"] = exp["word"]
            merged["letter"] = exp["letter"]
            merged["entryType"] = exp["entryType"]
            merged["difficulty"] = exp["difficulty"]
            merged["categories"] = exp["categories"]
            valid_list.append(merged)
        else:
            missing_list.append(exp)

    return len(missing_list) == 0, valid_list, missing_list


def build_shard_prompt(shard_num: int, items: list[dict], repair_mode: bool = False) -> str:
    in_path = SHARDS_IN / f"shard_{shard_num:02d}.json"
    out_path = SHARDS_OUT / f"shard_{shard_num:02d}.json"
    items_json = json.dumps(items, ensure_ascii=False, indent=2)
    target_note = (
        f"REPAIR MODE for shard {shard_num:02d}: Author ONLY the {len(items)} missing/invalid items below, "
        f"then read existing valid entries in `{out_path}` (if any), merge them together in the exact order of `{in_path}`, "
        f"and write the complete valid JSON array back to `{out_path}`."
        if repair_mode
        else f"Read `{in_path}` (which has {len(items)} entries) and write the complete authored JSON array to `{out_path}`."
    )
    return f"""You are a senior English-Chinese lexicographer and software engineering terminology editor building the dictionary for **Tech English**.

{target_note}

Input entries for this task:
```json
{items_json}
```

### Strict Output Schema for EVERY VocabEntry object:
Preserve `id`, `word`, `letter`, `entryType`, `difficulty`, and `categories` EXACTLY as given in the input.
Add these rich, accurate fields to each object:
- `"ipa"`: string — standard IPA enclosed in slashes, e.g. `"/ˈkɒntekst/"` or `"/ˌriːˈfaek.tər/"` (use standard American/General IPA, including multi-word phrases and spoken pronunciation for abbreviations like `"/ˌeɪ.piːˈaɪ/"` or `"/ræɡ/"`).
- `"pos"`: string[] — accurate part-of-speech tags from `["n.", "v.", "adj.", "adv.", "conj.", "prep.", "phr.", "abbr."]`.
- `"coreMeaningZh"`: string — concise, natural, accurate Chinese core meaning (e.g. `"上下文；语境；背景"`).
- `"generalMeaning"`: string (optional — include whenever the word has a real everyday/general English meaning; omit if purely technical like `"JSON"` or `"XSS"`).
- `"techMeaning"`: string (optional — include whenever the word has a distinct IT/programming/AI meaning; explain clearly in Chinese).
- `"senses"`: array of `{{"pos": "...", "meaningZh": "...", "domain": "general" | "tech" | "ai" | "programming"}}` — include for polysemous or multi-POS words (especially `Context`, `Training`, `Contact`, `Confirm`, `State`, `Commit`, `Branch`, `Prompt`, `Token`, `Cache`, `Query`, `Pipeline`, `Handle`, `Trigger`, `Scale`, `Index`, `Alignment`, `Agent`, `Rule`, `Memory`, `Artifact`, etc.).
- `"examples"`: array of 1–2 objects `{{"en": "...", "zh": "...", "context": "general" | "tech" | "ai"}}`.
  - **CRITICAL**: Write natural, idiomatic English sentences (NOT robotic templates like `"X is an important concept"`).
  - Include the target word/phrase naturally inside the sentence whenever grammatically natural (this supports Fill-in-the-Blank quizzes).
  - Provide fluent, accurate Chinese translations in `"zh"`.
- `"collocations"`: string[] — 2 to 4 genuine high-frequency collocations (e.g. `["context window", "in this context", "execution context"]`).
- `"relatedWords"`: string[] — 2 to 4 genuinely related English terms (e.g. `["Prompt", "Token", "Environment"]`).
- `"synonyms"`: string[] (optional — only when genuine synonyms exist).
- `"antonyms"`: string[] (optional — only when genuine antonyms exist).
- `"fullForm"`: string (optional — REQUIRED for `"entryType": "abbreviation"`, e.g. `"Retrieval-Augmented Generation"` for `"RAG"`).

### Execution Steps:
1. Write the complete UTF-8 JSON array to `{out_path}` using `write_file` (`Overwrite: true`).
2. Never add markdown comments, trailing commas, or placeholder `"TODO"` text.
3. Verify the JSON syntax is 100% valid (for example, check your file with `python -c "import json; d=json.load(open(r'{out_path}', encoding='utf-8')); print(len(d))"`) before finishing.
4. Call `finish` with `{{"shard": {shard_num}, "count": {len(items)}, "ok": true}}`.
"""


async def process_shard(shard_num: int) -> dict:
    is_ok, valid_list, missing_list = validate_shard_file(shard_num)
    if is_ok:
        log(f"Shard {shard_num:02d}: already valid ({len(valid_list)} entries), skipping.")
        return {"shard": shard_num, "count": len(valid_list), "ok": True}

    in_path = SHARDS_IN / f"shard_{shard_num:02d}.json"
    all_items = json.loads(in_path.read_text(encoding="utf-8"))

    res = await agent(
        prompt=build_shard_prompt(shard_num, all_items, repair_mode=False),
        schema=SHARD_RESULT_SCHEMA,
        role=f"Lexicographer {shard_num:02d}",
        model="flash",
    )

    is_ok_after, valid_after, missing_after = validate_shard_file(shard_num)
    if not is_ok_after:
        log(f"Shard {shard_num:02d}: repairing {len(missing_after)} missing/invalid items...")
        await agent(
            prompt=build_shard_prompt(shard_num, missing_after, repair_mode=True),
            schema=SHARD_RESULT_SCHEMA,
            role=f"Repair Shard {shard_num:02d}",
            model="flash",
        )
        is_ok_after, valid_after, missing_after = validate_shard_file(shard_num)
        if not is_ok_after:
            raise RuntimeError(
                f"Shard {shard_num:02d} still missing {len(missing_after)} entries after repair: {[m['word'] for m in missing_after[:10]]}"
            )

    # Normalize canonical ordering & metadata back to shard_out
    out_path = SHARDS_OUT / f"shard_{shard_num:02d}.json"
    out_path.write_text(json.dumps(valid_after, ensure_ascii=False, indent=2), encoding="utf-8")
    log(f"Shard {shard_num:02d}: verified {len(valid_after)} entries.")
    return res


waves = [
    [1, 2, 3, 4, 5],
    [6, 7, 8, 9, 10],
    [11, 12, 13, 14, 15],
    [16, 17, 18, 19, 20],
]

for wave_idx, wave_shards in enumerate(waves, start=1):
    phase(f"Authoring Wave {wave_idx}/4 (Shards {wave_shards[0]:02d}-{wave_shards[-1]:02d})")
    results = await parallel(wave_shards, process_shard)
    log(f"Wave {wave_idx} complete: {results}")

log("All 20 shards authored and verified.")

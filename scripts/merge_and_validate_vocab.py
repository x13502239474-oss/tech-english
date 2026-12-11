"""Merge all 20 authored shards into src/data/vocabulary.json and run strict quality gates."""

from __future__ import annotations

import json
import re
import sys
from collections import Counter
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SCRIPTS_DIR = Path(__file__).resolve().parent
SHARDS_IN = SCRIPTS_DIR / "shards_in"
SHARDS_OUT = SCRIPTS_DIR / "shards_out"
OUTPUT_PATH = ROOT / "src" / "data" / "vocabulary.json"

VALID_CATEGORIES = {
    "general-high-freq",
    "common-actions",
    "logic-expression",
    "state-attributes",
    "ai-llm",
    "programming-dev",
    "web-frontend",
    "backend-network",
    "database-data",
    "git-devtools",
    "docs-troubleshooting",
    "architecture-engineering",
}

REQUIRED_SEED_WORDS = [
    "Context", "Confirm", "Contact", "Training", "Learning", "Understanding", "Processing",
    "Reasoning", "Recognition", "Prediction", "Classification", "Generation", "Evaluation",
    "Optimization", "Configuration", "Installation", "Integration", "Management", "Development",
    "Available", "Relevant", "Specific", "Appropriate", "Accurate", "Efficient", "Effective",
    "Potential", "Previous", "Additional", "Required", "Optional", "Maintain", "Preserve",
    "Retrieve", "Extract", "Determine", "Identify", "Implement", "Configure", "Validate",
    "Verify", "Ensure", "Current", "Subsequent", "Entire", "Separate", "Similar", "Particular",
    "Essential", "Comprehensive", "Consistent", "Compatible", "Modify", "Adjust", "Insert",
    "Replace", "Remove", "Delete", "Resolve", "Specify", "Indicate", "Establish", "Incorporate",
    "Generate", "Execute", "Trigger", "Invoke", "Handle", "Prevent", "Restrict", "Therefore",
    "However", "Moreover", "Furthermore", "Otherwise", "Whereas", "Although", "Unless", "Despite",
    "Consequently", "Meanwhile", "Subsequently", "Conversely", "Accordingly", "Specifically",
    "Essentially", "Primarily", "Relatively", "Approximately", "Explicitly", "Implicitly",
    "Alternatively", "Respectively", "Particularly", "Ultimately", "Pending", "Completed",
    "Ongoing", "Active", "Inactive", "Enabled", "Disabled", "Valid", "Invalid", "Stable",
    "Unstable", "Reliable", "Unavailable", "Persistent", "Temporary", "Permanent", "Sufficient",
    "Insufficient", "Mandatory", "Conditional", "Default", "Custom", "Internal", "External",
    "Exclusive", "Inference", "Embedding", "Token", "Prompt", "Context Window", "Fine-tuning",
    "Hallucination", "Quantization", "Distillation", "Retrieval", "Reranking", "Grounding",
    "Orchestration", "Multimodal", "Autonomous", "Agentic", "Throughput", "Latency",
    "Benchmark", "Alignment", "Pre-training", "Training Data", "Training Set", "Vector Database",
    "RAG", "Tool Calling", "Function Calling", "Syntax", "Semantics", "Variable", "Constant",
    "Function", "Parameter", "Argument", "Declaration", "Initialization", "Assignment",
    "Iteration", "Recursion", "Abstraction", "Encapsulation", "Inheritance", "Polymorphism",
    "Compilation", "Runtime", "Dependency", "Refactoring", "Instantiation", "Invocation",
    "Exception", "Callback", "Framework", "Library", "Component", "Rendering", "Responsive",
    "Layout", "Viewport", "DOM", "Hydration", "Routing", "Middleware", "Bundling",
    "Minification", "Deployment", "Debugging", "Compatibility", "Accessibility", "Navigation",
    "Interaction", "Interface", "Hierarchy", "Overlay", "Transition", "State", "Props",
    "Backend", "Endpoint", "Payload", "Request", "Response", "Protocol", "Authentication",
    "Authorization", "Encryption", "Gateway", "Socket", "Bandwidth", "Timeout", "Webhook",
    "Scalability", "Proxy", "Tunnel", "Handshake", "Certificate", "Firewall", "Connectivity",
    "Reverse Proxy", "Rate Limiting", "CORS", "Schema", "Query", "Transaction", "Index",
    "Migration", "Constraint", "Relational", "Normalization", "Denormalization", "Aggregation",
    "Join", "Persistence", "Serialization", "Deserialization", "Replication", "Sharding",
    "Cache", "Pipeline", "ETL", "Integrity", "Repository", "Commit", "Branch", "Merge",
    "Rebase", "Conflict", "Fork", "Clone", "Push", "Pull", "Staging", "Checkout", "Rollback",
    "Versioning", "Workflow", "Continuous Integration", "Continuous Deployment", "Linting",
    "Debugger", "Codebase", "Code Review", "Prerequisite", "Specification", "Deprecation",
    "Deprecated", "Legacy", "Workaround", "Caveat", "Troubleshooting", "Reproducible",
    "Explicit", "Implicit", "Incompatible", "Override", "Fallback", "Regression", "Traceback",
    "Implementation", "Environment", "Architecture", "Modularity", "Coupling", "Cohesion",
    "Maintainability", "Extensibility", "Redundancy", "Bottleneck", "Resilience",
    "Fault Tolerance", "Idempotency", "Concurrency", "Parallelism", "Asynchronous",
    "Synchronous", "Monolithic", "Distributed", "Decoupling",
]

SLOP_TOKENS = ("todo:", "tbd_placeholder", "lorem ipsum", "is an important concept in software engineering")


def normalize_key(word: str) -> str:
    return re.sub(r"[^a-z0-9]", "", word.lower())


def clean_entry(raw: dict) -> dict:
    word = str(raw["word"]).strip()
    letter = word[0].upper()
    entry: dict = {
        "id": str(raw["id"]).strip(),
        "word": word,
        "letter": letter,
        "ipa": str(raw["ipa"]).strip(),
        "entryType": raw["entryType"],
        "pos": [str(p).strip() for p in raw.get("pos", []) if str(p).strip()],
        "coreMeaningZh": str(raw["coreMeaningZh"]).strip(),
        "examples": [
            {
                "en": str(ex["en"]).strip(),
                "zh": str(ex["zh"]).strip(),
                **({"context": ex["context"]} if ex.get("context") in ("general", "tech", "ai") else {}),
            }
            for ex in raw.get("examples", [])
            if isinstance(ex, dict) and str(ex.get("en", "")).strip() and str(ex.get("zh", "")).strip()
        ],
        "collocations": [str(c).strip() for c in raw.get("collocations", []) if str(c).strip()],
        "relatedWords": [str(r).strip() for r in raw.get("relatedWords", []) if str(r).strip()],
        "categories": [c for c in raw.get("categories", []) if c in VALID_CATEGORIES],
        "difficulty": raw["difficulty"],
    }
    if raw.get("generalMeaning") and str(raw["generalMeaning"]).strip():
        entry["generalMeaning"] = str(raw["generalMeaning"]).strip()
    if raw.get("techMeaning") and str(raw["techMeaning"]).strip():
        entry["techMeaning"] = str(raw["techMeaning"]).strip()
    if isinstance(raw.get("senses"), list) and len(raw["senses"]) > 0:
        entry["senses"] = [
            {
                "pos": str(s["pos"]).strip(),
                "meaningZh": str(s["meaningZh"]).strip(),
                **({"domain": s["domain"]} if s.get("domain") in ("general", "tech", "ai", "programming") else {}),
            }
            for s in raw["senses"]
            if isinstance(s, dict) and str(s.get("meaningZh", "")).strip()
        ]
    if isinstance(raw.get("synonyms"), list) and len(raw["synonyms"]) > 0:
        entry["synonyms"] = [str(s).strip() for s in raw["synonyms"] if str(s).strip()]
    if isinstance(raw.get("antonyms"), list) and len(raw["antonyms"]) > 0:
        entry["antonyms"] = [str(a).strip() for a in raw["antonyms"] if str(a).strip()]
    if raw.get("fullForm") and str(raw["fullForm"]).strip():
        entry["fullForm"] = str(raw["fullForm"]).strip()
    return entry


def main() -> int:
    errors: list[str] = []
    all_entries: list[dict] = []

    for shard_num in range(1, 21):
        out_path = SHARDS_OUT / f"shard_{shard_num:02d}.json"
        if not out_path.exists():
            errors.append(f"Missing shard file: {out_path}")
            continue
        data = json.loads(out_path.read_text(encoding="utf-8"))
        for raw in data:
            all_entries.append(clean_entry(raw))

    if errors:
        for err in errors:
            print(f"ERROR: {err}", file=sys.stderr)
        return 1

    # Deduplicate safety check & deterministic A-Z sort
    all_entries.sort(key=lambda e: e["word"].lower())

    total = len(all_entries)
    if not (1500 <= total <= 1700):
        errors.append(f"Total entries {total} outside required [1500, 1700]")

    ids = [e["id"] for e in all_entries]
    if len(ids) != len(set(ids)):
        dup_ids = [k for k, v in Counter(ids).items() if v > 1]
        errors.append(f"Duplicate IDs found: {dup_ids[:10]}")

    norm_keys = [normalize_key(e["word"]) for e in all_entries]
    if len(norm_keys) != len(set(norm_keys)):
        dup_words = [k for k, v in Counter(norm_keys).items() if v > 1]
        errors.append(f"Duplicate normalized words found: {dup_words[:10]}")

    present_keys = set(norm_keys)
    missing_seeds = [w for w in REQUIRED_SEED_WORDS if normalize_key(w) not in present_keys]
    if missing_seeds:
        errors.append(f"Missing required seed words ({len(missing_seeds)}): {missing_seeds[:15]}")

    cat_counts = Counter(c for e in all_entries for c in e["categories"])
    for c in sorted(VALID_CATEGORIES):
        if cat_counts[c] < 60:
            errors.append(f"Category {c} has only {cat_counts[c]} entries (<60)")

    letter_counts = Counter(e["letter"] for e in all_entries)
    for ch in "ABCDEFGHIJKLMNOPQRSTUVWXYZ":
        if letter_counts[ch] < 4:
            errors.append(f"Letter {ch} has only {letter_counts[ch]} entries (<4)")

    phrases = sum(1 for e in all_entries if e["entryType"] == "phrase")
    abbrs = sum(1 for e in all_entries if e["entryType"] == "abbreviation")
    if phrases < 150:
        errors.append(f"Phrases count {phrases} < 150")
    if abbrs < 50:
        errors.append(f"Abbreviations count {abbrs} < 50")

    example_sentences: list[str] = []
    for e in all_entries:
        if not e["ipa"].startswith("/") or not e["ipa"].endswith("/"):
            errors.append(f"Invalid IPA for {e['word']}: {e['ipa']}")
        if not e["pos"]:
            errors.append(f"Empty pos for {e['word']}")
        if not re.search(r"[\u4e00-\u9fff]", e["coreMeaningZh"]):
            errors.append(f"coreMeaningZh missing Chinese for {e['word']}")
        if not e["examples"]:
            errors.append(f"Missing examples for {e['word']}")
        else:
            ex0 = e["examples"][0]
            example_sentences.append(ex0["en"].lower())
            lower_blob = (ex0["en"] + " " + e["coreMeaningZh"]).lower()
            for slop in SLOP_TOKENS:
                if slop in lower_blob:
                    errors.append(f"Slop token '{slop}' found in {e['word']}")
        if e["difficulty"] not in ("basic", "intermediate", "advanced"):
            errors.append(f"Invalid difficulty for {e['word']}: {e['difficulty']}")
        if not e["categories"]:
            errors.append(f"Empty categories for {e['word']}")

    # Check duplicate example sentences
    dup_ex_count = sum(v - 1 for v in Counter(example_sentences).values() if v > 1)
    dup_ex_rate = dup_ex_count / max(1, len(example_sentences))
    if dup_ex_rate >= 0.005:
        errors.append(f"Duplicate example rate too high: {dup_ex_rate:.3%} ({dup_ex_count} dupes)")

    # Explicit multi-sense checks on core benchmark words
    by_word = {e["word"]: e for e in all_entries}
    for key_word in ("Context", "Training", "Contact", "Confirm"):
        w = by_word.get(key_word)
        if not w:
            errors.append(f"Missing benchmark word {key_word}")
        elif key_word in ("Context", "Training", "Contact") and not (w.get("senses") or (w.get("generalMeaning") and w.get("techMeaning"))):
            errors.append(f"Benchmark polysemous word {key_word} missing multi-sense/domain meanings")

    if errors:
        print(f"VALIDATION FAILED ({len(errors)} issues):", file=sys.stderr)
        for err in errors[:30]:
            print(f"  - {err}", file=sys.stderr)
        return 1

    OUTPUT_PATH.parent.mkdir(parents=True, exist_ok=True)
    OUTPUT_PATH.write_text(json.dumps(all_entries, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")

    diff_counts = Counter(e["difficulty"] for e in all_entries)
    print("VALIDATION PASSED!")
    print(f"Output: {OUTPUT_PATH} ({OUTPUT_PATH.stat().st_size / 1024:.1f} KB)")
    print(f"Total entries: {total} | Words: {total - phrases - abbrs} | Phrases: {phrases} | Abbreviations: {abbrs}")
    print(f"Difficulty: {dict(diff_counts)}")
    print(f"Categories: {dict(sorted(cat_counts.items()))}")
    print(f"A-Z Counts: { {ch: letter_counts[ch] for ch in 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'} }")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())

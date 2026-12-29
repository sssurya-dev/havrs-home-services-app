"""Evaluate the local classifier against the 50 held-out sample problems."""
import json
from pathlib import Path

from app.main import analyze_text

ROOT = Path(__file__).resolve().parent
samples = json.loads((ROOT / "data" / "evaluation_samples.json").read_text(encoding="utf-8"))
rows = []
correct = 0
for index, sample in enumerate(samples, start=1):
    result = analyze_text(sample["text"])
    predicted = result["service"] or "needs_clarification"
    matched = predicted == sample["expected_service"]
    correct += int(matched)
    rows.append({
        "id": index,
        "problem": sample["text"],
        "expected_service": sample["expected_service"],
        "predicted_service": predicted,
        "urgency": result["urgency"],
        "confidence": result["confidence"],
        "correct": matched,
    })

report = {
    "model": "TF-IDF + Logistic Regression",
    "sample_count": len(samples),
    "correct_matches": correct,
    "accuracy_percent": round(correct / len(samples) * 100, 2),
    "results": rows,
}
out = ROOT / "evaluation_results.json"
out.write_text(json.dumps(report, indent=2), encoding="utf-8")
print(f"Matched {correct}/{len(samples)} sample problems ({report['accuracy_percent']}%).")
print(f"Detailed results: {out}")

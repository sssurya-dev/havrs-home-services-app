from __future__ import annotations

import json
import os
import re
from pathlib import Path
from typing import Literal, Optional

from fastapi import FastAPI
from pydantic import BaseModel, Field
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression

ROOT = Path(__file__).resolve().parent.parent
DATA_DIR = ROOT / "data"
SERVICES = ["plumber", "electrician", "carpenter", "cleaner", "painter"]

with (DATA_DIR / "training_examples.json").open("r", encoding="utf-8") as file:
    TRAINING_DATA = json.load(file)

vectorizer = TfidfVectorizer(
    lowercase=True,
    strip_accents="unicode",
    stop_words="english",
    ngram_range=(1, 2),
    sublinear_tf=True,
    min_df=1,
)
X_train = vectorizer.fit_transform([item["text"] for item in TRAINING_DATA])
classifier = LogisticRegression(max_iter=1200, class_weight="balanced", random_state=42)
classifier.fit(X_train, [item["service"] for item in TRAINING_DATA])

app = FastAPI(
    title="HAVRS AI Problem Finder",
    description="Local ML service classifier for common home-service problems.",
    version="1.0.0",
)


class AnalyzeRequest(BaseModel):
    text: str = Field(min_length=1, max_length=2000)


class AnalyzeResponse(BaseModel):
    service: Optional[Literal["plumber", "electrician", "carpenter", "cleaner", "painter"]]
    urgency: Literal["low", "medium", "high"]
    reason: str
    safety_tip: str
    follow_up_question: Optional[str] = None
    confidence: float
    emergency: bool = False
    emergency_message: Optional[str] = None


EMERGENCY_PATTERN = re.compile(r"\b(gas|fire|shock)\b", re.IGNORECASE)


def emergency_message(text: str) -> str:
    lowered = text.lower()
    if "gas" in lowered:
        return (
            "EMERGENCY: Leave the area immediately. Do not operate electrical switches or use flames. "
            "From a safe location, contact local emergency services or your gas provider. Do not book a routine visit."
        )
    if "fire" in lowered:
        return (
            "EMERGENCY: Evacuate and move to a safe location. Contact local fire and emergency services. "
            "Do not attempt to handle a spreading fire or use this app to request emergency response."
        )
    return (
        "EMERGENCY: Do not touch the person or exposed electrical source. Isolate power only if it is safe to do so, "
        "move to safety and contact local emergency services immediately."
    )


def urgency_for(text: str) -> str:
    lowered = text.lower()
    high_terms = [
        "burst pipe", "flood", "flooding", "water pouring", "cannot turn off", "cannot be turned off",
        "sparking", "sparks", "smoke", "burning smell", "burning", "exposed wire", "exposed wiring",
        "short circuit", "electrical panel", "ceiling is sagging", "water coming through ceiling",
    ]
    medium_terms = [
        "leak", "leaking", "dripping", "blocked", "clogged", "not working", "stopped working",
        "flicker", "flickering", "breaker trips", "loose socket", "damaged", "broken", "no water",
    ]
    if any(term in lowered for term in high_terms):
        return "high"
    if any(term in lowered for term in medium_terms):
        return "medium"
    return "low"


def safety_for(service: str, urgency: str) -> str:
    tips = {
        "plumber": "Keep clear of wet floors. If water is near electrical outlets or appliances, avoid the area and seek qualified help.",
        "electrician": "Do not touch exposed wires or damaged sockets. Switch off the circuit only if you can do so safely.",
        "carpenter": "Keep children away from loose furniture, sharp edges and unstable fittings until they are secured.",
        "cleaner": "Keep the area ventilated and store cleaning chemicals away from children and pets. Do not mix cleaning products.",
        "painter": "Keep the room ventilated and follow the paint product's handling instructions. Keep children and pets away while work is underway.",
    }
    if urgency == "high":
        return tips[service] + " Treat this as a priority and do not attempt a risky repair yourself."
    return tips[service]


def reason_for(service: str) -> str:
    reasons = {
        "plumber": "The description contains signs of a water supply, pipe, tap, drain or bathroom fitting issue.",
        "electrician": "The description points to a light, fan, switch, socket, wiring or power issue.",
        "carpenter": "The issue appears to involve wooden furniture, doors, cabinets, hinges or fittings.",
        "cleaner": "The request describes dust, stains, grease or general home-cleaning work.",
        "painter": "The description indicates wall, ceiling, exterior or surface-painting work.",
    }
    return reasons[service]


def analyze_text(text: str) -> dict:
    cleaned = text.strip()
    if not cleaned:
        return {
            "service": None,
            "urgency": "low",
            "reason": "Please add a little more detail so the right service can be identified.",
            "safety_tip": "Do not attempt repairs that may be unsafe.",
            "follow_up_question": "What is happening, and where in your home is the problem?",
            "confidence": 0.0,
            "emergency": False,
            "emergency_message": None,
        }

    if EMERGENCY_PATTERN.search(cleaned):
        return {
            "service": None,
            "urgency": "high",
            "reason": "The description contains an emergency keyword.",
            "safety_tip": "Move away from the hazard and do not attempt a repair.",
            "follow_up_question": None,
            "confidence": 1.0,
            "emergency": True,
            "emergency_message": emergency_message(cleaned),
        }

    probabilities = classifier.predict_proba(vectorizer.transform([cleaned]))[0]
    ranked = sorted(zip(classifier.classes_, probabilities), key=lambda pair: pair[1], reverse=True)
    service, confidence = ranked[0]
    service = str(service)
    second_confidence = ranked[1][1]
    urgency = urgency_for(cleaned)

    if confidence < 0.18 or (confidence - second_confidence) < 0.02:
        return {
            "service": None,
            "urgency": urgency,
            "reason": "The description could match more than one type of home service, so a little more detail is needed.",
            "safety_tip": "Avoid using damaged fittings or equipment until the issue is checked.",
            "follow_up_question": "Could you describe what is damaged and where the problem is located?",
            "confidence": round(float(confidence), 3),
            "emergency": False,
            "emergency_message": None,
        }

    return {
        "service": service,
        "urgency": urgency,
        "reason": reason_for(service),
        "safety_tip": safety_for(service, urgency),
        "follow_up_question": None,
        "confidence": round(float(confidence), 3),
        "emergency": False,
        "emergency_message": None,
    }


@app.get("/health")
def health():
    return {"status": "ok", "model": "TF-IDF + Logistic Regression", "training_examples": len(TRAINING_DATA)}


@app.post("/analyze", response_model=AnalyzeResponse)
def analyze(payload: AnalyzeRequest):
    return analyze_text(payload.text)

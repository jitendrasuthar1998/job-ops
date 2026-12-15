import os
import re
import tempfile
from collections import Counter
from typing import Any

from fastapi import FastAPI, File, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from faster_whisper import WhisperModel

app = FastAPI(title="Job Search OS - Voice Analyzer", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

MODEL_SIZE = os.getenv("WHISPER_MODEL", "base")
PAUSE_THRESHOLD_SEC = float(os.getenv("PAUSE_THRESHOLD_SEC", "1.2"))

SINGLE_FILLERS = {
    "um",
    "uh",
    "uhh",
    "umm",
    "ah",
    "er",
    "erm",
    "like",
    "basically",
    "actually",
    "literally",
}
MULTI_FILLERS = ["you know", "kind of", "sort of", "i mean"]

_model: WhisperModel | None = None


def get_model() -> WhisperModel:
    global _model
    if _model is None:
        _model = WhisperModel(MODEL_SIZE, device="cpu", compute_type="int8")
    return _model


@app.get("/health")
def health() -> dict[str, Any]:
    return {"ok": True, "model": MODEL_SIZE}


@app.post("/analyze")
async def analyze_audio(audio: UploadFile = File(...)) -> dict[str, Any]:
    suffix = os.path.splitext(audio.filename or "recording.webm")[1] or ".webm"
    raw_bytes = await audio.read()
    if not raw_bytes:
        raise HTTPException(status_code=400, detail="Empty audio file.")

    tmp_path = ""
    try:
        with tempfile.NamedTemporaryFile(delete=False, suffix=suffix) as tmp:
            tmp.write(raw_bytes)
            tmp_path = tmp.name

        model = get_model()
        segments, info = model.transcribe(
            tmp_path,
            word_timestamps=True,
            vad_filter=False,
            initial_prompt="Umm, uh, like, you know, basically, actually.",
        )

        words: list[dict[str, Any]] = []
        transcript_parts: list[str] = []

        for seg in segments:
            if seg.text:
                transcript_parts.append(seg.text.strip())
            if seg.words:
                for w in seg.words:
                    words.append(
                        {
                            "word": w.word.strip(),
                            "start": float(w.start),
                            "end": float(w.end),
                        }
                    )

        transcript = " ".join(transcript_parts).strip()
        duration_sec = round(float(info.duration or 0.0), 2)
        if duration_sec == 0.0 and words:
            duration_sec = round(words[-1]["end"] - words[0]["start"], 2)

        # Compute pauses between consecutive words
        pauses: list[dict[str, Any]] = []
        longest_pause = 0.0
        for i in range(len(words) - 1):
            gap = words[i + 1]["start"] - words[i]["end"]
            if gap > longest_pause:
                longest_pause = gap
            if gap >= PAUSE_THRESHOLD_SEC:
                pauses.append(
                    {
                        "afterWord": words[i]["word"],
                        "durationSec": round(gap, 2),
                        "timestampSec": round(words[i]["end"], 2),
                    }
                )

        # Detect filler words
        cleaned_tokens = [
            re.sub(r"[^a-z]", "", w["word"].lower()) for w in words
        ]
        filler_counter: Counter[str] = Counter()
        for tok in cleaned_tokens:
            if tok in SINGLE_FILLERS:
                filler_counter[tok] += 1

        lower_transcript = re.sub(r"[^a-z\s]", " ", transcript.lower())
        for phrase in MULTI_FILLERS:
            matches = re.findall(rf"\b{re.escape(phrase)}\b", lower_transcript)
            if matches:
                filler_counter[phrase] += len(matches)

        word_count = len([t for t in cleaned_tokens if t])
        wpm = (
            round((word_count / duration_sec) * 60)
            if duration_sec > 1.0 and word_count > 0
            else 0
        )

        return {
            "transcript": transcript,
            "durationSeconds": duration_sec,
            "wordCount": word_count,
            "wpm": wpm,
            "pauseCount": len(pauses),
            "longestPauseSec": round(longest_pause, 2),
            "pauses": pauses,
            "fillerCount": sum(filler_counter.values()),
            "fillerWords": dict(filler_counter),
        }
    finally:
        if tmp_path and os.path.exists(tmp_path):
            os.remove(tmp_path)


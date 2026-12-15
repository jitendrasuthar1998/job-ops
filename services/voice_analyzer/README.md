# Job Search OS — Local Voice Analyzer Service (`faster-whisper`)

Lightweight Python FastAPI service that transcribes spoken interview answers using `faster-whisper` (`base` model, ~150MB) with word-level timestamps to compute:
- **Exact Pauses** (`>= 1.2s` silence gaps)
- **Filler Words** (`um`, `uh`, `like`, `basically`, `actually`, `you know`, etc.)
- **Speaking Pace (WPM)** & duration

## Setup & Run

```bash
cd services/voice_analyzer
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
uvicorn main:app --host 0.0.0.0 --port 8000
```

> First run downloads the `base` Whisper model (~150MB) automatically. You can override it with `WHISPER_MODEL=tiny` or `WHISPER_MODEL=small`.


# Sheet to MIDI

Upload a photo or scan of sheet music → Claude Opus 4.6 reads the score → MIDI playback in your browser.

## Architecture

```
sheet-to-midi/
├── backend/                  # Python FastAPI service
│   ├── main.py               # REST API  (POST /api/convert)
│   ├── analyzer.py           # Claude Opus 4.6 vision analysis
│   ├── midi_generator.py     # JSON → .mid via midiutil
│   └── requirements.txt
└── frontend/                 # React + Vite SPA
    ├── src/
    │   ├── App.jsx            # Root component + fetch logic
    │   └── components/
    │       ├── FileUploader.jsx    # Drag-and-drop upload
    │       ├── MidiPlayer.jsx      # Tone.js playback engine
    │       └── AnalysisResult.jsx  # Score metadata display
    ├── package.json
    └── vite.config.js         # Proxies /api → :8000
```

## How it works

1. **Upload** — drop a PNG, JPEG, or PDF of any sheet music
2. **Analyze** — Claude Opus 4.6 (with adaptive thinking + vision) reads every note, rest, time signature, key signature, and tempo marking, returning a structured JSON object
3. **Generate** — the backend converts that JSON to a standard `.mid` file using `midiutil`
4. **Play** — the frontend decodes the MIDI, schedules note events on `Tone.Transport`, and drives a `PolySynth` for in-browser audio

## Quick start

### 1. Backend

```bash
cd sheet-to-midi/backend
python -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
cp ../.env.example ../.env   # add your ANTHROPIC_API_KEY
uvicorn main:app --reload --port 8000
```

### 2. Frontend

```bash
cd sheet-to-midi/frontend
npm install
npm run dev          # opens http://localhost:5173
```

The Vite dev server proxies `/api/*` to `http://localhost:8000`, so no CORS configuration is needed during development.

## Supported formats

| Format | Support |
|--------|---------|
| PNG / JPEG / GIF / WebP | Full — sent as Claude vision image |
| PDF | Full — sent as Claude document block |

Max file size: **20 MB**

## What Claude extracts

- Title and composer (if printed)
- Tempo (BPM) and tempo marking (Allegro, Andante, …)
- Time signature and key signature
- All notes with pitch, duration, start time, and velocity
- Multiple staves (e.g. piano grand staff → two tracks)
- Chords (simultaneous notes), ties (merged durations), repeats (unfolded once)

## Player features

- Play / Pause / Stop via `Tone.Transport`
- Clickable progress bar with seek
- Tempo scaling ×0.5 – ×2.0 in real time
- Download the generated `.mid` file

## Environment variables

| Variable | Description |
|----------|-------------|
| `ANTHROPIC_API_KEY` | Required — your Anthropic API key |

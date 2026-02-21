"""
Claude vision-based sheet music analyzer.
Sends the sheet image/PDF to Claude Opus 4.6, streams the response,
and returns a structured musical analysis dict.
"""
import base64
import json
import re
from pathlib import Path

import anthropic

SUPPORTED_IMAGE_TYPES = {"image/jpeg", "image/png", "image/gif", "image/webp"}
SUPPORTED_DOC_TYPES = {"application/pdf"}

ANALYSIS_PROMPT = """You are an expert music engraver and music theorist. Analyze the sheet music image provided and extract ALL musical notation into a structured JSON format.

Read the sheet music carefully:
1. Identify the clef(s), key signature, and time signature
2. Read every note from left to right, measure by measure
3. For grand staff (piano), create separate tracks for treble and bass clef
4. For chords, assign all notes the same start_beat value
5. For tied notes, add their durations together into one note entry
6. Count rests accurately — they advance the start_beat but produce no note entry
7. Apply key signature accidentals to all relevant notes unless cancelled by a natural sign

Return ONLY a valid JSON object — no prose, no markdown code fences — matching this exact schema:

{
  "title": "<song title if visible, or null>",
  "composer": "<composer name if visible, or null>",
  "tempo": <integer BPM, use 120 if not marked>,
  "tempo_marking": "<e.g. Allegro, Andante, or null>",
  "time_signature": {
    "numerator": <integer>,
    "denominator": <integer>
  },
  "key": "<e.g. C major, G major, D minor>",
  "tracks": [
    {
      "name": "<e.g. Treble, Bass, Melody, Voice 1>",
      "notes": [
        {
          "pitch": "<note name + octave, e.g. C4, F#3, Bb5, Eb4>",
          "duration_beats": <float — whole=4.0, half=2.0, quarter=1.0, eighth=0.5, sixteenth=0.25; dotted values multiply by 1.5>,
          "start_beat": <float — cumulative beat position from the start of the piece>,
          "velocity": <integer 0-127 — use 85 for normal (mf), 105 for forte, 65 for piano, 50 for pianissimo, 115 for fortissimo>
        }
      ]
    }
  ]
}

Important rules:
- start_beat is CUMULATIVE from the beginning of the piece (beat 0), not per-measure
- Octave 4 contains middle C (C4 = MIDI 60)
- Use sharps (#) or flats (b) in pitch names, e.g. F#4, Bb3
- Do NOT include rests as notes; they only advance the start_beat counter
- Do NOT include lyrics, fingering numbers, or dynamics as separate fields
- If you see repeat signs, unfold them once (play the section twice total)
- Return ONLY the JSON object, nothing else"""


def _build_image_block(file_bytes: bytes, media_type: str) -> dict:
    """Build a Claude vision image content block."""
    data = base64.standard_b64encode(file_bytes).decode("utf-8")
    return {
        "type": "image",
        "source": {
            "type": "base64",
            "media_type": media_type,
            "data": data,
        },
    }


def _build_document_block(file_bytes: bytes) -> dict:
    """Build a Claude document (PDF) content block."""
    data = base64.standard_b64encode(file_bytes).decode("utf-8")
    return {
        "type": "document",
        "source": {
            "type": "base64",
            "media_type": "application/pdf",
            "data": data,
        },
    }


def _extract_json(text: str) -> dict:
    """
    Extract the JSON object from Claude's response.
    Handles cases where the model wraps output in code fences.
    """
    # Strip markdown code fences if present
    cleaned = re.sub(r"```(?:json)?\s*", "", text).strip()
    cleaned = re.sub(r"```\s*$", "", cleaned).strip()

    # Find first { ... } block
    start = cleaned.find("{")
    if start == -1:
        raise ValueError("No JSON object found in response")
    # Find matching closing brace
    depth = 0
    end = -1
    for i, ch in enumerate(cleaned[start:], start=start):
        if ch == "{":
            depth += 1
        elif ch == "}":
            depth -= 1
            if depth == 0:
                end = i
                break
    if end == -1:
        raise ValueError("Unterminated JSON object in response")
    return json.loads(cleaned[start : end + 1])


def analyze_sheet_music(file_bytes: bytes, media_type: str) -> dict:
    """
    Analyze sheet music using Claude Opus 4.6 vision.

    Args:
        file_bytes: Raw bytes of the uploaded file
        media_type: MIME type (image/jpeg, image/png, application/pdf, etc.)

    Returns:
        Parsed analysis dict matching the schema in ANALYSIS_PROMPT
    """
    client = anthropic.Anthropic()

    # Build the appropriate content block
    if media_type in SUPPORTED_IMAGE_TYPES:
        media_block = _build_image_block(file_bytes, media_type)
    elif media_type in SUPPORTED_DOC_TYPES:
        media_block = _build_document_block(file_bytes)
    else:
        # Try treating as image with the given type
        media_block = _build_image_block(file_bytes, media_type)

    # Use streaming to avoid HTTP timeouts on large/complex scores
    full_text = ""
    with client.messages.stream(
        model="claude-opus-4-6",
        max_tokens=8192,
        thinking={"type": "adaptive"},
        messages=[
            {
                "role": "user",
                "content": [
                    media_block,
                    {"type": "text", "text": ANALYSIS_PROMPT},
                ],
            }
        ],
    ) as stream:
        for event in stream:
            # Collect text deltas only (skip thinking blocks)
            if (
                hasattr(event, "type")
                and event.type == "content_block_delta"
                and hasattr(event, "delta")
                and hasattr(event.delta, "type")
                and event.delta.type == "text_delta"
            ):
                full_text += event.delta.text

        # Ensure we have the final complete message
        stream.get_final_message()

    if not full_text.strip():
        raise ValueError("Claude returned an empty response — check the image quality")

    return _extract_json(full_text)

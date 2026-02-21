"""
Sheet-to-MIDI FastAPI backend.

Endpoints:
  POST /api/convert   — upload sheet music image or PDF, get MIDI + analysis JSON
  GET  /api/health    — liveness check
"""
import base64
import logging
import os
from pathlib import Path

from dotenv import load_dotenv
from fastapi import FastAPI, File, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from analyzer import analyze_sheet_music, SUPPORTED_IMAGE_TYPES, SUPPORTED_DOC_TYPES
from midi_generator import analysis_to_midi, get_piece_duration

load_dotenv()

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# ── Max upload size: 20 MB ──────────────────────────────────────────────────
MAX_FILE_BYTES = 20 * 1024 * 1024

ALLOWED_MIME_TYPES = SUPPORTED_IMAGE_TYPES | SUPPORTED_DOC_TYPES

app = FastAPI(title="Sheet-to-MIDI API", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],          # lock this down in production
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/api/health")
def health() -> dict:
    return {"status": "ok"}


@app.post("/api/convert")
async def convert_sheet(file: UploadFile = File(...)) -> JSONResponse:
    """
    Accept a sheet music image (PNG/JPEG/GIF/WebP) or PDF.
    Returns:
      {
        "success": true,
        "analysis": { ...musical structure... },
        "midi_base64": "<base64-encoded .mid file>",
        "duration_beats": <float>,
        "filename": "<original filename>"
      }
    """
    # ── Validate content type ────────────────────────────────────────────────
    media_type = file.content_type or "application/octet-stream"
    # Browsers sometimes send "image/jpg" instead of "image/jpeg"
    if media_type == "image/jpg":
        media_type = "image/jpeg"

    if media_type not in ALLOWED_MIME_TYPES:
        raise HTTPException(
            status_code=415,
            detail=(
                f"Unsupported file type '{media_type}'. "
                "Please upload a PNG, JPEG, GIF, WebP image or a PDF."
            ),
        )

    # ── Read file contents ───────────────────────────────────────────────────
    file_bytes = await file.read()
    if len(file_bytes) == 0:
        raise HTTPException(status_code=400, detail="Uploaded file is empty.")
    if len(file_bytes) > MAX_FILE_BYTES:
        raise HTTPException(
            status_code=413,
            detail=f"File too large ({len(file_bytes) // 1024} KB). Maximum is 20 MB.",
        )

    logger.info(
        "Received '%s' (%d bytes, type=%s)", file.filename, len(file_bytes), media_type
    )

    # ── Call Claude for musical analysis ────────────────────────────────────
    try:
        analysis = analyze_sheet_music(file_bytes, media_type)
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc))
    except Exception as exc:
        logger.exception("Claude analysis failed")
        raise HTTPException(
            status_code=500,
            detail=f"Analysis failed: {exc}",
        )

    logger.info(
        "Analysis complete — tempo=%s, key=%s, tracks=%d",
        analysis.get("tempo"),
        analysis.get("key"),
        len(analysis.get("tracks", [])),
    )

    # ── Generate MIDI ────────────────────────────────────────────────────────
    try:
        midi_bytes = analysis_to_midi(analysis)
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc))
    except Exception as exc:
        logger.exception("MIDI generation failed")
        raise HTTPException(
            status_code=500,
            detail=f"MIDI generation failed: {exc}",
        )

    midi_base64 = base64.standard_b64encode(midi_bytes).decode("utf-8")
    duration_beats = get_piece_duration(analysis)

    return JSONResponse(
        content={
            "success": True,
            "filename": file.filename or "sheet_music",
            "analysis": analysis,
            "midi_base64": midi_base64,
            "duration_beats": duration_beats,
        }
    )

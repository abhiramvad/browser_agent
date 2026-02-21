"""
Converts a structured musical analysis dict (produced by analyzer.py)
into a standard MIDI file, returned as bytes.
"""
import io
from midiutil import MIDIFile

# Semitone offsets from C within an octave
_NOTE_SEMITONES: dict[str, int] = {
    "C": 0, "D": 2, "E": 4, "F": 5, "G": 7, "A": 9, "B": 11,
}

# General MIDI program numbers (0-indexed)
_GM_PROGRAMS = {
    "piano": 0,
    "acoustic grand piano": 0,
    "strings": 48,
    "violin": 40,
    "guitar": 25,
    "flute": 73,
    "clarinet": 71,
    "trumpet": 56,
    "voice": 52,
    "organ": 19,
}


def pitch_to_midi(pitch_name: str) -> int:
    """
    Convert a pitch string like 'C4', 'F#3', 'Bb5', 'Eb4' to a MIDI note number.
    Middle C (C4) = 60.
    Returns 60 (middle C) as a safe default on any parse error.
    """
    if not pitch_name or len(pitch_name) < 2:
        return 60

    note_letter = pitch_name[0].upper()
    if note_letter not in _NOTE_SEMITONES:
        return 60

    idx = 1
    accidental = 0
    if idx < len(pitch_name) and pitch_name[idx] in ("#", "♯"):
        accidental = 1
        idx += 1
    elif idx < len(pitch_name) and pitch_name[idx] in ("b", "♭"):
        accidental = -1
        idx += 1

    try:
        octave = int(pitch_name[idx:])
    except (ValueError, IndexError):
        octave = 4

    midi_note = (octave + 1) * 12 + _NOTE_SEMITONES[note_letter] + accidental
    return max(0, min(127, midi_note))


def analysis_to_midi(analysis: dict) -> bytes:
    """
    Convert a music analysis dict into MIDI file bytes.

    The analysis dict must follow the schema from analyzer.py:
    {
      "tempo": int,
      "time_signature": {"numerator": int, "denominator": int},
      "key": str,
      "tracks": [
        {
          "name": str,
          "notes": [
            {"pitch": str, "duration_beats": float, "start_beat": float, "velocity": int}
          ]
        }
      ]
    }
    """
    tracks = analysis.get("tracks", [])
    if not tracks:
        raise ValueError("Analysis contains no tracks — cannot generate MIDI")

    num_tracks = len(tracks)
    tempo = int(analysis.get("tempo", 120))
    if tempo <= 0:
        tempo = 120

    midi = MIDIFile(num_tracks, deinterleave=False)

    for track_idx, track in enumerate(tracks):
        # Set track name and tempo
        midi.addTrackName(track_idx, 0, track.get("name", f"Track {track_idx + 1}"))
        midi.addTempo(track_idx, 0, tempo)

        # Optionally set GM program
        instrument_hint = track.get("instrument_family", "piano").lower()
        program = _GM_PROGRAMS.get(instrument_hint, 0)
        midi.addProgramChange(track_idx, 0, 0, program)

        notes = track.get("notes", [])
        for note in notes:
            pitch_name = note.get("pitch", "C4")
            duration = float(note.get("duration_beats", 1.0))
            start = float(note.get("start_beat", 0.0))
            velocity = int(note.get("velocity", 85))

            # Clamp values to valid ranges
            duration = max(0.0625, duration)   # minimum 1/16 beat
            start = max(0.0, start)
            velocity = max(1, min(127, velocity))

            midi_pitch = pitch_to_midi(pitch_name)
            # channel 0 for all; midiutil track_idx maps to MIDI track
            midi.addNote(track_idx, 0, midi_pitch, start, duration, velocity)

    # Write to an in-memory buffer
    buffer = io.BytesIO()
    midi.writeFile(buffer)
    buffer.seek(0)
    return buffer.read()


def get_piece_duration(analysis: dict) -> float:
    """Return the total duration in beats of the piece."""
    max_end = 0.0
    for track in analysis.get("tracks", []):
        for note in track.get("notes", []):
            end = float(note.get("start_beat", 0)) + float(note.get("duration_beats", 0))
            max_end = max(max_end, end)
    return max_end

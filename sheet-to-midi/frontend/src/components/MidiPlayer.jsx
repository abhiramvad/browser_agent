/**
 * MidiPlayer
 * Accepts a base64-encoded MIDI string, parses it with @tonejs/midi,
 * and plays it through Tone.js PolySynth with Transport control.
 *
 * Features: play/pause, stop, real-time progress bar, tempo scaling,
 *           download .mid, note-count displayed per track.
 */
import { useCallback, useEffect, useRef, useState } from "react";
import * as Tone from "tone";
import { Midi } from "@tonejs/midi";

function beatsToMmss(beats, bpm) {
  const secs = (beats / bpm) * 60;
  const m = Math.floor(secs / 60);
  const s = Math.floor(secs % 60);
  return `${m}:${s.toString().padStart(2, "0")}`;
}

function secsToMmss(secs) {
  const m = Math.floor(secs / 60);
  const s = Math.floor(secs % 60);
  return `${m}:${s.toString().padStart(2, "0")}`;
}

// Nice PolySynth envelope that approximates a light piano sound
function createSynth() {
  const reverb = new Tone.Reverb({ decay: 1.8, wet: 0.25 }).toDestination();
  const synth = new Tone.PolySynth(Tone.Synth, {
    oscillator: { type: "triangle8" },
    envelope: {
      attack: 0.005,
      decay: 0.4,
      sustain: 0.35,
      release: 1.4,
    },
    volume: -8,
  });
  synth.connect(reverb);
  return { synth, reverb };
}

export default function MidiPlayer({ midiBase64, durationBeats, analysis, filename }) {
  const [isPlaying, setIsPlaying] = useState(false);
  const [progress, setProgress] = useState(0);   // 0–1
  const [elapsed, setElapsed] = useState(0);      // seconds
  const [tempoScale, setTempoScale] = useState(1.0);
  const [toneReady, setToneReady] = useState(false);

  const synthRef = useRef(null);
  const reverbRef = useRef(null);
  const midiRef = useRef(null);
  const totalSecsRef = useRef(0);
  const rafRef = useRef(null);

  // Parse MIDI once when base64 changes
  useEffect(() => {
    if (!midiBase64) return;
    try {
      const raw = atob(midiBase64);
      const buf = new Uint8Array(raw.length);
      for (let i = 0; i < raw.length; i++) buf[i] = raw.charCodeAt(i);
      const midi = new Midi(buf.buffer);
      midiRef.current = midi;
      totalSecsRef.current = midi.duration;
    } catch (e) {
      console.error("Failed to parse MIDI", e);
    }
  }, [midiBase64]);

  // Cleanup synth on unmount
  useEffect(() => {
    return () => {
      stopPlayback();
      synthRef.current?.dispose();
      reverbRef.current?.dispose();
    };
  }, []);

  const stopPlayback = useCallback(() => {
    Tone.Transport.stop();
    Tone.Transport.cancel();
    cancelAnimationFrame(rafRef.current);
    setIsPlaying(false);
    setProgress(0);
    setElapsed(0);
  }, []);

  const scheduleNotes = useCallback((midi, synth) => {
    const bpm = (midi.header.tempos?.[0]?.bpm || 120) * tempoScale;
    Tone.Transport.bpm.value = bpm;
    Tone.Transport.cancel();

    midi.tracks.forEach((track) => {
      track.notes.forEach((note) => {
        Tone.Transport.schedule((time) => {
          synth.triggerAttackRelease(
            note.name,
            note.duration / tempoScale,
            time,
            Math.max(0.01, note.velocity)
          );
        }, note.time / tempoScale);
      });
    });

    // Auto-stop at end
    const endTime = (midi.duration / tempoScale);
    Tone.Transport.schedule(() => {
      Tone.Transport.stop();
      setIsPlaying(false);
      setProgress(1);
    }, endTime + 0.1);
  }, [tempoScale]);

  const startProgressLoop = useCallback(() => {
    const tick = () => {
      const t = Tone.Transport.seconds;
      const total = totalSecsRef.current / tempoScale;
      setElapsed(t);
      setProgress(total > 0 ? Math.min(t / total, 1) : 0);
      if (Tone.Transport.state === "started") {
        rafRef.current = requestAnimationFrame(tick);
      }
    };
    rafRef.current = requestAnimationFrame(tick);
  }, [tempoScale]);

  const handlePlayPause = useCallback(async () => {
    const midi = midiRef.current;
    if (!midi) return;

    // First interaction: start Tone.js AudioContext
    await Tone.start();
    setToneReady(true);

    if (isPlaying) {
      // Pause
      Tone.Transport.pause();
      cancelAnimationFrame(rafRef.current);
      setIsPlaying(false);
      return;
    }

    // (Re)create synth if needed
    if (!synthRef.current) {
      const { synth, reverb } = createSynth();
      synthRef.current = synth;
      reverbRef.current = reverb;
    }

    if (Tone.Transport.state === "paused") {
      // Resume
      Tone.Transport.start();
    } else {
      // Fresh start
      Tone.Transport.stop();
      Tone.Transport.position = 0;
      scheduleNotes(midi, synthRef.current);
      Tone.Transport.start();
    }

    setIsPlaying(true);
    startProgressLoop();
  }, [isPlaying, scheduleNotes, startProgressLoop]);

  const handleStop = useCallback(() => {
    stopPlayback();
    synthRef.current?.releaseAll?.();
  }, [stopPlayback]);

  // Re-schedule if tempo slider changes while stopped
  const handleTempoChange = (e) => {
    setTempoScale(parseFloat(e.target.value));
    if (isPlaying) {
      // Apply new BPM immediately
      const bpm = (midiRef.current?.header.tempos?.[0]?.bpm || 120) * parseFloat(e.target.value);
      Tone.Transport.bpm.value = bpm;
    }
  };

  const handleDownload = useCallback(() => {
    const raw = atob(midiBase64);
    const buf = new Uint8Array(raw.length);
    for (let i = 0; i < raw.length; i++) buf[i] = raw.charCodeAt(i);
    const blob = new Blob([buf], { type: "audio/midi" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${filename?.replace(/\.[^.]+$/, "") || "sheet"}.mid`;
    a.click();
    URL.revokeObjectURL(url);
  }, [midiBase64, filename]);

  const nativeBPM = analysis?.tempo || midiRef.current?.header.tempos?.[0]?.bpm || 120;
  const scaledBPM = Math.round(nativeBPM * tempoScale);
  const totalSecs = totalSecsRef.current / tempoScale;

  return (
    <div className="player-section">
      <p className="section-title">Playback</p>

      {/* Transport bar */}
      <div className="transport">
        <button
          className="play-btn"
          onClick={handlePlayPause}
          title={isPlaying ? "Pause" : "Play"}
        >
          {isPlaying ? "⏸" : "▶"}
        </button>

        <div className="progress-wrap">
          <div
            className="progress-bar-bg"
            title="Playback progress"
            onClick={(e) => {
              if (!midiRef.current) return;
              const rect = e.currentTarget.getBoundingClientRect();
              const frac = (e.clientX - rect.left) / rect.width;
              const total = totalSecsRef.current / tempoScale;
              Tone.Transport.seconds = frac * total;
              setProgress(frac);
              setElapsed(frac * total);
            }}
          >
            <div
              className="progress-bar-fill"
              style={{ width: `${progress * 100}%` }}
            />
          </div>
          <div className="time-display">
            <span>{secsToMmss(elapsed)}</span>
            <span>{secsToMmss(totalSecs)}</span>
          </div>
        </div>

        <button
          className="btn btn-secondary"
          onClick={handleStop}
          style={{ padding: "0.5rem 0.75rem", fontSize: "1rem" }}
          title="Stop"
        >
          ⏹
        </button>
      </div>

      {/* Tempo slider */}
      <div className="tempo-row">
        <label>Tempo</label>
        <input
          type="range"
          min="0.5"
          max="2.0"
          step="0.05"
          value={tempoScale}
          onChange={handleTempoChange}
        />
        <span className="tempo-val">{scaledBPM} BPM</span>
      </div>

      {/* Action buttons */}
      <div className="player-actions">
        <button className="btn btn-accent2" onClick={handleDownload}>
          ⬇ Download MIDI
        </button>
        {!toneReady && (
          <span style={{ color: "var(--text-dim)", fontSize: "0.8rem", alignSelf: "center" }}>
            Click Play to initialise audio
          </span>
        )}
      </div>
    </div>
  );
}

import { useCallback, useState } from "react";
import FileUploader from "./components/FileUploader.jsx";
import MidiPlayer from "./components/MidiPlayer.jsx";
import AnalysisResult from "./components/AnalysisResult.jsx";

const STEPS = [
  "Uploading sheet music",
  "Claude is reading the score",
  "Extracting notes & rhythm",
  "Generating MIDI file",
];

function LoadingCard({ step }) {
  return (
    <div className="card loading-card">
      <div className="spinner" />
      <h3>Converting your sheet music…</h3>
      <p>This takes 20–40 seconds for complex scores</p>
      <ul className="loading-steps">
        {STEPS.map((label, i) => {
          const state =
            i < step ? "done" : i === step ? "active" : "";
          return (
            <li key={i} className={state}>
              <span className="step-dot" />
              {label}
              {i < step && " ✓"}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function ErrorBanner({ message, onDismiss }) {
  return (
    <div className="error-banner">
      <span>⚠️</span>
      <pre style={{ flex: 1 }}>{message}</pre>
      <button
        className="btn btn-secondary"
        style={{ padding: "0.25rem 0.6rem", fontSize: "0.8rem" }}
        onClick={onDismiss}
      >
        ✕
      </button>
    </div>
  );
}

export default function App() {
  const [file, setFile] = useState(null);
  const [loading, setLoading] = useState(false);
  const [loadingStep, setLoadingStep] = useState(0);
  const [error, setError] = useState(null);
  const [result, setResult] = useState(null);

  const handleFileSelected = useCallback((f) => {
    setFile(f);
    setResult(null);
    setError(null);
  }, []);

  const handleConvert = useCallback(async () => {
    if (!file) return;
    setLoading(true);
    setError(null);
    setResult(null);
    setLoadingStep(0);

    // Animate through loading steps
    const stepIntervals = [800, 1500, 2500].map((delay, i) =>
      setTimeout(() => setLoadingStep(i + 1), delay)
    );

    try {
      const formData = new FormData();
      formData.append("file", file);

      const resp = await fetch("/api/convert", {
        method: "POST",
        body: formData,
      });

      stepIntervals.forEach(clearTimeout);
      setLoadingStep(3);

      if (!resp.ok) {
        const body = await resp.json().catch(() => ({ detail: resp.statusText }));
        throw new Error(body.detail || `HTTP ${resp.status}`);
      }

      const data = await resp.json();
      setResult(data);
    } catch (err) {
      stepIntervals.forEach(clearTimeout);
      setError(err.message || String(err));
    } finally {
      setLoading(false);
    }
  }, [file]);

  return (
    <div className="app">
      {/* Header */}
      <header className="header">
        <h1>🎼 Sheet to MIDI</h1>
        <p>
          Upload a photo or scan of any sheet music — Claude reads the score
          and plays it back instantly.
        </p>
      </header>

      {/* Upload card */}
      <div className="card">
        <FileUploader
          onFileSelected={handleFileSelected}
          disabled={loading}
        />
        <button
          className="btn btn-primary"
          disabled={!file || loading}
          onClick={handleConvert}
        >
          {loading ? "Converting…" : "✨ Convert to MIDI"}
        </button>
      </div>

      {/* Error */}
      {error && (
        <ErrorBanner message={error} onDismiss={() => setError(null)} />
      )}

      {/* Loading */}
      {loading && <LoadingCard step={loadingStep} />}

      {/* Results */}
      {result && !loading && (
        <>
          {/* MIDI Player */}
          <div className="card">
            <MidiPlayer
              midiBase64={result.midi_base64}
              durationBeats={result.duration_beats}
              analysis={result.analysis}
              filename={result.filename}
            />
          </div>

          {/* Analysis */}
          <div className="card">
            <AnalysisResult analysis={result.analysis} />
          </div>

          {/* Convert another */}
          <div style={{ textAlign: "center" }}>
            <button
              className="btn btn-secondary"
              onClick={() => {
                setResult(null);
                setFile(null);
                setError(null);
              }}
            >
              ↩ Convert another score
            </button>
          </div>
        </>
      )}
    </div>
  );
}

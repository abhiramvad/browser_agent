const TRACK_COLORS = ["#7c6cf8", "#56cfaa", "#f7a94b", "#f87171", "#60a5fa", "#a78bfa"];

function totalNotes(analysis) {
  return (analysis.tracks || []).reduce((s, t) => s + (t.notes || []).length, 0);
}

export default function AnalysisResult({ analysis }) {
  const ts = analysis.time_signature;
  const tsStr = ts ? `${ts.numerator}/${ts.denominator}` : "—";

  return (
    <div>
      <p className="section-title">Musical Analysis</p>

      <div className="analysis-grid">
        <div className="info-chip">
          <div className="label">Tempo</div>
          <div className="value">{analysis.tempo || "—"} <span style={{ fontSize: "0.7rem", color: "var(--text-dim)" }}>BPM</span></div>
        </div>
        <div className="info-chip">
          <div className="label">Key</div>
          <div className="value" style={{ fontSize: "0.85rem" }}>{analysis.key || "—"}</div>
        </div>
        <div className="info-chip">
          <div className="label">Time</div>
          <div className="value">{tsStr}</div>
        </div>
        <div className="info-chip">
          <div className="label">Notes</div>
          <div className="value">{totalNotes(analysis)}</div>
        </div>
        {analysis.title && (
          <div className="info-chip" style={{ gridColumn: "1 / -1", textAlign: "left", display: "flex", gap: "0.5rem", alignItems: "center" }}>
            <div className="label" style={{ marginBottom: 0 }}>Title:</div>
            <div style={{ fontWeight: 600, fontSize: "0.9rem" }}>{analysis.title}</div>
            {analysis.composer && (
              <div style={{ color: "var(--text-dim)", fontSize: "0.85rem", marginLeft: "auto" }}>
                {analysis.composer}
              </div>
            )}
          </div>
        )}
        {analysis.tempo_marking && (
          <div className="info-chip">
            <div className="label">Marking</div>
            <div className="value" style={{ fontSize: "0.8rem" }}>{analysis.tempo_marking}</div>
          </div>
        )}
      </div>

      <p className="section-title">Tracks</p>
      <div className="track-list">
        {(analysis.tracks || []).map((track, i) => (
          <div key={i} className="track-item">
            <span
              className="track-dot"
              style={{ background: TRACK_COLORS[i % TRACK_COLORS.length] }}
            />
            <span className="track-name">{track.name || `Track ${i + 1}`}</span>
            <span className="track-count">{(track.notes || []).length} notes</span>
          </div>
        ))}
      </div>
    </div>
  );
}

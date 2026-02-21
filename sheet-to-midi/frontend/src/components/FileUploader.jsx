import { useCallback, useRef, useState } from "react";

const ACCEPTED = ".png,.jpg,.jpeg,.gif,.webp,.pdf";
const MAX_MB = 20;

function formatSize(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

export default function FileUploader({ onFileSelected, disabled }) {
  const [dragOver, setDragOver] = useState(false);
  const [file, setFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(null);
  const inputRef = useRef(null);

  const handleFile = useCallback((f) => {
    if (!f) return;
    if (f.size > MAX_MB * 1024 * 1024) {
      alert(`File is too large (${formatSize(f.size)}). Maximum is ${MAX_MB} MB.`);
      return;
    }
    setFile(f);

    // Show image preview (not for PDFs)
    if (f.type.startsWith("image/")) {
      const url = URL.createObjectURL(f);
      setPreviewUrl(url);
    } else {
      setPreviewUrl(null);
    }

    onFileSelected(f);
  }, [onFileSelected]);

  const onInputChange = (e) => {
    const f = e.target.files?.[0];
    if (f) handleFile(f);
  };

  const onDrop = useCallback((e) => {
    e.preventDefault();
    setDragOver(false);
    const f = e.dataTransfer.files?.[0];
    if (f) handleFile(f);
  }, [handleFile]);

  const onDragOver = (e) => { e.preventDefault(); setDragOver(true); };
  const onDragLeave = () => setDragOver(false);

  return (
    <div>
      <div
        className={`drop-zone ${dragOver ? "drag-over" : ""}`}
        onDrop={onDrop}
        onDragOver={onDragOver}
        onDragLeave={onDragLeave}
        onClick={() => !disabled && inputRef.current?.click()}
      >
        <input
          ref={inputRef}
          type="file"
          accept={ACCEPTED}
          onChange={onInputChange}
          disabled={disabled}
          onClick={(e) => e.stopPropagation()}
        />
        <span className="drop-icon">🎵</span>
        <h2>{file ? "Change sheet music" : "Drop your sheet music here"}</h2>
        <p>Supports PNG, JPEG, GIF, WebP images and PDF files · Max {MAX_MB} MB</p>
      </div>

      {file && (
        <div className="file-preview">
          <span>{file.type === "application/pdf" ? "📄" : "🖼️"}</span>
          <span className="file-name">{file.name}</span>
          <span className="file-size">{formatSize(file.size)}</span>
        </div>
      )}

      {previewUrl && (
        <div className="sheet-preview">
          <img src={previewUrl} alt="Sheet music preview" />
        </div>
      )}

      {file && file.type === "application/pdf" && (
        <div className="sheet-preview">
          <div className="pdf-badge">📄</div>
        </div>
      )}
    </div>
  );
}

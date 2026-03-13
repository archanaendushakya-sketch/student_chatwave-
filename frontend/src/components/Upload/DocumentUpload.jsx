/**
 * DocumentUpload — Drag-and-drop file upload component.
 * Supports PDF, Word, Excel, and Image files.
 */

import { useState, useRef } from "react";
import { uploadService } from "../../services/uploadService";
import { useAuth } from "../../context/AuthContext";

export default function DocumentUpload({ onUploadComplete }) {
  const [file, setFile] = useState(null);
  const [scope, setScope] = useState("college_wide");
  const [status, setStatus] = useState("idle"); // idle | uploading | success | error
  const [errorMsg, setErrorMsg] = useState("");
  const [dragOver, setDragOver] = useState(false);
  const fileInputRef = useRef(null);
  const { user } = useAuth();

  const acceptedTypes = [
    "application/pdf",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    "application/msword",
    "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    "application/vnd.ms-excel",
    "image/jpeg",
    "image/png",
    "image/jpg",
  ];

  const handleFileSelect = (selectedFile) => {
    if (!acceptedTypes.includes(selectedFile.type)) {
      setErrorMsg("Unsupported file type. Please upload PDF, Word, Excel, or Image files.");
      return;
    }
    if (selectedFile.size > 50 * 1024 * 1024) {
      setErrorMsg("File too large. Maximum 50MB allowed.");
      return;
    }
    setFile(selectedFile);
    setErrorMsg("");
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setDragOver(false);
    if (e.dataTransfer.files.length > 0) {
      handleFileSelect(e.dataTransfer.files[0]);
    }
  };

  const handleUpload = async () => {
    if (!file) return;
    setStatus("uploading");
    setErrorMsg("");

    try {
      const response = await uploadService.uploadDocument(
        file,
        scope,
        scope === "department" ? user.department : null
      );
      setStatus("success");
      setFile(null);
      if (onUploadComplete) onUploadComplete(response);
      setTimeout(() => setStatus("idle"), 3000);
    } catch (err) {
      setStatus("error");
      setErrorMsg(err.response?.data?.detail || "Upload failed. Please try again.");
    }
  };

  return (
    <div className="card">
      <div className="card-header">
        <span style={{ fontSize: "24px" }}>📁</span>
        <span className="card-title">Upload Document</span>
      </div>

      <div
        className={`upload-zone ${dragOver ? "drag-over" : ""}`}
        onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
        onDragLeave={() => setDragOver(false)}
        onDrop={handleDrop}
        onClick={() => fileInputRef.current?.click()}
      >
        <input
          type="file"
          ref={fileInputRef}
          style={{ display: "none" }}
          accept=".pdf,.doc,.docx,.xls,.xlsx,.jpg,.jpeg,.png"
          onChange={(e) => e.target.files[0] && handleFileSelect(e.target.files[0])}
        />
        <div className="upload-zone-icon">
          {file ? "✅" : "📤"}
        </div>
        <div className="upload-zone-text">
          {file ? file.name : "Drag & drop or click to upload"}
        </div>
        <div className="upload-zone-subtext">
          PDF, Word, Excel, or Image — Max 50MB
        </div>
      </div>

      {errorMsg && (
        <div className="auth-error" style={{ marginTop: "12px" }}>
          {errorMsg}
        </div>
      )}

      <div style={{ marginTop: "16px" }}>
        <label className="input-label">Scope</label>
        <div className="radio-group">
          <div className="radio-option">
            <input
              type="radio"
              id="doc-scope-college"
              name="doc-scope"
              value="college_wide"
              checked={scope === "college_wide"}
              onChange={(e) => setScope(e.target.value)}
            />
            <label htmlFor="doc-scope-college">🏫 College-wide</label>
          </div>
          <div className="radio-option">
            <input
              type="radio"
              id="doc-scope-dept"
              name="doc-scope"
              value="department"
              checked={scope === "department"}
              onChange={(e) => setScope(e.target.value)}
            />
            <label htmlFor="doc-scope-dept">🏷️ My Department</label>
          </div>
        </div>
      </div>

      <button
        className={`btn ${status === "success" ? "btn-success" : "btn-primary"}`}
        style={{ width: "100%" }}
        onClick={handleUpload}
        disabled={!file || status === "uploading"}
      >
        {status === "uploading"
          ? "Uploading..."
          : status === "success"
          ? "✅ Uploaded Successfully"
          : "Upload Document"}
      </button>
    </div>
  );
}

/**
 * DocumentList — Lists uploaded documents with status and delete controls.
 * Used by faculty (own docs) and admin (all college docs).
 * Refreshes when refreshTrigger prop changes.
 */

import { useState, useEffect } from "react";
import api from "../../services/api";

export default function DocumentList({ refreshTrigger }) {
  const [documents, setDocuments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [deletingId, setDeletingId] = useState(null);
  const [confirmId, setConfirmId] = useState(null);

  const fetchDocuments = async () => {
    try {
      const response = await api.get("/upload/documents");
      setDocuments(response.data);
    } catch (err) {
      console.error("Failed to fetch documents", err);
    } finally {
      setLoading(false);
    }
  };

  // fetch documents when component first loads (and when refreshTrigger changes)
  useEffect(() => {
    fetchDocuments();
  }, [refreshTrigger]);

  const handleDeleteClick = (docId) => setConfirmId(docId);

  const handleConfirmDelete = async (docId) => {
    setDeletingId(docId);
    try {
      await api.delete(`/upload/document/${docId}`);
      setDocuments((prev) => prev.filter((d) => d.id !== docId));
      setConfirmId(null);
    } catch (err) {
      alert(
        err.response?.data?.detail ||
          "Failed to delete document. Please try again."
      );
    } finally {
      setDeletingId(null);
    }
  };

  // green for completed, red for failed, yellow for processing
  const getStatusColor = (status) => {
    switch (status) {
      case "completed":  return "#6bcb77";
      case "failed":     return "#ff6b6b";
      case "processing": return "#ffd93d";
      default:           return "#9e9eb8";
    }
  };

  const getStatusIcon = (status) => {
    switch (status) {
      case "completed":  return "✅";
      case "failed":     return "❌";
      case "processing": return "⏳";
      default:           return "🕐";
    }
  };

  const getFileIcon = (fileType) => {
    switch (fileType) {
      case "pdf":   return "📄";
      case "word":  return "📝";
      case "excel": return "📊";
      case "image": return "🖼️";
      default:      return "📁";
    }
  };

  // TODO: add pagination if document list gets too long
  if (loading) {
    return (
      <p style={{ color: "#5c5c7a", fontSize: "13px" }}>
        Loading documents...
      </p>
    );
  }

  if (documents.length === 0) {
    return (
      <p style={{ color: "#5c5c7a", fontSize: "13px" }}>
        No documents uploaded yet.
      </p>
    );
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
      {documents.map((doc) => (
        <div
          key={doc.id}
          style={{
            backgroundColor: "#13151f",
            border: "1px solid #2d2f45",
            borderRadius: "10px",
            padding: "14px 16px",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            gap: "12px",
          }}
        >
          {/* Left — file info */}
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{
              display: "flex",
              alignItems: "center",
              gap: "8px",
              marginBottom: "4px",
            }}>
              <span>{getFileIcon(doc.file_type)}</span>
              <span style={{
                color: "#e8eaf6",
                fontSize: "13px",
                fontWeight: "500",
                overflow: "hidden",
                textOverflow: "ellipsis",
                whiteSpace: "nowrap",
              }}>
                {doc.file_name}
              </span>
            </div>
            <div style={{
              display: "flex",
              alignItems: "center",
              gap: "12px",
              flexWrap: "wrap",
            }}>
              <span style={{
                fontSize: "11px",
                color: getStatusColor(doc.processing_status),
              }}>
                {getStatusIcon(doc.processing_status)} {doc.processing_status}
              </span>
              <span style={{ fontSize: "11px", color: "#5c5c7a" }}>
                {doc.scope === "college_wide"
                  ? "🏫 College-wide"
                  : `📌 ${doc.department}`}
              </span>
              {doc.processing_status === "failed" && doc.error_message && (
                <span
                  style={{
                    fontSize: "11px",
                    color: "#ff6b6b",
                    maxWidth: "200px",
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                    whiteSpace: "nowrap",
                  }}
                  title={doc.error_message}
                >
                  {doc.error_message}
                </span>
              )}
            </div>
          </div>

          {/* Right — delete controls */}
          <div style={{ display: "flex", gap: "8px", flexShrink: 0 }}>
            {confirmId !== doc.id ? (
              <button
                onClick={() => handleDeleteClick(doc.id)}
                style={{
                  background: "none",
                  border: "1px solid #2d2f45",
                  borderRadius: "6px",
                  color: "#5c5c7a",
                  cursor: "pointer",
                  fontSize: "12px",
                  padding: "5px 12px",
                  transition: "all 0.2s",
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.borderColor = "#ff6b6b";
                  e.currentTarget.style.color = "#ff6b6b";
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.borderColor = "#2d2f45";
                  e.currentTarget.style.color = "#5c5c7a";
                }}
              >
                🗑 Delete
              </button>
            ) : (
              <>
                <button
                  onClick={() => handleConfirmDelete(doc.id)}
                  disabled={deletingId === doc.id}
                  style={{
                    background: "#ff6b6b22",
                    border: "1px solid #ff6b6b",
                    borderRadius: "6px",
                    color: "#ff6b6b",
                    cursor: "pointer",
                    fontSize: "12px",
                    padding: "5px 12px",
                  }}
                >
                  {deletingId === doc.id ? "Deleting..." : "Confirm"}
                </button>
                <button
                  onClick={() => setConfirmId(null)}
                  style={{
                    background: "none",
                    border: "1px solid #2d2f45",
                    borderRadius: "6px",
                    color: "#9e9eb8",
                    cursor: "pointer",
                    fontSize: "12px",
                    padding: "5px 12px",
                  }}
                >
                  Cancel
                </button>
              </>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}

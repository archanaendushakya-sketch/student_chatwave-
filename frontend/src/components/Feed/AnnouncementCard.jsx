/**
 * AnnouncementCard — Single announcement in the feed.
 * Shows author, date, content, scope badge, and a delete button
 * for faculty (own posts) and admin (all posts).
 */

import { useState } from "react";
import { useAuth } from "../../context/AuthContext";

export default function AnnouncementCard({ announcement, onDelete }) {
  const { user } = useAuth();
  const [deleting, setDeleting] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  // Faculty can delete their own posts; admin can delete any post
  // only faculty and admin can delete posts
  const canDelete = Boolean(
    user &&
    (
      user.role === "admin" ||
      (
        user.role === "faculty" &&
        announcement.posted_by !== null &&
        announcement.posted_by !== undefined &&
        String(announcement.posted_by).trim() === String(user.id).trim()
      )
    )
  );
  // leaving this in for debugging, canDelete should be true for own posts
  console.log("canDelete:", canDelete);

  const handleDeleteClick = () => setConfirmDelete(true);
  const handleCancelDelete = () => setConfirmDelete(false);

  const handleConfirmDelete = async () => {
    setDeleting(true);
    try {
      if (onDelete) await onDelete(announcement.id);
    } catch {
      setDeleting(false);
      setConfirmDelete(false);
    }
  };

  const formatDate = (dateStr) => {
    if (!dateStr) return "";
    return new Date(dateStr).toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  return (
    <div className="feed-card" style={{ position: "relative" }}>
      {/* Header row — poster name, date, delete button */}
      <div className="feed-card-header" style={{ alignItems: "flex-start" }}>
        <div>
          <span className="feed-card-author">
            {announcement.author_name || "Faculty"}
          </span>
          <span className="feed-card-date" style={{ marginLeft: "12px" }}>
            {formatDate(announcement.created_at)}
          </span>
        </div>

        {/* Delete button — first click */}
        {canDelete && !confirmDelete && (
          <button
            onClick={handleDeleteClick}
            style={{
              background: "none",
              border: "1px solid #2d2f45",
              borderRadius: "6px",
              color: "#5c5c7a",
              cursor: "pointer",
              fontSize: "12px",
              padding: "4px 10px",
              transition: "all 0.2s",
              flexShrink: 0,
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
        )}

        {/* Confirm / Cancel row */}
        {canDelete && confirmDelete && (
          <div style={{ display: "flex", gap: "8px", flexShrink: 0 }}>
            <button
              onClick={handleConfirmDelete}
              disabled={deleting}
              style={{
                background: "#ff6b6b22",
                border: "1px solid #ff6b6b",
                borderRadius: "6px",
                color: "#ff6b6b",
                cursor: "pointer",
                fontSize: "12px",
                padding: "4px 10px",
              }}
            >
              {deleting ? "Deleting..." : "Confirm"}
            </button>
            <button
              onClick={handleCancelDelete}
              style={{
                background: "none",
                border: "1px solid #2d2f45",
                borderRadius: "6px",
                color: "#9e9eb8",
                cursor: "pointer",
                fontSize: "12px",
                padding: "4px 10px",
              }}
            >
              Cancel
            </button>
          </div>
        )}
      </div>

      <div className="feed-card-content">{announcement.content}</div>

      <span
        className={`feed-card-scope ${
          announcement.scope === "college_wide" ? "college-wide" : "department"
        }`}
      >
        {announcement.scope === "college_wide"
          ? "🏫 College-wide"
          : `🏷️ ${announcement.department || "Department"}`}
      </span>
    </div>
  );
}

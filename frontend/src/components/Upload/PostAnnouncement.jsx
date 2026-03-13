/**
 * PostAnnouncement — Form for faculty/admin to post text announcements.
 */

import { useState } from "react";
import { uploadService } from "../../services/uploadService";
import { useAuth } from "../../context/AuthContext";

export default function PostAnnouncement({ onPostComplete }) {
  const [content, setContent] = useState("");
  const [scope, setScope] = useState("college_wide");
  const [status, setStatus] = useState("idle"); // idle | posting | success | error
  const [errorMsg, setErrorMsg] = useState("");
  const { user } = useAuth();

  const handlePost = async (e) => {
    e.preventDefault();
    if (!content.trim()) return;

    setStatus("posting");
    setErrorMsg("");

    try {
      await uploadService.postAnnouncement(
        content,
        scope,
        scope === "department" ? user.department : null
      );
      setStatus("success");
      setContent("");
      if (onPostComplete) onPostComplete();
      setTimeout(() => setStatus("idle"), 3000);
    } catch (err) {
      setStatus("error");
      setErrorMsg(err.response?.data?.detail || "Failed to post. Please try again.");
    }
  };

  return (
    <div className="card">
      <div className="card-header">
        <span style={{ fontSize: "24px" }}>📝</span>
        <span className="card-title">Write Announcement</span>
      </div>

      <form onSubmit={handlePost}>
        <div className="input-group">
          <textarea
            className="input-field"
            placeholder="Write your announcement here..."
            value={content}
            onChange={(e) => setContent(e.target.value)}
            rows={5}
            required
          />
        </div>

        {errorMsg && (
          <div className="auth-error" style={{ marginBottom: "12px" }}>
            {errorMsg}
          </div>
        )}

        <div className="input-group">
          <label className="input-label">Scope</label>
          <div className="radio-group">
            <div className="radio-option">
              <input
                type="radio"
                id="ann-scope-college"
                name="ann-scope"
                value="college_wide"
                checked={scope === "college_wide"}
                onChange={(e) => setScope(e.target.value)}
              />
              <label htmlFor="ann-scope-college">🏫 College-wide</label>
            </div>
            <div className="radio-option">
              <input
                type="radio"
                id="ann-scope-dept"
                name="ann-scope"
                value="department"
                checked={scope === "department"}
                onChange={(e) => setScope(e.target.value)}
              />
              <label htmlFor="ann-scope-dept">🏷️ My Department</label>
            </div>
          </div>
        </div>

        <button
          type="submit"
          className={`btn ${status === "success" ? "btn-success" : "btn-primary"}`}
          style={{ width: "100%" }}
          disabled={!content.trim() || status === "posting"}
        >
          {status === "posting"
            ? "Posting..."
            : status === "success"
            ? "✅ Posted Successfully"
            : "Post Announcement"}
        </button>
      </form>
    </div>
  );
}

/**
 * FacultyDashboard — Main page for faculty members.
 * Grid layout: Post Announcement + Upload Document (top), Recent Posts (bottom)
 * Includes upload status polling and delete button on own announcements.
 */

import { useState, useEffect } from "react";
import Navbar from "../components/Layout/Navbar";
import PostAnnouncement from "../components/Upload/PostAnnouncement";
import DocumentUpload from "../components/Upload/DocumentUpload";
import DocumentList from "../components/Upload/DocumentList";
import AnnouncementCard from "../components/Feed/AnnouncementCard";
import { uploadService } from "../services/uploadService";
import { useAuth } from "../context/AuthContext";
import api from "../services/api";

export default function FacultyDashboard() {
  const [myAnnouncements, setMyAnnouncements] = useState([]);
  const [loading, setLoading] = useState(true);
  const [uploadStatus, setUploadStatus] = useState("");
  const [docRefresh, setDocRefresh] = useState(0);
  const { user } = useAuth();

  const fetchMyPosts = async () => {
    try {
      const data = await uploadService.getMyAnnouncements();
      setMyAnnouncements(data);
    } catch (err) {
      console.error("Failed to fetch announcements:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMyPosts();
  }, []);

  const pollDocumentStatus = (documentId) => {
    const maxAttempts = 20;
    let attempts = 0;
    const interval = setInterval(async () => {
      attempts++;
      try {
        const response = await api.get(`/upload/document/${documentId}/status`);
        const { processing_status, error_message } = response.data;
        if (processing_status === "completed") {
          clearInterval(interval);
          setUploadStatus(
            "✅ Document processed successfully. Students can now search it."
          );
        } else if (processing_status === "failed") {
          clearInterval(interval);
          setUploadStatus(
            `❌ Document saved but processing failed: ${error_message}`
          );
        } else if (attempts >= maxAttempts) {
          clearInterval(interval);
          setUploadStatus(
            "⚠️ Document uploaded but processing is taking longer than expected."
          );
        }
      } catch (err) {
        clearInterval(interval);
      }
    }, 3000);
  };

  const handleUploadComplete = (docUploadResult) => {
    // refresh document list after successful upload
    fetchMyPosts();
    setDocRefresh((prev) => prev + 1);
    // poll every 3 seconds to check if document is done processing
    if (docUploadResult?.document_id) {
      setUploadStatus("⏳ Processing document...");
      pollDocumentStatus(docUploadResult.document_id);
    }
  };

  const handleDeleteAnnouncement = async (announcementId) => {
    try {
      await api.delete(`/upload/announcement/${announcementId}`);
      setMyAnnouncements((prev) =>
        prev.filter((a) => a.id !== announcementId)
      );
    } catch (err) {
      alert(
        err.response?.data?.detail || "Failed to delete. Please try again."
      );
      throw err;
    }
  };

  return (
    <div className="main-content">
      <div style={{
        background: "linear-gradient(90deg, #6c63ff22, #4ecdc422)",
        borderBottom: "1px solid #2d2f45",
        padding: "8px 24px",
        fontSize: "12px",
        color: "#9e9eb8",
        textAlign: "center",
      }}>
        🧪 Test Mode — Logged in as <strong style={{ color: "#e8eaf6" }}>
          {user?.name}
        </strong> ({user?.role} · {user?.college_name})
      </div>
      <Navbar />
      <div className="page-container">
        <div className="dashboard-grid">
          <PostAnnouncement onPostComplete={fetchMyPosts} />
          <div>
            <DocumentUpload onUploadComplete={handleUploadComplete} />
            {uploadStatus && (
              <p style={{
                marginTop: "12px",
                fontSize: "13px",
                color: uploadStatus.startsWith("✅") ? "#6bcb77"
                  : uploadStatus.startsWith("❌") ? "#ff6b6b"
                  : "#ffd93d",
              }}>
                {uploadStatus}
              </p>
            )}
          </div>
        </div>

        {/* Uploaded Documents list */}
        <div style={{
          marginTop: "32px",
          backgroundColor: "#1a1d27",
          borderRadius: "16px",
          padding: "24px",
          border: "1px solid #2d2f45",
        }}>
          <h3 style={{
            color: "#e8eaf6",
            fontSize: "16px",
            fontWeight: "600",
            margin: "0 0 16px 0",
          }}>
            📁 Uploaded Documents
          </h3>
          <DocumentList refreshTrigger={docRefresh} />
        </div>

        <div style={{ marginTop: "32px" }}>
          <h2 style={{
            fontSize: "18px",
            marginBottom: "16px",
            fontFamily: "'Sora', sans-serif",
          }}>
            📋 Your Recent Posts
          </h2>

          {loading ? (
            <div className="empty-state">
              <div className="empty-state-text animate-pulse">Loading...</div>
            </div>
          ) : myAnnouncements.length === 0 ? (
            <div className="empty-state">
              <div className="empty-state-icon">📝</div>
              <div className="empty-state-text">No posts yet</div>
              <div className="empty-state-subtext">
                Create your first announcement above
              </div>
            </div>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
              {myAnnouncements.map((ann) => (
                <AnnouncementCard
                  key={ann.id}
                  announcement={ann}
                  onDelete={handleDeleteAnnouncement}
                />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

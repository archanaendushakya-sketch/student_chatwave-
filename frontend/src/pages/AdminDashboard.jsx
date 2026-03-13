/**
 * AdminDashboard — Main page for college admins.
 * Tabs: Post & Upload | Manage Users
 * Includes all faculty features plus user management.
 */

import { useState, useEffect } from "react";
import Navbar from "../components/Layout/Navbar";
import PostAnnouncement from "../components/Upload/PostAnnouncement";
import DocumentUpload from "../components/Upload/DocumentUpload";
import AnnouncementCard from "../components/Feed/AnnouncementCard";
import AnnouncementFeed from "../components/Feed/AnnouncementFeed";
import DocumentList from "../components/Upload/DocumentList";
import { uploadService } from "../services/uploadService";
import api from "../services/api";
import { useAuth } from "../context/AuthContext";

export default function AdminDashboard() {
  const [activeTab, setActiveTab] = useState("post"); // post | users
  const [myAnnouncements, setMyAnnouncements] = useState([]);
  const [users, setUsers] = useState([]);
  const [loadingAnn, setLoadingAnn] = useState(true);
  const [loadingUsers, setLoadingUsers] = useState(false);
  const { user } = useAuth();

  const fetchMyPosts = async () => {
    try {
      const data = await uploadService.getMyAnnouncements();
      setMyAnnouncements(data);
    } catch (err) {
      console.error("Failed to fetch announcements:", err);
    } finally {
      setLoadingAnn(false);
    }
  };

  const fetchUsers = async () => {
    setLoadingUsers(true);
    try {
      const response = await api.get("/auth/users");
      setUsers(response.data);
    } catch (err) {
      // Users endpoint may not exist yet — show empty
      setUsers([]);
    } finally {
      setLoadingUsers(false);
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

  useEffect(() => {
    fetchMyPosts();
  }, []);

  useEffect(() => {
    if (activeTab === "users") {
      fetchUsers();
    }
  }, [activeTab]);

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
        <div className="tabs">
          <button
            className={`tab ${activeTab === "post" ? "active" : ""}`}
            onClick={() => setActiveTab("post")}
          >
            📝 Post & Upload
          </button>
          <button
            className={`tab ${activeTab === "users" ? "active" : ""}`}
            onClick={() => setActiveTab("users")}
          >
            👥 Manage Users
          </button>
        </div>

        {activeTab === "post" && (
          <>
            <div className="dashboard-grid">
              <PostAnnouncement onPostComplete={fetchMyPosts} />
              <DocumentUpload onUploadComplete={fetchMyPosts} />
            </div>

            {/* All college announcements — admin sees everything */}
            <div style={{ marginTop: "32px" }}>
              <h2 style={{
                fontSize: "18px",
                marginBottom: "16px",
                fontFamily: "'Sora', sans-serif",
              }}>
                📢 All College Announcements
              </h2>
              <AnnouncementFeed />
            </div>

            {/* All college documents — admin sees everything */}
            <div style={{
              marginTop: "24px",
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
                📁 All College Documents
              </h3>
              <DocumentList refreshTrigger={0} />
            </div>

            <div style={{ marginTop: "32px" }}>
              <h2
                style={{
                  fontSize: "18px",
                  marginBottom: "16px",
                  fontFamily: "'Sora', sans-serif",
                }}
              >
                📋 Your Recent Posts
              </h2>

              {loadingAnn ? (
                <div className="empty-state">
                  <div className="empty-state-text animate-pulse">Loading...</div>
                </div>
              ) : myAnnouncements.length === 0 ? (
                <div className="empty-state">
                  <div className="empty-state-icon">📝</div>
                  <div className="empty-state-text">No posts yet</div>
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
          </>
        )}

        {activeTab === "users" && (
          <div className="card">
            <div className="card-header">
              <span style={{ fontSize: "24px" }}>👥</span>
              <span className="card-title">
                College Users — {user?.college_name}
              </span>
            </div>

            {loadingUsers ? (
              <div className="empty-state">
                <div className="empty-state-text animate-pulse">Loading users...</div>
              </div>
            ) : users.length === 0 ? (
              <div className="empty-state">
                <div className="empty-state-icon">👤</div>
                <div className="empty-state-text">No users found</div>
                <div className="empty-state-subtext">
                  Users from your college will appear here
                </div>
              </div>
            ) : (
              <div style={{ overflowX: "auto" }}>
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th>Name</th>
                      <th>College ID</th>
                      <th>Role</th>
                      <th>Department</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {users.map((u) => (
                      <tr key={u.id}>
                        <td>{u.name}</td>
                        <td>{u.college_id}</td>
                        <td>
                          <span
                            className={`status-badge ${
                              u.role === "admin"
                                ? "processing"
                                : u.role === "faculty"
                                ? "completed"
                                : "pending"
                            }`}
                          >
                            {u.role}
                          </span>
                        </td>
                        <td>{u.department || "—"}</td>
                        <td>
                          <span
                            className={`status-badge ${
                              u.is_active ? "completed" : "failed"
                            }`}
                          >
                            {u.is_active ? "Active" : "Inactive"}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

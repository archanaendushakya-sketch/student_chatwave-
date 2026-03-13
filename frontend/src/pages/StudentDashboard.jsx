/**
 * StudentDashboard — Main page for students.
 * Split layout: Announcement Feed (left 30%) + Chat Window (right 70%)
 * Includes a Settings modal with Google Calendar connection.
 */

import { useState } from "react";
import Navbar from "../components/Layout/Navbar";
import ChatWindow from "../components/Chat/ChatWindow";
import AnnouncementFeed from "../components/Feed/AnnouncementFeed";
import GoogleCalendarConnect from "../components/Settings/GoogleCalendarConnect";
import { useAuth } from "../context/AuthContext";

// TODO: add message history persistence later
export default function StudentDashboard() {
  const [showSettings, setShowSettings] = useState(false);
  const { user } = useAuth();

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
      <Navbar>
        <button
          className="btn btn-ghost"
          onClick={() => setShowSettings(true)}
          title="Settings"
          style={{ fontSize: "18px", padding: "6px 10px" }}
        >
          ⚙️
        </button>
      </Navbar>
      <div className="dashboard-split">
        <div className="dashboard-sidebar">
          <div className="dashboard-sidebar-header">
            <div className="dashboard-sidebar-title">📢 Announcements</div>
          </div>
          <AnnouncementFeed />
        </div>
        {/* connect to websocket when component loads - handled inside ChatWindow */}
        <ChatWindow onOpenSettings={() => setShowSettings(true)} />
      </div>

      {/* Settings Modal */}
      {showSettings && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(0, 0, 0, 0.6)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 1000,
            backdropFilter: "blur(4px)",
          }}
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowSettings(false);
          }}
        >
          <div
            className="card"
            style={{
              width: "100%",
              maxWidth: "480px",
              animation: "fadeInUp 0.3s ease",
            }}
          >
            <div style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              marginBottom: "16px",
            }}>
              <h2 style={{
                fontSize: "18px",
                fontFamily: "'Sora', sans-serif",
                fontWeight: 700,
              }}>
                ⚙️ Settings
              </h2>
              <button
                className="btn btn-ghost"
                onClick={() => setShowSettings(false)}
                style={{ fontSize: "18px", padding: "4px 8px" }}
              >
                ✕
              </button>
            </div>

            <div style={{
              borderTop: "1px solid var(--border)",
              paddingTop: "12px",
            }}>
              <GoogleCalendarConnect />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/**
 * GoogleCalendarConnect — Settings component for Google Calendar integration.
 * Checks connection status and provides connect/disconnect functionality.
 */

import { useState, useEffect } from "react";
import api from "../../services/api";

export default function GoogleCalendarConnect() {
  const [connected, setConnected] = useState(false);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);

  const checkStatus = async () => {
    try {
      const response = await api.get("/calendar/status");
      setConnected(response.data.connected);
    } catch {
      setConnected(false);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    checkStatus();

    // Check URL params for OAuth callback result
    const params = new URLSearchParams(window.location.search);
    const calendarParam = params.get("calendar");
    if (calendarParam === "connected") {
      setConnected(true);
      // Clean up URL
      window.history.replaceState({}, "", window.location.pathname);
    }
  }, []);

  const handleConnect = async () => {
    setActionLoading(true);
    try {
      const response = await api.get("/calendar/auth-url");
      window.location.href = response.data.auth_url;
    } catch {
      setActionLoading(false);
      alert("Failed to start Google Calendar connection. Please try again.");
    }
  };

  const handleDisconnect = async () => {
    setActionLoading(true);
    try {
      await api.post("/calendar/disconnect");
      setConnected(false);
    } catch {
      alert("Failed to disconnect. Please try again.");
    } finally {
      setActionLoading(false);
    }
  };

  if (loading) {
    return (
      <div style={{ padding: "16px", color: "var(--text-muted)", fontSize: "14px" }}>
        Checking calendar status...
      </div>
    );
  }

  return (
    <div style={{ padding: "16px" }}>
      <div style={{ display: "flex", alignItems: "center", gap: "12px", marginBottom: "12px" }}>
        <span style={{ fontSize: "20px" }}>📅</span>
        <span style={{ fontFamily: "'Sora', sans-serif", fontWeight: 600, fontSize: "15px" }}>
          Google Calendar
        </span>
      </div>

      {connected ? (
        <div>
          <div style={{
            display: "flex",
            alignItems: "center",
            gap: "8px",
            padding: "12px 16px",
            background: "rgba(107, 203, 119, 0.1)",
            border: "1px solid rgba(107, 203, 119, 0.3)",
            borderRadius: "var(--radius-md)",
            color: "var(--success)",
            fontSize: "14px",
            marginBottom: "12px",
          }}>
            ✅ Google Calendar Connected
          </div>
          <button
            className="btn btn-ghost"
            onClick={handleDisconnect}
            disabled={actionLoading}
            style={{ fontSize: "13px", color: "var(--error)" }}
          >
            {actionLoading ? "Disconnecting..." : "Disconnect"}
          </button>
        </div>
      ) : (
        <div>
          <p style={{ fontSize: "13px", color: "var(--text-secondary)", marginBottom: "12px" }}>
            Connect your Google Calendar to automatically save event reminders detected by ChatWave.
          </p>
          <button
            className="btn btn-primary"
            onClick={handleConnect}
            disabled={actionLoading}
          >
            {actionLoading ? "Redirecting..." : "Connect Google Calendar"}
          </button>
        </div>
      )}
    </div>
  );
}

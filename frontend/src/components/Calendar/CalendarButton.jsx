/**
 * CalendarButton — Shows when a date is detected in a bot answer.
 * Calls POST /calendar/add-event directly.
 * If 401, shows "Connect Google Calendar in Settings first".
 * Never triggers an OAuth popup from inside chat.
 */

import { useState } from "react";
import { calendarService } from "../../services/calendarService";

export default function CalendarButton({ detectedDate, eventDescription, onOpenSettings }) {
  const [status, setStatus] = useState("idle"); // idle | loading | success | error | needs_connect

  const handleAddToCalendar = async () => {
    setStatus("loading");
    try {
      await calendarService.addEvent({
        event_title: eventDescription,
        event_date: detectedDate,
        event_description: `Reminder set by ChatWave for: ${eventDescription}`,
      });
      setStatus("success");
    } catch (err) {
      if (err.response?.status === 401) {
        setStatus("needs_connect");
      } else {
        setStatus("error");
      }
    }
  };

  if (status === "success") {
    return <span className="calendar-success">✅ Added to Calendar</span>;
  }

  if (status === "needs_connect") {
    return (
      <div style={{ display: "flex", alignItems: "center", gap: "8px", marginTop: "4px" }}>
        <span style={{
          fontSize: "13px",
          color: "var(--accent-warning)",
          background: "rgba(255, 217, 61, 0.1)",
          border: "1px solid rgba(255, 217, 61, 0.3)",
          borderRadius: "var(--radius-full)",
          padding: "6px 14px",
        }}>
          ⚠️ Connect Google Calendar in Settings first
        </span>
        {onOpenSettings && (
          <button
            className="btn-calendar"
            onClick={onOpenSettings}
            style={{ fontSize: "12px" }}
          >
            ⚙️ Open Settings
          </button>
        )}
      </div>
    );
  }

  if (status === "error") {
    return (
      <button className="btn-calendar" onClick={handleAddToCalendar}>
        ❌ Failed — Retry
      </button>
    );
  }

  return (
    <button
      onClick={handleAddToCalendar}
      disabled={status === "loading"}
      className="btn-calendar"
    >
      {status === "loading"
        ? "Adding..."
        : `📅 Add "${eventDescription}" to Calendar`}
    </button>
  );
}

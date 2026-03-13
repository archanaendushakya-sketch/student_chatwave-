/**
 * ChatMessage — Single chat message bubble.
 * Renders differently for user vs bot messages.
 * Shows source badges and calendar button for bot messages.
 */

import SourceBadge from "./SourceBadge";
import CalendarButton from "../Calendar/CalendarButton";

export default function ChatMessage({ message, onOpenSettings }) {
  const { type, text, sources, detectedDate, dateEvent } = message;
  const isUser = type === "user";

  return (
    <div style={{ display: "flex", flexDirection: "column" }}>
      <div className={`chat-bubble ${isUser ? "chat-bubble-user" : "chat-bubble-bot"}`}>
        <div style={{ whiteSpace: "pre-wrap" }}>{text}</div>
      </div>

      {!isUser && sources && sources.length > 0 && (
        <div style={{ alignSelf: "flex-start", display: "flex", flexWrap: "wrap", gap: "4px", marginTop: "4px" }}>
          {sources.map((source, i) => (
            <SourceBadge key={i} source={source} />
          ))}
        </div>
      )}

      {!isUser && detectedDate && dateEvent && (
        <div style={{ alignSelf: "flex-start", marginTop: "8px" }}>
          <CalendarButton
            detectedDate={detectedDate}
            eventDescription={dateEvent}
            onOpenSettings={onOpenSettings}
          />
        </div>
      )}
    </div>
  );
}

/**
 * ChatWindow — Main chat interface component.
 * Manages WebSocket connection, message state, typing indicators,
 * and auto-scroll behavior.
 */

import { useState, useEffect, useRef, useCallback } from "react";
import { useAuth } from "../../context/AuthContext";
import { useWebSocket } from "../../hooks/useWebSocket";
import { chatService } from "../../services/chatService";
import ChatMessage from "./ChatMessage";
import ChatInput from "./ChatInput";

export default function ChatWindow({ onOpenSettings }) {
  const { user } = useAuth();
  const [messages, setMessages] = useState([]);
  const [isTyping, setIsTyping] = useState(false);
  const messagesEndRef = useRef(null);

  const { isConnected, isReconnecting, sendMessage, setOnMessage } =
    useWebSocket(user?.id, user?.college_name);

  // Scroll to bottom on new messages
  const scrollToBottom = useCallback(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, []);

  useEffect(() => {
    scrollToBottom();
  }, [messages, isTyping, scrollToBottom]);

  // Load chat history on mount
  useEffect(() => {
    const loadHistory = async () => {
      try {
        const history = await chatService.getHistory();
        const historyMessages = [];
        for (const item of history) {
          historyMessages.push({
            type: "user",
            text: item.question,
          });
          historyMessages.push({
            type: "bot",
            text: item.answer,
            sources: item.sources || [],
            detectedDate: null,
            dateEvent: null,
          });
        }
        setMessages(historyMessages);
      } catch (err) {
        // Silently fail on history load
      }
    };
    if (user) loadHistory();
  }, [user]);

  // Handle incoming WebSocket messages
  useEffect(() => {
    setOnMessage((data) => {
      if (data.type === "typing") {
        setIsTyping(data.status);
      } else if (data.type === "answer") {
        setIsTyping(false);
        setMessages((prev) => [
          ...prev,
          {
            type: "bot",
            text: data.answer,
            sources: data.sources || [],
            detectedDate: data.detected_date,
            dateEvent: data.date_event,
          },
        ]);
      } else if (data.type === "error") {
        setIsTyping(false);
        setMessages((prev) => [
          ...prev,
          {
            type: "bot",
            text: data.message || "Something went wrong. Please try again.",
            sources: [],
          },
        ]);
      }
    });
  }, [setOnMessage]);

  const handleSend = (text) => {
    // Add user message immediately
    setMessages((prev) => [...prev, { type: "user", text }]);

    // Send via WebSocket
    const sent = sendMessage({ question: text });
    if (!sent) {
      setMessages((prev) => [
        ...prev,
        {
          type: "bot",
          text: "Connection lost. Please wait while we reconnect...",
          sources: [],
        },
      ]);
    }
  };

  return (
    <div className="chat-container">
      <div className="chat-messages">
        {messages.length === 0 && !isTyping && (
          <div className="empty-state">
            <div className="empty-state-icon">🌊</div>
            <div className="empty-state-text">Welcome to ChatWave!</div>
            <div className="empty-state-subtext">
              Ask me anything about your college announcements, documents, and deadlines.
            </div>
          </div>
        )}

        {messages.map((msg, i) => (
          <ChatMessage key={i} message={msg} onOpenSettings={onOpenSettings} />
        ))}

        {isTyping && (
          <div className="typing-indicator">
            <div className="typing-dot" />
            <div className="typing-dot" />
            <div className="typing-dot" />
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {isReconnecting && (
        <div
          style={{
            padding: "8px 24px",
            background: "rgba(255, 217, 61, 0.1)",
            borderTop: "1px solid rgba(255, 217, 61, 0.3)",
            color: "var(--accent-warning)",
            fontSize: "13px",
            textAlign: "center",
          }}
        >
          ⚡ Reconnecting to chat server...
        </div>
      )}

      <ChatInput onSend={handleSend} disabled={!isConnected} />
    </div>
  );
}

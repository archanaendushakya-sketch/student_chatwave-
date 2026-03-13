/**
 * AnnouncementFeed — Scrollable list of announcements.
 * Fetches and displays announcements relevant to the current user.
 * Faculty and admin users see a delete button on each card.
 */

import { useState, useEffect } from "react";
import { uploadService } from "../../services/uploadService";
import api from "../../services/api";
import AnnouncementCard from "./AnnouncementCard";

export default function AnnouncementFeed() {
  const [announcements, setAnnouncements] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchAnnouncements = async () => {
    try {
      const data = await uploadService.getAnnouncements();
      setAnnouncements(data);
    } catch (err) {
      console.error("Failed to fetch announcements:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAnnouncements();
    // Poll for new announcements every 30 seconds
    const interval = setInterval(fetchAnnouncements, 30000);
    return () => clearInterval(interval);
  }, []);

  const handleDeleteAnnouncement = async (announcementId) => {
    try {
      await api.delete(`/upload/announcement/${announcementId}`);
      // Remove from local state immediately without refetching
      setAnnouncements((prev) => prev.filter((a) => a.id !== announcementId));
    } catch (err) {
      alert(
        err.response?.data?.detail ||
          "Failed to delete announcement. Please try again."
      );
      throw err; // Re-throw so AnnouncementCard knows it failed
    }
  };

  if (loading) {
    return (
      <div className="feed-container">
        <div className="empty-state">
          <div className="empty-state-text animate-pulse">Loading announcements...</div>
        </div>
      </div>
    );
  }

  if (announcements.length === 0) {
    return (
      <div className="feed-container">
        <div className="empty-state">
          <div className="empty-state-icon">📢</div>
          <div className="empty-state-text">No announcements yet</div>
          <div className="empty-state-subtext">
            Check back later for updates from your college
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="feed-container">
      {announcements.map((ann) => (
        <AnnouncementCard
          key={ann.id}
          announcement={ann}
          onDelete={handleDeleteAnnouncement}
        />
      ))}
    </div>
  );
}

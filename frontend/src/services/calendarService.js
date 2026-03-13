/**
 * Calendar service — API calls for calendar event management.
 */

import api from "./api";

export const calendarService = {
  /**
   * Add a calendar event.
   * @param {Object} data - { event_title, event_date, event_description }
   * @returns {Promise} Created event details
   */
  async addEvent(data) {
    const response = await api.post("/calendar/add-event", data);
    return response.data;
  },

  /**
   * Get all calendar events for the current user.
   * @returns {Promise} Array of calendar events
   */
  async getEvents() {
    const response = await api.get("/calendar/events");
    return response.data;
  },
};

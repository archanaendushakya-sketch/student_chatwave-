/**
 * Chat service — API calls for chat history retrieval.
 * WebSocket connection is handled by the useWebSocket hook.
 */

import api from "./api";

export const chatService = {
  /**
   * Get chat history for the current user.
   * @returns {Promise} Array of chat Q&A pairs
   */
  async getHistory() {
    const response = await api.get("/chat/history");
    return response.data;
  },
};

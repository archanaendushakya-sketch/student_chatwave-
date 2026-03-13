/**
 * Upload service — API calls for document upload and announcement posting.
 */

import api from "./api";

export const uploadService = {
  /**
   * Upload a document file.
   * @param {File} file - The file to upload
   * @param {string} scope - 'college_wide' or 'department'
   * @param {string|null} department - Target department
   * @returns {Promise} Upload response with document_id and status
   */
  async uploadDocument(file, scope, department) {
    const formData = new FormData();
    formData.append("file", file);
    formData.append("scope", scope);
    if (department) formData.append("department", department);

    const response = await api.post("/upload/document", formData, {
      headers: { "Content-Type": "multipart/form-data" },
    });
    return response.data;
  },

  /**
   * Post a text announcement.
   * @param {string} content - Announcement text
   * @param {string} scope - 'college_wide' or 'department'
   * @param {string|null} department - Target department
   * @returns {Promise} Post response with announcement_id
   */
  async postAnnouncement(content, scope, department) {
    const formData = new FormData();
    formData.append("content", content);
    formData.append("scope", scope);
    if (department) formData.append("department", department);

    const response = await api.post("/upload/announcement", formData, {
      headers: { "Content-Type": "multipart/form-data" },
    });
    return response.data;
  },

  /**
   * Get announcements for the current user.
   * @param {number} limit - Maximum number to return
   * @param {number} offset - Pagination offset
   * @returns {Promise} Array of announcements
   */
  async getAnnouncements(limit = 50, offset = 0) {
    const response = await api.get(`/announcements/?limit=${limit}&offset=${offset}`);
    return response.data;
  },

  /**
   * Get announcements posted by the current user.
   * @returns {Promise} Array of user's announcements
   */
  async getMyAnnouncements() {
    const response = await api.get("/announcements/my-posts");
    return response.data;
  },
};

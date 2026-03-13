/**
 * Authentication service — API calls for login and registration.
 */

import api from "./api";

export const authService = {
  /**
   * Register a new user.
   * @param {Object} data - { name, college_id, password, role, department, college_name }
   * @returns {Promise} Registration response
   */
  async register(data) {
    const response = await api.post("/auth/register", data);
    return response.data;
  },

  /**
   * Login with college ID and password.
   * @param {Object} data - { college_id, password }
   * @returns {Promise} Token response with user info
   */
  async login(data) {
    const response = await api.post("/auth/login", data);
    return response.data;
  },
};

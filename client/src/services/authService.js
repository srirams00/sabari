import { apiRequest, setCsrfToken } from './apiClient';

export const authService = {
  async getMe() {
    const data = await apiRequest('/auth/me', { skipAuthInvalidEvent: true });
    if (data?.csrfToken) setCsrfToken(data.csrfToken);
    return data?.user || null;
  },

  async logout() {
    try {
      await apiRequest('/auth/logout', {
        method: 'POST',
        skipAuthInvalidEvent: true,
      });
    } catch {
      // Ignore logout network errors on client clear
    }
  },

  async loginFreelancer({ email, password, remember = true }) {
    const data = await apiRequest('/auth/login', {
      method: 'POST',
      body: { email, password, role: 'freelancer', remember },
      skipAuthInvalidEvent: true,
    });
    return data.user;
  },

  async registerFreelancer(payload) {
    const data = await apiRequest('/auth/register/freelancer', {
      method: 'POST',
      body: payload,
      skipAuthInvalidEvent: true,
    });
    return data.user;
  },

  async loginClient({ email, password, remember = true }) {
    const data = await apiRequest('/auth/login', {
      method: 'POST',
      body: { email, password, role: 'client', remember },
      skipAuthInvalidEvent: true,
    });
    return data.user;
  },

  async registerClient(payload) {
    const data = await apiRequest('/auth/register/client', {
      method: 'POST',
      body: payload,
      skipAuthInvalidEvent: true,
    });
    return data.user;
  },

  async loginAdmin({ email, password }) {
    const data = await apiRequest('/auth/admin/login', {
      method: 'POST',
      body: { email, password },
      skipAuthInvalidEvent: true,
    });
    return data.user;
  },

  async changePassword({ currentPassword, newPassword, confirmPassword }) {
    return apiRequest('/auth/change-password', {
      method: 'PUT',
      body: { currentPassword, newPassword, confirmPassword },
    });
  },
};

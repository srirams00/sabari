import { apiRequest } from './apiClient';

export const contactService = {
  async submitMessage(payload) {
    const data = await apiRequest('/contact', {
      method: 'POST',
      body: payload,
      skipAuthInvalidEvent: true,
    });
    return data.contactMessage;
  },

  async getAdminMessages(status = '') {
    const qs = status ? `?status=${encodeURIComponent(status)}` : '';
    return apiRequest(`/admin/contact-messages${qs}`);
  },

  async updateMessageStatus(id, status) {
    const data = await apiRequest(`/admin/contact-messages/${encodeURIComponent(id)}/status`, {
      method: 'PATCH',
      body: status ? { status } : {},
    });
    return data.contactMessage;
  },

  async deleteMessage(id) {
    return apiRequest(`/admin/contact-messages/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
  },
};

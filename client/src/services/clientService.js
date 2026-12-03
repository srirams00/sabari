import { apiRequest } from './apiClient';

export const clientService = {
  async getMyProfile() {
    const data = await apiRequest('/clients/me');
    return data.profile;
  },

  async updateMyProfile(updates) {
    const data = await apiRequest('/clients/me', {
      method: 'PUT',
      body: updates,
    });
    return data.profile;
  },

  async uploadProfileImage(file) {
    const formData = new FormData();
    formData.append('image', file);
    const data = await apiRequest('/clients/me/profile-image', {
      method: 'POST',
      body: formData,
    });
    return data.imageUrl;
  },

  async getMyDashboard() {
    return apiRequest('/clients/me/dashboard');
  },
};

import { apiRequest } from './apiClient';

function buildQuery(params = {}) {
  const sp = new URLSearchParams();
  Object.entries(params).forEach(([key, val]) => {
    if (val !== undefined && val !== null && String(val).trim() !== '') {
      sp.set(key, String(val).trim());
    }
  });
  const qs = sp.toString();
  return qs ? `?${qs}` : '';
}

export const freelancerService = {
  async getPublicList(params = {}) {
    return apiRequest(`/freelancers${buildQuery(params)}`);
  },

  async getFeatured(limit = 6) {
    const data = await apiRequest(`/freelancers/featured?limit=${limit}`);
    return data.items || [];
  },

  async getPublicById(id) {
    const data = await apiRequest(`/freelancers/${encodeURIComponent(id)}`);
    return data.freelancer;
  },

  async getPublicPortfolios(id) {
    const data = await apiRequest(`/freelancers/${encodeURIComponent(id)}/portfolios`);
    return data.projects || [];
  },

  async getContactDetails(id) {
    return apiRequest(`/freelancers/${encodeURIComponent(id)}/contact`);
  },

  async getMyProfile() {
    return apiRequest('/freelancers/me');
  },

  async updateMyProfile(updates) {
    return apiRequest('/freelancers/me', {
      method: 'PUT',
      body: updates,
    });
  },

  async uploadProfileImage(file) {
    const formData = new FormData();
    formData.append('image', file);
    const data = await apiRequest('/freelancers/me/profile-image', {
      method: 'POST',
      body: formData,
    });
    return data.imageUrl;
  },

  async uploadCoverImage(file) {
    const formData = new FormData();
    formData.append('image', file);
    const data = await apiRequest('/freelancers/me/cover-image', {
      method: 'POST',
      body: formData,
    });
    return data.imageUrl;
  },

  async getMyDashboard() {
    return apiRequest('/freelancers/me/dashboard');
  },
};

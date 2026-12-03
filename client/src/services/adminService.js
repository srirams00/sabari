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

export const adminService = {
  async getDashboardStats() {
    return apiRequest('/admin/dashboard');
  },

  async updateAdminAccount(updates) {
    const data = await apiRequest('/admin/profile', {
      method: 'PUT',
      body: updates,
    });
    return data.user;
  },

  async getAllFreelancers(params = {}) {
    const data = await apiRequest(`/admin/freelancers${buildQuery(params)}`);
    return data.freelancers || [];
  },

  async getFreelancerById(id) {
    const data = await apiRequest(`/admin/freelancers/${encodeURIComponent(id)}`);
    return data.freelancer;
  },

  async toggleFreelancerStatus(id, status) {
    const data = await apiRequest(`/admin/freelancers/${encodeURIComponent(id)}/status`, {
      method: 'PATCH',
      body: status ? { status } : {},
    });
    return data.freelancer;
  },

  async deleteFreelancer(id) {
    return apiRequest(`/admin/freelancers/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
  },

  async getAllClients(params = {}) {
    const data = await apiRequest(`/admin/clients${buildQuery(params)}`);
    return data.clients || [];
  },

  async getClientById(id) {
    const data = await apiRequest(`/admin/clients/${encodeURIComponent(id)}`);
    return data.client;
  },

  async toggleClientStatus(id, status) {
    const data = await apiRequest(`/admin/clients/${encodeURIComponent(id)}/status`, {
      method: 'PATCH',
      body: status ? { status } : {},
    });
    return data.client;
  },

  async deleteClient(id) {
    return apiRequest(`/admin/clients/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
  },

  async getAllPortfolios(params = {}) {
    const data = await apiRequest(`/admin/portfolios${buildQuery(params)}`);
    return data.projects || [];
  },

  async deletePortfolio(id) {
    return apiRequest(`/admin/portfolios/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
  },
};

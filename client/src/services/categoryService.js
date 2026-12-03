import { apiRequest } from './apiClient';

export const categoryService = {
  async getAllWithCounts() {
    const data = await apiRequest('/categories');
    return data.categories || [];
  },

  async addCategory({ name, description }) {
    const data = await apiRequest('/admin/categories', {
      method: 'POST',
      body: { name, description },
    });
    return data.category;
  },

  async updateCategory(id, { name, description }) {
    const data = await apiRequest(`/admin/categories/${encodeURIComponent(id)}`, {
      method: 'PUT',
      body: { name, description },
    });
    return data.category;
  },

  async deleteCategory(id, reassignToCategoryId = null) {
    return apiRequest(`/admin/categories/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      body: reassignToCategoryId ? { reassignToCategoryId } : undefined,
    });
  },
};

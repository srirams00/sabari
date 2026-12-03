import { apiRequest } from './apiClient';

function buildPortfolioBody(projectData, imageFile) {
  if (!imageFile) {
    return projectData;
  }
  const formData = new FormData();
  formData.append('title', projectData.title || '');
  formData.append('category', projectData.category || '');
  formData.append('description', projectData.description || '');
  formData.append('projectUrl', projectData.projectUrl || '');
  formData.append('completionDate', projectData.completionDate || '');
  formData.append('skills', JSON.stringify(projectData.skills || []));
  formData.append('image', imageFile);
  return formData;
}

export const portfolioService = {
  async getMyProjects() {
    const data = await apiRequest('/portfolios/me');
    return data.projects || [];
  },

  async getProjectById(id) {
    const data = await apiRequest(`/portfolios/${encodeURIComponent(id)}`);
    return data.project;
  },

  async addProject(projectData, imageFile = null) {
    const body = buildPortfolioBody(projectData, imageFile);
    const data = await apiRequest('/portfolios', {
      method: 'POST',
      body,
    });
    return data.project;
  },

  async updateProject(projectId, projectData, imageFile = null) {
    const body = buildPortfolioBody(projectData, imageFile);
    const data = await apiRequest(`/portfolios/${encodeURIComponent(projectId)}`, {
      method: 'PUT',
      body,
    });
    return data.project;
  },

  async deleteProject(projectId) {
    return apiRequest(`/portfolios/${encodeURIComponent(projectId)}`, {
      method: 'DELETE',
    });
  },
};

import { apiRequest } from './apiClient';

export const skillService = {
  async getAllSkills() {
    const data = await apiRequest('/skills');
    return data.skills || [];
  },

  async getMySkills() {
    const data = await apiRequest('/freelancers/me/skills');
    return data.skills || [];
  },

  async addSkill({ name, level }) {
    const data = await apiRequest('/freelancers/me/skills', {
      method: 'POST',
      body: { name, level },
    });
    return data.skills || [];
  },

  async updateSkill(skillId, { name, level }) {
    const data = await apiRequest(`/freelancers/me/skills/${encodeURIComponent(skillId)}`, {
      method: 'PUT',
      body: { name, level },
    });
    return data.skills || [];
  },

  async deleteSkill(skillId) {
    const data = await apiRequest(`/freelancers/me/skills/${encodeURIComponent(skillId)}`, {
      method: 'DELETE',
    });
    return data.skills || [];
  },
};

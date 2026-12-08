import api from './api';

export const adminService = {
  async getStats() {
    const { data } = await api.get('/admin/stats');
    return data;
  },

  async getQuestions(params = {}) {
    const { data } = await api.get('/admin/questions', { params });
    return data;
  },

  async getQuestionById(id) {
    const { data } = await api.get(`/admin/questions/${id}`);
    return data;
  },

  async createQuestion(payload) {
    const { data } = await api.post('/admin/questions', payload);
    return data;
  },

  async updateQuestion(id, payload) {
    const { data } = await api.put(`/admin/questions/${id}`, payload);
    return data;
  },

  async deleteQuestion(id) {
    const { data } = await api.delete(`/admin/questions/${id}`);
    return data;
  },
};

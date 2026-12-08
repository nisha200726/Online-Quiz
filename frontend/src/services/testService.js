import api from './api';

export const testService = {
  async getDashboard() {
    const { data } = await api.get('/tests/dashboard');
    return data;
  },

  async startTest() {
    const { data } = await api.post('/tests/start');
    return data;
  },

  async getActiveAttempt() {
    const { data } = await api.get('/tests/active');
    return data;
  },

  async getAttemptQuestions(attemptId) {
    const { data } = await api.get(`/tests/${attemptId}/questions`);
    return data;
  },

  async saveAnswer(attemptId, questionId, selectedOption) {
    const { data } = await api.put(`/tests/${attemptId}/answer`, {
      questionId,
      selectedOption,
    });
    return data;
  },

  async submitTest(attemptId) {
    const { data } = await api.post(`/tests/${attemptId}/submit`);
    return data;
  },

  async autoSubmitTest(attemptId) {
    const { data } = await api.post(`/tests/${attemptId}/auto-submit`);
    return data;
  },

  async getTestResult(attemptId) {
    const { data } = await api.get(`/tests/${attemptId}/result`);
    return data;
  },

  async getTestHistory() {
    const { data } = await api.get('/tests/history');
    return data;
  },
};

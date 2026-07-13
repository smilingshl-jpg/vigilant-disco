import api from './api';

export const performanceService = {
  getStats: () =>
    api.get('/performance').then((r) => r.data),

  getConcepts: () =>
    api.get('/performance/concepts').then((r) => r.data),

  updateAttempt: (question_id, score, time_taken) =>
    api.post('/performance/update', { question_id, score, time_taken }).then((r) => r.data),

  getHistory: (limit = 20) =>
    api.get(`/performance/history?limit=${limit}`).then((r) => r.data),

  getHeatmap: () =>
    api.get('/performance/heatmap').then((r) => r.data),

  getLearningPath: () =>
    api.get('/performance/learning-path').then((r) => r.data),
};

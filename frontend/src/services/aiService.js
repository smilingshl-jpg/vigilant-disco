import api from './api';

export const aiService = {
  explain: (concept, context = '') =>
    api.post('/ai/explain', { concept, context }).then((r) => r.data),

  explainStructured: (concept, context = '') =>
    api.post('/ai/explain-structured', { concept, context }).then((r) => r.data),

  workedExample: (concept, difficulty = 2, tacType = 'K') =>
    api.post('/ai/worked-example', { concept, difficulty, tacType }).then((r) => r.data),

  getLessons: () =>
    api.get('/ai/lessons').then((r) => r.data),

  chat: (messages) =>
    api.post('/ai/chat', { messages }).then((r) => r.data),

  studyPlan: (concepts) =>
    api.post('/ai/study-plan', { concepts }).then((r) => r.data),

  getModels: () =>
    api.get('/ai/models').then((r) => r.data),

  setModel: (model) =>
    api.post('/ai/set-model', { model }).then((r) => r.data),

  setRoleModel: (role, model) =>
    api.post('/ai/set-role-model', { role, model }).then((r) => r.data),

  getChatHistory: () =>
    api.get('/ai/chat/history').then((r) => r.data),

  clearChatHistory: () =>
    api.delete('/ai/chat/history').then((r) => r.data),
};

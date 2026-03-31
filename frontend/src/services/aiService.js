import api from './api';

export const aiService = {
  explain: (concept, context = '') =>
    api.post('/ai/explain', { concept, context }).then((r) => r.data),

  chat: (messages) =>
    api.post('/ai/chat', { messages }).then((r) => r.data),
};

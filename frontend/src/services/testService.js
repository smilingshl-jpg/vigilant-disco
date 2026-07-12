import api from './api';

export const testService = {
  generate: (config) =>
    api.post('/tests/generate', config).then((r) => r.data),

  saveResult: (result) =>
    api.post('/tests', result).then((r) => r.data),

  list: () =>
    api.get('/tests').then((r) => r.data),
};

import api from './api';

export const questionService = {
  generate: (concept, difficulty, tac_type, question_type) =>
    api.post('/questions/generate', { concept, difficulty, tac_type, question_type }).then((r) => r.data),

  submit: (question_id, answer, time_taken, concept, confidence, hints_used) =>
    api.post('/questions/submit', { question_id, answer, time_taken, concept, confidence, hints_used }).then((r) => r.data),

  diagnostic: (concepts) =>
    api.post('/questions/diagnostic', { concepts }).then((r) => r.data),

  bookmark: (id, on) =>
    (on ? api.post(`/questions/${id}/bookmark`) : api.delete(`/questions/${id}/bookmark`)).then((r) => r.data),

  getBookmarked: () =>
    api.get('/questions/bookmarked').then((r) => r.data),

  skip: (id) =>
    api.post(`/questions/${id}/skip`).then((r) => r.data),

  getExtracted: () =>
    api.get('/questions/extracted').then((r) => r.data),

  discardExtracted: (id) =>
    api.delete(`/questions/extracted/${id}`).then((r) => r.data),
};

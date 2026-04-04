import api from './api';

export const ticketService = {
  submit: (data) => api.post('/tickets', data).then((r) => r.data),
  list:   ()     => api.get('/tickets').then((r) => r.data),
};

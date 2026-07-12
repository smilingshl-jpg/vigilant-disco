import api from './api';

export const authService = {
  login: (email, password) =>
    api.post('/auth/login', { email, password }).then((r) => r.data),

  register: (name, email, password) =>
    api.post('/auth/register', { name, email, password }).then((r) => r.data),

  getProfile: () =>
    api.get('/auth/profile').then((r) => r.data),

  updateProfile: (patch) =>
    api.patch('/auth/profile', patch).then((r) => r.data),

  forgotPassword: (email) =>
    api.post('/auth/forgot-password', { email }).then((r) => r.data),

  resetPassword: (token, password) =>
    api.post('/auth/reset-password', { token, password }).then((r) => r.data),
};

import api from './api';

export const uploadService = {
  upload: (file, onProgress) => {
    const form = new FormData();
    form.append('file', file);
    return api.post('/documents/upload', form, {
      headers: { 'Content-Type': 'multipart/form-data' },
      onUploadProgress: (e) => onProgress && onProgress(Math.round((e.loaded * 100) / e.total)),
    }).then((r) => r.data);
  },

  list: () =>
    api.get('/documents/list').then((r) => r.data),

  status: (id) =>
    api.get(`/documents/${id}/status`).then((r) => r.data),

  remove: (id) =>
    api.delete(`/documents/${id}`).then((r) => r.data),

  setSubject: (id, subject) =>
    api.patch(`/documents/${id}/subject`, { subject }).then((r) => r.data),

  getContent: (id) =>
    api.get(`/documents/${id}/content`).then((r) => r.data.document),

  getSignedUrl: (id) =>
    api.get(`/documents/${id}/signed-url`).then((r) => r.data.url),
};

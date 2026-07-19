import api from './axiosClient';

export const resumeApi = {
  upload: (file) => {
    const form = new FormData();
    form.append('resume', file);
    return api.post('/api/resume/upload', form, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }).then((r) => r.data);
  },
  list: () => api.get('/api/resume').then((r) => r.data.resumes),
  get: (id) => api.get(`/api/resume/${id}`).then((r) => r.data.resume),
};

export const questionsApi = {
  generate: (resumeId, targetRole, count) =>
    api.post('/api/questions/generate', { resumeId, targetRole, count }).then((r) => r.data.questions),
  list: (resumeId, filters = {}) =>
    api.get(`/api/questions/${resumeId}`, { params: filters }).then((r) => r.data.questions),
};

export const interviewApi = {
  start: (payload) => api.post('/api/interview/start', payload).then((r) => r.data.session),
  submitAnswer: (sessionId, payload) =>
    api.post(`/api/interview/${sessionId}/answer`, payload).then((r) => r.data),
  end: (sessionId) => api.post(`/api/interview/${sessionId}/end`).then((r) => r.data.report),
  get: (sessionId) => api.get(`/api/interview/${sessionId}`).then((r) => r.data.session),
};

export const reportsApi = {
  list: () => api.get('/api/reports').then((r) => r.data.reports),
  get: (sessionId) => api.get(`/api/reports/${sessionId}`).then((r) => r.data.report),
};

export const dashboardApi = {
  get: () => api.get('/api/dashboard').then((r) => r.data),
};

export const progressApi = {
  get: () => api.get('/api/progress').then((r) => r.data),
};

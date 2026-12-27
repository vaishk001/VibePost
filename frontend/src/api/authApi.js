import { apiClient } from './client';

export const authApi = {
  async signup(payload) {
    const res = await apiClient.post('/auth/signup', payload);
    return res.data.data;
  },

  async login(payload) {
    const res = await apiClient.post('/auth/login', payload);
    return res.data.data;
  },

  async me() {
    const res = await apiClient.get('/auth/me');
    return res.data.data;
  },

  async logout() {
    const res = await apiClient.post('/auth/logout');
    return res.data.data;
  },

  async logoutAll() {
    const res = await apiClient.post('/auth/logout-all');
    return res.data.data;
  },
};


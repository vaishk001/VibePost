import { apiClient } from './client';

export const userApi = {
  async searchUsers({ q, cursor, limit = 15 } = {}) {
    const params = { limit };
    if (q?.trim()) params.q = q.trim();
    if (cursor) params.cursor = cursor;
    const res = await apiClient.get('/users', { params });
    return res.data.data;
  },

  async getPublicProfile(username) {
    const res = await apiClient.get(`/users/${encodeURIComponent(username)}`);
    return res.data.data;
  },

  async getUserPosts({ username, sort = 'newest', cursor, limit = 10 }) {
    const params = { sort, limit };
    if (cursor) params.cursor = cursor;
    const res = await apiClient.get(`/users/${encodeURIComponent(username)}/posts`, {
      params,
    });
    return res.data.data;
  },

  async updateProfile(payload) {
    const res = await apiClient.patch('/users/me', payload);
    return res.data.data;
  },

  async uploadAvatar(file, onUploadProgress) {
    const formData = new FormData();
    formData.append('avatar', file);
    const res = await apiClient.patch('/users/me/avatar', formData, {
      onUploadProgress: onUploadProgress
        ? (event) => {
          if (event.total) {
            onUploadProgress(Math.min(100, Math.round((event.loaded * 100) / event.total)));
          }
        }
        : undefined,
    });
    return res.data.data;
  },

  async deleteAvatar() {
    const res = await apiClient.delete('/users/me/avatar');
    return res.data.data;
  },

  async changePassword(payload) {
    const res = await apiClient.patch('/users/me/password', payload);
    return res.data.data;
  },

  async deleteAccount(password) {
    const res = await apiClient.delete('/users/me', {
      data: { password },
    });
    return res.data.data;
  },
};

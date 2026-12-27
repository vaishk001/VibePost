import { apiClient } from './client';

export const postApi = {
  async listPosts({ q, author, sort, cursor, limit = 10 } = {}) {
    const params = { limit };
    if (q?.trim()) params.q = q.trim();
    if (author?.trim()) params.author = author.trim();
    if (sort) params.sort = sort;
    if (cursor) params.cursor = cursor;

    const res = await apiClient.get('/posts', { params });
    return res.data.data;
  },

  async getPost(postId) {
    const res = await apiClient.get(`/posts/${postId}`);
    return res.data.data;
  },

  async createPost({ text = '', files = [], onUploadProgress }) {
    const trimmed = text.trim();
    if (files.length > 0) {
      const formData = new FormData();
      if (trimmed) formData.append('text', trimmed);
      for (const file of files) {
        formData.append('images', file);
      }
      const res = await apiClient.post('/posts', formData, {
        onUploadProgress: onUploadProgress
          ? (event) => {
            if (event.total) {
              onUploadProgress(Math.min(100, Math.round((event.loaded * 100) / event.total)));
            }
          }
          : undefined,
      });
      return res.data.data;
    }

    const res = await apiClient.post('/posts', { text: trimmed });
    return res.data.data;
  },

  async updatePost({
    postId,
    text,
    files = [],
    removeImagePublicIds = [],
    clearImages = false,
    onUploadProgress,
  }) {
    if (files.length > 0) {
      const formData = new FormData();
      if (text !== undefined) formData.append('text', text.trim());
      if (clearImages) formData.append('clearImages', 'true');
      if (removeImagePublicIds.length > 0) {
        formData.append('removeImagePublicIds', JSON.stringify(removeImagePublicIds));
      }
      for (const file of files) {
        formData.append('images', file);
      }
      const res = await apiClient.patch(`/posts/${postId}`, formData, {
        onUploadProgress: onUploadProgress
          ? (event) => {
            if (event.total) {
              onUploadProgress(Math.min(100, Math.round((event.loaded * 100) / event.total)));
            }
          }
          : undefined,
      });
      return res.data.data;
    }

    const body = {};
    if (text !== undefined) body.text = text.trim();
    if (clearImages) body.clearImages = true;
    if (removeImagePublicIds.length > 0) body.removeImagePublicIds = removeImagePublicIds;

    const res = await apiClient.patch(`/posts/${postId}`, body);
    return res.data.data;
  },

  async deletePost(postId) {
    const res = await apiClient.delete(`/posts/${postId}`);
    return res.data.data;
  },

  async likePost(postId) {
    const res = await apiClient.post(`/posts/${postId}/like`);
    return res.data.data;
  },

  async unlikePost(postId) {
    const res = await apiClient.delete(`/posts/${postId}/like`);
    return res.data.data;
  },

  async getPostLikes({ postId, offset = 0, limit = 30 }) {
    const res = await apiClient.get(`/posts/${postId}/likes`, {
      params: { offset, limit },
    });
    return res.data.data;
  },

  async getPostComments({ postId, sort = 'oldest', cursor, limit = 20 }) {
    const params = { sort, limit };
    if (cursor) params.cursor = cursor;
    const res = await apiClient.get(`/posts/${postId}/comments`, { params });
    return res.data.data;
  },

  async addComment({ postId, text }) {
    const res = await apiClient.post(`/posts/${postId}/comments`, { text: text.trim() });
    return res.data.data;
  },

  async updateComment({ postId, commentId, text }) {
    const res = await apiClient.patch(`/posts/${postId}/comments/${commentId}`, {
      text: text.trim(),
    });
    return res.data.data;
  },

  async deleteComment({ postId, commentId }) {
    const res = await apiClient.delete(`/posts/${postId}/comments/${commentId}`);
    return res.data.data;
  },

  async health() {
    const res = await apiClient.get('/health', { _skipAuthRefresh: true });
    return res.data.data;
  },
};

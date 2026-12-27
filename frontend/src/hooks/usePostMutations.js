import { useMutation, useQueryClient } from '@tanstack/react-query';
import { postApi } from '../api/postApi';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { getErrorMessage } from '../utils/errorUtils';
import {
  prependPostToNewestFeeds,
  removePostAcrossCaches,
  restorePostCaches,
  snapshotPostCaches,
  updateCommentsListCaches,
  updatePostAcrossCaches,
} from '../utils/queryCacheHelpers';

export function useToggleLike() {
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const toast = useToast();

  return useMutation({
    mutationFn: async ({ postId, nextLiked }) => {
      if (nextLiked) {
        return postApi.likePost(postId);
      }
      return postApi.unlikePost(postId);
    },
    onMutate: async ({ postId, nextLiked }) => {
      await Promise.all([
        queryClient.cancelQueries({ queryKey: ['posts'] }),
        queryClient.cancelQueries({ queryKey: ['post', postId] }),
        queryClient.cancelQueries({ queryKey: ['post', postId, 'likes'] }),
      ]);

      const snapshots = snapshotPostCaches(queryClient, postId);

      updatePostAcrossCaches(queryClient, postId, (post) => {
        const wasLiked = Boolean(post.isLikedByMe);
        if (wasLiked === nextLiked) return post;

        const nextCount = Math.max(0, (post.likeCount ?? 0) + (nextLiked ? 1 : -1));
        let nextLikes = Array.isArray(post.likes) ? [...post.likes] : [];

        if (user) {
          if (nextLiked) {
            if (!nextLikes.some((l) => l.userId === user.id)) {
              nextLikes.push({
                userId: user.id,
                username: user.username,
                createdAt: new Date().toISOString(),
              });
            }
          } else {
            nextLikes = nextLikes.filter((l) => l.userId !== user.id);
          }
        }

        return {
          ...post,
          isLikedByMe: nextLiked,
          likeCount: nextCount,
          likes: nextLikes,
        };
      });

      return { snapshots, postId };
    },
    onError: (error, _variables, context) => {
      if (context?.snapshots) {
        restorePostCaches(queryClient, context.postId, context.snapshots);
      }
      toast.error(getErrorMessage(error, 'Could not update like. Reverted.'));
    },
    onSuccess: (data, { postId }) => {
      updatePostAcrossCaches(queryClient, postId, (post) => ({
        ...post,
        isLikedByMe: data.liked,
        likeCount: data.likeCount,
      }));
      queryClient.invalidateQueries({ queryKey: ['post', postId, 'likes'] });
    },
  });
}

export function useAddComment() {
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const toast = useToast();

  return useMutation({
    mutationFn: ({ postId, text }) => postApi.addComment({ postId, text }),
    onMutate: async ({ postId, text }) => {
      await Promise.all([
        queryClient.cancelQueries({ queryKey: ['posts'] }),
        queryClient.cancelQueries({ queryKey: ['post', postId] }),
        queryClient.cancelQueries({ queryKey: ['post', postId, 'comments'] }),
      ]);

      const snapshots = snapshotPostCaches(queryClient, postId);
      const nowIso = new Date().toISOString();
      const tempId = `temp-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

      const optimisticComment = {
        id: tempId,
        userId: user?.id || 'me',
        username: user?.username || 'you',
        text: text.trim(),
        createdAt: nowIso,
        updatedAt: nowIso,
        _optimistic: true,
      };

      updatePostAcrossCaches(queryClient, postId, (post) => ({
        ...post,
        commentCount: (post.commentCount ?? 0) + 1,
        comments: [...(Array.isArray(post.comments) ? post.comments : []), optimisticComment],
      }));

      updateCommentsListCaches(queryClient, postId, (data, sortMode) => {
        if (!data.pages?.length) return data;
        if (sortMode === 'newest') {
          const [first, ...rest] = data.pages;
          return {
            ...data,
            pages: [
              {
                ...first,
                commentCount: (first.commentCount ?? 0) + 1,
                comments: [optimisticComment, ...(first.comments || [])],
              },
              ...rest,
            ],
          };
        }
        const lastIdx = data.pages.length - 1;
        const pages = data.pages.map((page, idx) =>
          idx === lastIdx
            ? {
                ...page,
                commentCount: (page.commentCount ?? 0) + 1,
                comments: [...(page.comments || []), optimisticComment],
              }
            : { ...page, commentCount: (page.commentCount ?? 0) + 1 }
        );
        return { ...data, pages };
      });

      return { snapshots, tempId, postId };
    },
    onError: (error, _variables, context) => {
      if (context?.snapshots) {
        restorePostCaches(queryClient, context.postId, context.snapshots);
      }
      toast.error(getErrorMessage(error, 'Failed to post comment. Restored draft.'));
    },
    onSuccess: (data, { postId }, context) => {
      const serverComment = data.comment;
      updatePostAcrossCaches(queryClient, postId, (post) => ({
        ...post,
        commentCount: data.commentCount,
        comments: (post.comments || []).map((c) =>
          c.id === context?.tempId ? serverComment : c
        ),
      }));

      updateCommentsListCaches(queryClient, postId, (cacheData) => ({
        ...cacheData,
        pages: cacheData.pages.map((page) => ({
          ...page,
          commentCount: data.commentCount,
          comments: (page.comments || []).map((c) =>
            c.id === context?.tempId ? serverComment : c
          ),
        })),
      }));
    },
  });
}

export function useUpdateComment() {
  const queryClient = useQueryClient();
  const toast = useToast();

  return useMutation({
    mutationFn: ({ postId, commentId, text }) =>
      postApi.updateComment({ postId, commentId, text }),
    onMutate: async ({ postId, commentId, text }) => {
      await Promise.all([
        queryClient.cancelQueries({ queryKey: ['posts'] }),
        queryClient.cancelQueries({ queryKey: ['post', postId] }),
        queryClient.cancelQueries({ queryKey: ['post', postId, 'comments'] }),
      ]);

      const snapshots = snapshotPostCaches(queryClient, postId);
      const updatedAt = new Date().toISOString();

      updatePostAcrossCaches(queryClient, postId, (post) => ({
        ...post,
        comments: (post.comments || []).map((c) =>
          c.id === commentId ? { ...c, text: text.trim(), updatedAt, _optimistic: true } : c
        ),
      }));

      updateCommentsListCaches(queryClient, postId, (cacheData) => ({
        ...cacheData,
        pages: cacheData.pages.map((page) => ({
          ...page,
          comments: (page.comments || []).map((c) =>
            c.id === commentId ? { ...c, text: text.trim(), updatedAt, _optimistic: true } : c
          ),
        })),
      }));

      return { snapshots, postId };
    },
    onError: (error, _variables, context) => {
      if (context?.snapshots) {
        restorePostCaches(queryClient, context.postId, context.snapshots);
      }
      toast.error(getErrorMessage(error, 'Failed to edit comment. Changes reverted.'));
    },
    onSuccess: (data, { postId, commentId }) => {
      updatePostAcrossCaches(queryClient, postId, (post) => ({
        ...post,
        comments: (post.comments || []).map((c) => (c.id === commentId ? data.comment : c)),
      }));
      updateCommentsListCaches(queryClient, postId, (cacheData) => ({
        ...cacheData,
        pages: cacheData.pages.map((page) => ({
          ...page,
          comments: (page.comments || []).map((c) => (c.id === commentId ? data.comment : c)),
        })),
      }));
      toast.success('Comment updated');
    },
  });
}

export function useDeleteComment() {
  const queryClient = useQueryClient();
  const toast = useToast();

  return useMutation({
    mutationFn: ({ postId, commentId }) => postApi.deleteComment({ postId, commentId }),
    onMutate: async ({ postId, commentId }) => {
      await Promise.all([
        queryClient.cancelQueries({ queryKey: ['posts'] }),
        queryClient.cancelQueries({ queryKey: ['post', postId] }),
        queryClient.cancelQueries({ queryKey: ['post', postId, 'comments'] }),
      ]);

      const snapshots = snapshotPostCaches(queryClient, postId);

      updatePostAcrossCaches(queryClient, postId, (post) => ({
        ...post,
        commentCount: Math.max(0, (post.commentCount ?? 0) - 1),
        comments: (post.comments || []).filter((c) => c.id !== commentId),
      }));

      updateCommentsListCaches(queryClient, postId, (cacheData) => ({
        ...cacheData,
        pages: cacheData.pages.map((page) => ({
          ...page,
          commentCount: Math.max(0, (page.commentCount ?? 0) - 1),
          comments: (page.comments || []).filter((c) => c.id !== commentId),
        })),
      }));

      return { snapshots, postId };
    },
    onError: (error, _variables, context) => {
      if (context?.snapshots) {
        restorePostCaches(queryClient, context.postId, context.snapshots);
      }
      toast.error(getErrorMessage(error, 'Failed to delete comment. Restored.'));
    },
    onSuccess: (data, { postId }) => {
      updatePostAcrossCaches(queryClient, postId, (post) => ({
        ...post,
        commentCount: data.commentCount,
      }));
      toast.success('Comment deleted');
    },
  });
}

export function useCreatePost() {
  const queryClient = useQueryClient();
  const toast = useToast();

  return useMutation({
    mutationFn: postApi.createPost,
    onSuccess: (data) => {
      if (data?.post) {
        prependPostToNewestFeeds(queryClient, data.post);
        queryClient.invalidateQueries({ queryKey: ['user', data.post.author.username] });
      }
      queryClient.invalidateQueries({ queryKey: ['posts', 'popular-widget'] });
      queryClient.invalidateQueries({ queryKey: ['posts', 'explore'] });
      toast.success('Your post is live!');
    },
    onError: (error) => {
      toast.error(getErrorMessage(error, 'Could not publish your post.'));
    },
  });
}

export function useUpdatePost() {
  const queryClient = useQueryClient();
  const toast = useToast();

  return useMutation({
    mutationFn: postApi.updatePost,
    onSuccess: (data) => {
      if (data?.post) {
        updatePostAcrossCaches(queryClient, data.post.id, () => data.post);
      }
      toast.success('Post updated');
    },
    onError: (error) => {
      toast.error(getErrorMessage(error, 'Could not update post.'));
    },
  });
}

export function useDeletePost() {
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const toast = useToast();

  return useMutation({
    mutationFn: (postId) => postApi.deletePost(postId),
    onMutate: async (postId) => {
      await queryClient.cancelQueries({ queryKey: ['posts'] });
      const snapshots = snapshotPostCaches(queryClient, postId);
      removePostAcrossCaches(queryClient, postId);
      return { snapshots, postId };
    },
    onError: (error, _postId, context) => {
      if (context?.snapshots) {
        restorePostCaches(queryClient, context.postId, context.snapshots);
      }
      toast.error(getErrorMessage(error, 'Failed to delete post. Restored.'));
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['posts', 'popular-widget'] });
      if (user?.username) {
        queryClient.invalidateQueries({ queryKey: ['user', user.username] });
      }
      toast.success('Post deleted');
    },
  });
}


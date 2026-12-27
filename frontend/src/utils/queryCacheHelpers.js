/**
 * Immutable TanStack Query cache helpers for updating a post or comment across
 * all active list queries, widgets, and single-post detail queries with exact
 * snapshot rollback support.
 */

function mapPostInQueryData(data, postId, updater) {
  if (!data) return data;

  // InfiniteQuery shape: { pages: [{ posts: [...] }], pageParams: [...] }
  if (Array.isArray(data.pages)) {
    let changed = false;
    const pages = data.pages.map((page) => {
      if (!page || !Array.isArray(page.posts)) return page;
      let pageChanged = false;
      const posts = page.posts.map((post) => {
        if (post.id !== postId) return post;
        pageChanged = true;
        changed = true;
        return updater(post);
      });
      return pageChanged ? { ...page, posts } : page;
    });
    return changed ? { ...data, pages } : data;
  }

  // Regular list query shape: { posts: [...] }
  if (Array.isArray(data.posts)) {
    let changed = false;
    const posts = data.posts.map((post) => {
      if (post.id !== postId) return post;
      changed = true;
      return updater(post);
    });
    return changed ? { ...data, posts } : data;
  }

  // Single post detail query shape: { post: {...} }
  if (data.post && data.post.id === postId) {
    return { ...data, post: updater(data.post) };
  }

  return data;
}

export function updatePostAcrossCaches(queryClient, postId, updater) {
  queryClient.setQueriesData({ queryKey: ['posts'] }, (old) =>
    mapPostInQueryData(old, postId, updater)
  );
  queryClient.setQueryData(['post', postId], (old) =>
    mapPostInQueryData(old, postId, updater)
  );
}

export function removePostAcrossCaches(queryClient, postId) {
  const filterData = (data) => {
    if (!data) return data;
    if (Array.isArray(data.pages)) {
      return {
        ...data,
        pages: data.pages.map((page) =>
          page && Array.isArray(page.posts)
            ? { ...page, posts: page.posts.filter((p) => p.id !== postId) }
            : page
        ),
      };
    }
    if (Array.isArray(data.posts)) {
      return { ...data, posts: data.posts.filter((p) => p.id !== postId) };
    }
    return data;
  };

  queryClient.setQueriesData({ queryKey: ['posts'] }, filterData);
  queryClient.removeQueries({ queryKey: ['post', postId] });
}

export function prependPostToNewestFeeds(queryClient, newPost) {
  queryClient.setQueriesData({ queryKey: ['posts', 'feed', 'newest'] }, (old) => {
    if (!old || !Array.isArray(old.pages) || old.pages.length === 0) return old;
    const exists = old.pages.some((p) => p.posts?.some((item) => item.id === newPost.id));
    if (exists) return old;
    const [firstPage, ...rest] = old.pages;
    return {
      ...old,
      pages: [{ ...firstPage, posts: [newPost, ...(firstPage.posts || [])] }, ...rest],
    };
  });

  queryClient.setQueriesData(
    { queryKey: ['posts', 'user', newPost.author.username, 'newest'] },
    (old) => {
      if (!old || !Array.isArray(old.pages) || old.pages.length === 0) return old;
      const exists = old.pages.some((p) => p.posts?.some((item) => item.id === newPost.id));
      if (exists) return old;
      const [firstPage, ...rest] = old.pages;
      return {
        ...old,
        pages: [{ ...firstPage, posts: [newPost, ...(firstPage.posts || [])] }, ...rest],
      };
    }
  );
}

export function updateCommentsListCaches(queryClient, postId, updater) {
  const entries = queryClient.getQueriesData({ queryKey: ['post', postId, 'comments'] });
  for (const [key, data] of entries) {
    if (!data || !Array.isArray(data.pages)) continue;
    const sortMode = key[3] || 'oldest';
    queryClient.setQueryData(key, updater(data, sortMode));
  }
}

export function snapshotPostCaches(queryClient, postId) {
  return {
    postsSnapshots: queryClient.getQueriesData({ queryKey: ['posts'] }),
    detailSnapshot: queryClient.getQueryData(['post', postId]),
    commentsSnapshots: queryClient.getQueriesData({ queryKey: ['post', postId, 'comments'] }),
    likesSnapshots: queryClient.getQueriesData({ queryKey: ['post', postId, 'likes'] }),
  };
}

export function restorePostCaches(queryClient, postId, snapshots) {
  if (!snapshots) return;
  for (const [key, data] of snapshots.postsSnapshots || []) {
    queryClient.setQueryData(key, data);
  }
  if (snapshots.detailSnapshot !== undefined) {
    queryClient.setQueryData(['post', postId], snapshots.detailSnapshot);
  }
  for (const [key, data] of snapshots.commentsSnapshots || []) {
    queryClient.setQueryData(key, data);
  }
  for (const [key, data] of snapshots.likesSnapshots || []) {
    queryClient.setQueryData(key, data);
  }
}


import { createContext, useCallback, useContext, useMemo, useState } from 'react';

const ComposerContext = createContext(null);

export function ComposerProvider({ children }) {
  const [isComposeOpen, setIsComposeOpen] = useState(false);
  const [editingPost, setEditingPost] = useState(null);

  const openCompose = useCallback(() => setIsComposeOpen(true), []);
  const closeCompose = useCallback(() => setIsComposeOpen(false), []);

  const openEditPost = useCallback((post) => setEditingPost(post), []);
  const closeEditPost = useCallback(() => setEditingPost(null), []);

  const value = useMemo(
    () => ({
      isComposeOpen,
      editingPost,
      openCompose,
      closeCompose,
      openEditPost,
      closeEditPost,
    }),
    [isComposeOpen, editingPost, openCompose, closeCompose, openEditPost, closeEditPost]
  );

  return <ComposerContext.Provider value={value}>{children}</ComposerContext.Provider>;
}

export function useComposer() {
  const ctx = useContext(ComposerContext);
  if (!ctx) throw new Error('useComposer must be used inside ComposerProvider');
  return ctx;
}


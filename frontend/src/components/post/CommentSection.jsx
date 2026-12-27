import { useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useInfiniteQuery } from '@tanstack/react-query';
import {
  Box,
  Button,
  CircularProgress,
  IconButton,
  Skeleton,
  ToggleButton,
  ToggleButtonGroup,
  Typography,
} from '@mui/material';
import SendRoundedIcon from '@mui/icons-material/SendRounded';
import SentimentSatisfiedAltRoundedIcon from '@mui/icons-material/SentimentSatisfiedAltRounded';
import { APP_CONFIG } from '../../config/env';
import { postApi } from '../../api/postApi';
import { useAuth } from '../../context/AuthContext';
import { useAddComment } from '../../hooks/usePostMutations';
import { UserAvatar } from '../common/UserAvatar';
import { EmojiPickerPopover } from '../common/EmojiPickerPopover';
import { CommentItem } from './CommentItem';

export function CommentSection({
  post,
  mode = 'inline', // 'inline' | 'full'
}) {
  const { user, isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const addComment = useAddComment();

  const [commentText, setCommentText] = useState('');
  const [sort, setSort] = useState('oldest');
  const [emojiAnchor, setEmojiAnchor] = useState(null);
  const inputRef = useRef(null);

  const isFull = mode === 'full';

  const commentsQuery = useInfiniteQuery({
    queryKey: ['post', post.id, 'comments', sort],
    initialPageParam: undefined,
    queryFn: ({ pageParam }) =>
      postApi.getPostComments({
        postId: post.id,
        sort,
        cursor: pageParam,
        limit: 20,
      }),
    getNextPageParam: (lastPage) =>
      lastPage?.pagination?.hasMore ? lastPage.pagination.nextCursor : undefined,
    enabled: isFull,
  });

  const displayedComments = isFull
    ? commentsQuery.data?.pages.flatMap((page) => page.comments || []) || []
    : post.comments || [];

  const handleEmojiSelect = (emoji) => {
    const el = inputRef.current;
    if (el && typeof el.selectionStart === 'number') {
      const start = el.selectionStart;
      const end = el.selectionEnd;
      setCommentText(commentText.slice(0, start) + emoji + commentText.slice(end));
      requestAnimationFrame(() => {
        el.focus();
        el.setSelectionRange(start + emoji.length, start + emoji.length);
      });
    } else {
      setCommentText((prev) => prev + emoji);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!isAuthenticated) {
      navigate('/login', { state: { from: location.pathname } });
      return;
    }
    const text = commentText.trim();
    if (!text) return;

    const draftBackup = text;
    setCommentText('');

    try {
      await addComment.mutateAsync({ postId: post.id, text });
    } catch {
      // Restore user's comment draft on rollback so nothing is lost
      setCommentText(draftBackup);
    }
  };

  return (
    <Box
      sx={{
        mt: isFull ? 0 : 1.5,
        pt: isFull ? 0 : 1.5,
        borderTop: isFull ? 'none' : '1px solid var(--vp-divider)',
      }}
    >
      {isFull && (
        <Box
          sx={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            mb: 2,
            flexWrap: 'wrap',
            gap: 1,
          }}
        >
          <Typography
            sx={{
              fontFamily: 'var(--vp-font-display)',
              fontWeight: 700,
              fontSize: '1.02rem',
            }}
          >
            Comments ({post.commentCount ?? displayedComments.length})
          </Typography>
          <ToggleButtonGroup
            exclusive
            size="small"
            value={sort}
            onChange={(_e, next) => {
              if (next) setSort(next);
            }}
            sx={{
              '& .MuiToggleButton-root': {
                borderRadius: '9999px !important',
                border: '1px solid var(--vp-border) !important',
                px: 1.5,
                py: 0.35,
                fontSize: '0.78rem',
                fontWeight: 600,
                textTransform: 'none',
                ml: 0.5,
              },
              '& .Mui-selected': {
                backgroundColor: 'var(--vp-primary-soft) !important',
                color: 'var(--vp-primary) !important',
                borderColor: 'transparent !important',
              },
            }}
          >
            <ToggleButton value="oldest">Oldest</ToggleButton>
            <ToggleButton value="newest">Newest</ToggleButton>
          </ToggleButtonGroup>
        </Box>
      )}

      {/* Comment composer */}
      {isAuthenticated ? (
        <Box
          component="form"
          onSubmit={handleSubmit}
          sx={{
            display: 'flex',
            alignItems: 'flex-start',
            gap: 1.25,
            mb: displayedComments.length > 0 ? 2 : 0.5,
          }}
        >
          <UserAvatar user={user} size={32} sx={{ mt: 0.5 }} />
          <Box
            sx={{
              flex: 1,
              display: 'flex',
              alignItems: 'center',
              gap: 0.5,
              px: 1.25,
              py: 0.45,
              borderRadius: '9999px',
              border: '1px solid var(--vp-border-strong)',
              backgroundColor: 'var(--vp-surface-muted)',
              transition: 'border-color 0.16s ease, box-shadow 0.16s ease',
              '&:focus-within': {
                borderColor: 'var(--vp-primary)',
                backgroundColor: 'var(--vp-surface)',
                boxShadow: '0 0 0 3px var(--vp-primary-soft)',
              },
            }}
          >
            <Box
              component="input"
              ref={inputRef}
              value={commentText}
              maxLength={APP_CONFIG.maxCommentLength}
              onChange={(e) => setCommentText(e.target.value)}
              placeholder="Write a comment…"
              aria-label="Write a comment"
              sx={{
                flex: 1,
                border: 0,
                outline: 'none',
                background: 'transparent',
                color: 'var(--vp-text-primary)',
                fontSize: '0.88rem',
                py: 0.65,
                pl: 0.5,
                minWidth: 0,
                fontFamily: 'var(--vp-font-body)',
                '&::placeholder': { color: 'var(--vp-text-tertiary)' },
              }}
            />
            <IconButton
              size="small"
              aria-label="Add emoji to comment"
              onClick={(e) => setEmojiAnchor(e.currentTarget)}
              sx={{ color: 'var(--vp-text-tertiary)', p: 0.6 }}
            >
              <SentimentSatisfiedAltRoundedIcon sx={{ fontSize: 19 }} />
            </IconButton>
            <IconButton
              type="submit"
              size="small"
              aria-label="Post comment"
              disabled={!commentText.trim()}
              sx={{
                p: 0.7,
                color: commentText.trim() ? '#fff' : 'var(--vp-text-tertiary)',
                backgroundColor: commentText.trim() ? 'var(--vp-primary)' : 'transparent',
                '&:hover': {
                  backgroundColor: commentText.trim()
                    ? 'var(--vp-primary-hover)'
                    : 'transparent',
                },
              }}
            >
              <SendRoundedIcon sx={{ fontSize: 17 }} />
            </IconButton>
          </Box>
        </Box>
      ) : (
        <Box
          sx={{
            mb: displayedComments.length > 0 ? 1.75 : 0.5,
            px: 1.75,
            py: 1.1,
            borderRadius: '12px',
            backgroundColor: 'var(--vp-surface-muted)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 1,
            flexWrap: 'wrap',
          }}
        >
          <Typography variant="body2" sx={{ color: 'var(--vp-text-secondary)', fontSize: '0.84rem' }}>
            Sign in to join the conversation.
          </Typography>
          <Button
            component={Link}
            to="/login"
            state={{ from: location.pathname }}
            size="small"
            variant="contained"
            color="primary"
            sx={{ py: 0.45, px: 1.75, fontSize: '0.8rem' }}
          >
            Sign in
          </Button>
        </Box>
      )}

      {/* Inline "view all" link when there are more comments than previewed */}
      {!isFull && (post.commentCount ?? 0) > displayedComments.length && (
        <Typography
          component={Link}
          to={`/posts/${post.id}`}
          sx={{
            display: 'inline-block',
            mb: 1.25,
            fontSize: '0.82rem',
            fontWeight: 600,
            color: 'var(--vp-primary)',
            '&:hover': { textDecoration: 'underline' },
          }}
        >
          View all {post.commentCount} comments
        </Typography>
      )}

      {/* Comments list */}
      {isFull && commentsQuery.isLoading ? (
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5, py: 1 }}>
          {[0, 1, 2].map((i) => (
            <Box key={i} sx={{ display: 'flex', gap: 1.25 }}>
              <Skeleton variant="circular" width={32} height={32} />
              <Skeleton variant="rounded" height={54} sx={{ flex: 1, borderRadius: '14px' }} />
            </Box>
          ))}
        </Box>
      ) : isFull && commentsQuery.isError ? (
        <Box sx={{ py: 4, textAlign: 'center' }}>
          <Typography variant="body2" sx={{ color: 'var(--vp-danger)', mb: 1.5 }}>
            Could not load comments right now.
          </Typography>
          <Button size="small" variant="outlined" onClick={() => commentsQuery.refetch()}>
            Retry
          </Button>
        </Box>
      ) : displayedComments.length === 0 ? (
        isFull && (
          <Box sx={{ py: 4, textAlign: 'center' }}>
            <Typography variant="body2" sx={{ color: 'var(--vp-text-tertiary)' }}>
              No comments yet. Start the thread above!
            </Typography>
          </Box>
        )
      ) : (
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.25 }}>
          {displayedComments.map((comment) => (
            <CommentItem
              key={comment.id}
              comment={comment}
              postId={post.id}
              postAuthorId={post.author?.userId}
            />
          ))}
        </Box>
      )}

      {isFull && commentsQuery.hasNextPage && (
        <Box sx={{ textAlign: 'center', mt: 2.5 }}>
          <Button
            size="small"
            variant="outlined"
            onClick={() => commentsQuery.fetchNextPage()}
            disabled={commentsQuery.isFetchingNextPage}
            startIcon={commentsQuery.isFetchingNextPage ? <CircularProgress size={14} /> : null}
            sx={{ borderColor: 'var(--vp-border-strong)', color: 'var(--vp-text-secondary)' }}
          >
            {commentsQuery.isFetchingNextPage ? 'Loading more…' : 'Load more comments'}
          </Button>
        </Box>
      )}

      <EmojiPickerPopover
        anchorEl={emojiAnchor}
        open={Boolean(emojiAnchor)}
        onClose={() => setEmojiAnchor(null)}
        onSelect={handleEmojiSelect}
      />
    </Box>
  );
}


import { Link } from 'react-router-dom';
import { useInfiniteQuery } from '@tanstack/react-query';
import {
  Box,
  Button,
  CircularProgress,
  Dialog,
  DialogContent,
  DialogTitle,
  IconButton,
  Skeleton,
  Typography,
} from '@mui/material';
import CloseRoundedIcon from '@mui/icons-material/CloseRounded';
import FavoriteRoundedIcon from '@mui/icons-material/FavoriteRounded';
import { postApi } from '../../api/postApi';
import { UserAvatar } from '../common/UserAvatar';
import { formatCompactNumber, formatRelativeTime } from '../../utils/formatUtils';

export function LikedByDialog({ postId, open, onClose }) {
  const likesQuery = useInfiniteQuery({
    queryKey: ['post', postId, 'likes'],
    initialPageParam: 0,
    queryFn: ({ pageParam = 0 }) =>
      postApi.getPostLikes({ postId, offset: pageParam, limit: 30 }),
    getNextPageParam: (lastPage) =>
      lastPage?.pagination?.hasMore
        ? lastPage.pagination.offset + (lastPage.likes?.length || 0)
        : undefined,
    enabled: open && Boolean(postId),
  });

  const likes = likesQuery.data?.pages.flatMap((page) => page.likes || []) || [];
  const totalCount = likesQuery.data?.pages?.[0]?.likeCount ?? likes.length;

  return (
    <Dialog open={open} onClose={onClose} maxWidth="xs" fullWidth>
      <DialogTitle
        sx={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          borderBottom: '1px solid var(--vp-divider)',
          py: 1.75,
          px: 2.5,
        }}
      >
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <FavoriteRoundedIcon sx={{ fontSize: 20, color: 'var(--vp-accent-rose)' }} />
          <Typography
            sx={{ fontFamily: 'var(--vp-font-display)', fontWeight: 700, fontSize: '1.02rem' }}
          >
            Liked by
          </Typography>
          <Typography
            sx={{
              fontSize: '0.8rem',
              fontWeight: 700,
              px: 1,
              py: 0.15,
              borderRadius: '9999px',
              bgcolor: 'var(--vp-surface-muted)',
              color: 'var(--vp-text-secondary)',
            }}
          >
            {formatCompactNumber(totalCount)}
          </Typography>
        </Box>
        <IconButton size="small" onClick={onClose} aria-label="Close likes list">
          <CloseRoundedIcon fontSize="small" />
        </IconButton>
      </DialogTitle>

      <DialogContent sx={{ p: 1.5, maxHeight: 420, overflowY: 'auto' }}>
        {likesQuery.isLoading ? (
          <Box sx={{ p: 1, display: 'flex', flexDirection: 'column', gap: 1.5 }}>
            {[0, 1, 2, 3].map((i) => (
              <Box key={i} sx={{ display: 'flex', alignItems: 'center', gap: 1.25 }}>
                <Skeleton variant="circular" width={40} height={40} />
                <Box sx={{ flex: 1 }}>
                  <Skeleton width="48%" height={18} />
                  <Skeleton width="28%" height={14} />
                </Box>
              </Box>
            ))}
          </Box>
        ) : likesQuery.isError ? (
          <Box sx={{ py: 4, px: 2, textAlign: 'center' }}>
            <Typography variant="body2" sx={{ color: 'var(--vp-danger)', mb: 1.5 }}>
              Could not load likes right now.
            </Typography>
            <Button size="small" onClick={() => likesQuery.refetch()}>
              Retry
            </Button>
          </Box>
        ) : likes.length === 0 ? (
          <Box sx={{ py: 5, textAlign: 'center' }}>
            <Typography variant="body2" sx={{ color: 'var(--vp-text-tertiary)' }}>
              No likes yet. Be the first to show some love!
            </Typography>
          </Box>
        ) : (
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.4 }}>
            {likes.map((like) => (
              <Box
                key={`${like.userId}-${like.createdAt}`}
                component={Link}
                to={`/u/${encodeURIComponent(like.username)}`}
                onClick={onClose}
                sx={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 1.5,
                  px: 1.25,
                  py: 1,
                  borderRadius: '12px',
                  transition: 'background-color 0.15s ease',
                  '&:hover': { backgroundColor: 'var(--vp-surface-hover)' },
                }}
              >
                <UserAvatar user={{ username: like.username }} size={40} />
                <Box sx={{ minWidth: 0, flex: 1 }}>
                  <Typography
                    noWrap
                    sx={{
                      fontFamily: 'var(--vp-font-display)',
                      fontWeight: 700,
                      fontSize: '0.92rem',
                      color: 'var(--vp-text-primary)',
                    }}
                  >
                    @{like.username}
                  </Typography>
                  {like.createdAt && (
                    <Typography sx={{ fontSize: '0.76rem', color: 'var(--vp-text-tertiary)' }}>
                      Liked {formatRelativeTime(like.createdAt)} ago
                    </Typography>
                  )}
                </Box>
                <FavoriteRoundedIcon sx={{ fontSize: 16, color: 'var(--vp-accent-rose)', opacity: 0.85 }} />
              </Box>
            ))}

            {likesQuery.hasNextPage && (
              <Box sx={{ pt: 1.5, pb: 0.5, textAlign: 'center' }}>
                <Button
                  size="small"
                  onClick={() => likesQuery.fetchNextPage()}
                  disabled={likesQuery.isFetchingNextPage}
                  startIcon={likesQuery.isFetchingNextPage ? <CircularProgress size={14} /> : null}
                >
                  {likesQuery.isFetchingNextPage ? 'Loading…' : 'Load more'}
                </Button>
              </Box>
            )}
          </Box>
        )}
      </DialogContent>
    </Dialog>
  );
}


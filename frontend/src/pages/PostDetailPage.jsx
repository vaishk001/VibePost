import { Link, useNavigate, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Box, Button, IconButton, Skeleton, Typography } from '@mui/material';
import ArrowBackRoundedIcon from '@mui/icons-material/ArrowBackRounded';
import FindInPageOutlinedIcon from '@mui/icons-material/FindInPageOutlined';
import { postApi } from '../api/postApi';
import { getErrorMessage } from '../utils/errorUtils';
import { PostCard } from '../components/post/PostCard';
import { PostCardSkeleton } from '../components/post/PostCardSkeleton';
import { CommentSection } from '../components/post/CommentSection';
import { EmptyState } from '../components/common/EmptyState';

export function PostDetailPage() {
  const { postId = '' } = useParams();
  const navigate = useNavigate();

  const postQuery = useQuery({
    queryKey: ['post', postId],
    queryFn: () => postApi.getPost(postId),
    enabled: Boolean(postId),
    retry: (failureCount, error) => {
      const status = error?.response?.status;
      if (status === 404 || status === 400) return false;
      return failureCount < 2;
    },
  });

  const post = postQuery.data?.post;

  return (
    <Box>
      <header className="vp-page-header vp-page-header--plain">
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.25 }}>
          <IconButton
            size="small"
            onClick={() => (window.history.length > 1 ? navigate(-1) : navigate('/'))}
            aria-label="Go back"
            sx={{ color: 'var(--vp-text-primary)' }}
          >
            <ArrowBackRoundedIcon />
          </IconButton>
          <Typography
            variant="h6"
            sx={{
              fontFamily: 'var(--vp-font-display)',
              fontWeight: 800,
              fontSize: '1.15rem',
            }}
          >
            Post
          </Typography>
        </Box>
      </header>

      {postQuery.isLoading ? (
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
          <PostCardSkeleton withImage />
          <Box className="vp-card" sx={{ p: 2.5 }}>
            <Skeleton width="30%" height={24} sx={{ mb: 2 }} />
            <Skeleton height={48} sx={{ borderRadius: '9999px', mb: 2 }} />
            <Skeleton height={58} sx={{ borderRadius: '14px' }} />
          </Box>
        </Box>
      ) : postQuery.isError || !post ? (
        <EmptyState
          icon={<FindInPageOutlinedIcon sx={{ fontSize: 28 }} />}
          title="Post unavailable"
          description={getErrorMessage(
            postQuery.error,
            'This post may have been deleted or the link may be invalid.'
          )}
          action={
            <Button component={Link} to="/" variant="contained" color="primary">
              Return to feed
            </Button>
          }
        />
      ) : (
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
          <PostCard
            post={post}
            isDetailView
            onDeleted={() => navigate('/', { replace: true })}
          />

          <Box className="vp-card vp-anim-fade-up" sx={{ p: { xs: 2, sm: 2.5 } }}>
            <CommentSection post={post} mode="full" />
          </Box>
        </Box>
      )}
    </Box>
  );
}


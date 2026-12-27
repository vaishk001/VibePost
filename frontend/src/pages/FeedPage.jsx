import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useInfiniteQuery } from '@tanstack/react-query';
import {
  Box,
  Button,
  CircularProgress,
  Tab,
  Tabs,
  Typography,
} from '@mui/material';
import AutoAwesomeRoundedIcon from '@mui/icons-material/AutoAwesomeRounded';
import RefreshRoundedIcon from '@mui/icons-material/RefreshRounded';
import ErrorOutlineRoundedIcon from '@mui/icons-material/ErrorOutlineRounded';
import DynamicFeedRoundedIcon from '@mui/icons-material/DynamicFeedRounded';
import { postApi } from '../api/postApi';
import { useAuth } from '../context/AuthContext';
import { useComposer } from '../context/ComposerContext';
import { useInfiniteScroll } from '../hooks/useInfiniteScroll';
import { getErrorMessage } from '../utils/errorUtils';
import { PostComposer } from '../components/post/PostComposer';
import { PostCard } from '../components/post/PostCard';
import { PostCardSkeleton } from '../components/post/PostCardSkeleton';
import { EmptyState } from '../components/common/EmptyState';

const FEED_SORTS = [
  { value: 'newest', label: 'Latest' },
  { value: 'popular', label: 'Most Liked' },
  { value: 'most_commented', label: 'Most Commented' },
];

export function FeedPage() {
  const { isAuthenticated, isInitializing } = useAuth();
  const { openCompose } = useComposer();
  const [sort, setSort] = useState('newest');

  const feedQuery = useInfiniteQuery({
    queryKey: ['posts', 'feed', sort],
    initialPageParam: undefined,
    queryFn: ({ pageParam }) =>
      postApi.listPosts({ sort, cursor: pageParam, limit: 10 }),
    getNextPageParam: (lastPage) =>
      lastPage?.pagination?.hasMore ? lastPage.pagination.nextCursor : undefined,
    staleTime: 30_000,
  });

  const sentinelRef = useInfiniteScroll({
    hasNextPage: Boolean(feedQuery.hasNextPage),
    isFetchingNextPage: feedQuery.isFetchingNextPage,
    fetchNextPage: feedQuery.fetchNextPage,
  });

  const posts = feedQuery.data?.pages.flatMap((page) => page.posts || []) || [];

  return (
    <Box sx={{ pt: { xs: 0, md: 0 } }}>
      {/* Sticky header with sort filter tabs */}
      <header className="vp-page-header">
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 0.75 }}>
          <Typography
            variant="h5"
            sx={{
              fontFamily: 'var(--vp-font-display)',
              fontWeight: 800,
              fontSize: '1.3rem',
              letterSpacing: '-0.025em',
              color: 'var(--vp-text-primary)',
            }}
          >
            Feed
          </Typography>
          {feedQuery.isFetching && !feedQuery.isLoading && !feedQuery.isFetchingNextPage && (
            <CircularProgress size={16} sx={{ color: 'var(--vp-primary)' }} />
          )}
        </Box>

        <Tabs
          value={sort}
          onChange={(_e, next) => setSort(next)}
          variant="scrollable"
          scrollButtons="auto"
          aria-label="Sort feed"
          sx={{
            minHeight: 42,
            '& .MuiTabs-indicator': {
              height: 3,
              borderRadius: '3px 3px 0 0',
              background: 'var(--vp-accent-gradient)',
            },
          }}
        >
          {FEED_SORTS.map((tab) => (
            <Tab key={tab.value} value={tab.value} label={tab.label} />
          ))}
        </Tabs>
      </header>

      {/* Post composer or guest welcome banner */}
      {isInitializing ? (
        <Box sx={{ mb: 2.25 }}>
          <PostCardSkeleton />
        </Box>
      ) : isAuthenticated ? (
        <PostComposer />
      ) : (
        <Box
          className="vp-card vp-anim-fade-up"
          sx={{
            p: { xs: 2.5, sm: 3 },
            mb: 2.25,
            background: 'var(--vp-cover-gradient)',
            display: 'flex',
            flexDirection: { xs: 'column', sm: 'row' },
            alignItems: { xs: 'flex-start', sm: 'center' },
            justifyContent: 'space-between',
            gap: 2,
          }}
        >
          <Box>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75, mb: 0.5 }}>
              <AutoAwesomeRoundedIcon sx={{ fontSize: 18, color: 'var(--vp-primary)' }} />
              <Typography
                sx={{
                  fontFamily: 'var(--vp-font-display)',
                  fontWeight: 800,
                  fontSize: '1.06rem',
                  color: 'var(--vp-text-primary)',
                }}
              >
                Welcome to VibePost
              </Typography>
            </Box>
            <Typography variant="body2" sx={{ color: 'var(--vp-text-secondary)', maxWidth: 380 }}>
              Browse the live stream freely, or create an account to publish photos, like, and reply.
            </Typography>
          </Box>
          <Box sx={{ display: 'flex', gap: 1, flexShrink: 0 }}>
            <Button component={Link} to="/signup" variant="contained" color="primary" size="small">
              Sign up
            </Button>
            <Button
              component={Link}
              to="/login"
              variant="outlined"
              size="small"
              sx={{
                borderColor: 'var(--vp-border-strong)',
                color: 'var(--vp-text-primary)',
                backgroundColor: 'var(--vp-card-glass)',
              }}
            >
              Sign in
            </Button>
          </Box>
        </Box>
      )}

      {/* Feed body */}
      {feedQuery.isLoading ? (
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
          <PostCardSkeleton withImage />
          <PostCardSkeleton />
          <PostCardSkeleton />
        </Box>
      ) : feedQuery.isError ? (
        <EmptyState
          icon={<ErrorOutlineRoundedIcon sx={{ fontSize: 28 }} />}
          title="Could not load the feed"
          description={getErrorMessage(feedQuery.error, 'Please check that the backend API is running and try again.')}
          action={
            <Button
              variant="contained"
              color="primary"
              startIcon={<RefreshRoundedIcon />}
              onClick={() => feedQuery.refetch()}
            >
              Try again
            </Button>
          }
        />
      ) : posts.length === 0 ? (
        <EmptyState
          icon={<DynamicFeedRoundedIcon sx={{ fontSize: 28 }} />}
          title="It's quiet in here"
          description="No posts have been published yet. Start the conversation and set the tone for VibePost."
          action={
            isAuthenticated ? (
              <Button variant="contained" color="primary" onClick={openCompose}>
                Create the first post
              </Button>
            ) : (
              <Button component={Link} to="/signup" variant="contained" color="primary">
                Join &amp; post
              </Button>
            )
          }
        />
      ) : (
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
          {posts.map((post) => (
            <PostCard key={post.id} post={post} />
          ))}

          {/* Infinite scroll sentinel */}
          <Box ref={sentinelRef} sx={{ py: 2, textAlign: 'center' }}>
            {feedQuery.isFetchingNextPage ? (
              <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                <PostCardSkeleton />
              </Box>
            ) : feedQuery.hasNextPage ? (
              <Button
                variant="outlined"
                onClick={() => feedQuery.fetchNextPage()}
                sx={{ borderColor: 'var(--vp-border-strong)', color: 'var(--vp-text-secondary)' }}
              >
                Load more posts
              </Button>
            ) : (
              <Typography variant="caption" sx={{ color: 'var(--vp-text-tertiary)', fontWeight: 500 }}>
                You&apos;re all caught up
              </Typography>
            )}
          </Box>
        </Box>
      )}
    </Box>
  );
}

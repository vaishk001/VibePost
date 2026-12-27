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
      {/* Subtle header bar with sort tabs */}
      <header className="vp-page-header">
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 1 }}>
          <Box>
            <Typography
              variant="h5"
              sx={{
                fontFamily: 'var(--vp-font-display)',
                fontWeight: 700,
                fontSize: '1.22rem',
                letterSpacing: '-0.02em',
                color: 'var(--vp-text-primary)',
              }}
            >
              Feed
            </Typography>
          </Box>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            {posts.length > 0 && (
              <Typography sx={{ fontSize: '0.78rem', color: 'var(--vp-text-tertiary)' }}>
                {posts.length} loaded
              </Typography>
            )}
            {feedQuery.isFetching && !feedQuery.isLoading && !feedQuery.isFetchingNextPage && (
              <CircularProgress size={15} sx={{ color: 'var(--vp-primary)' }} />
            )}
          </Box>
        </Box>

        <Tabs
          value={sort}
          onChange={(_e, next) => setSort(next)}
          variant="scrollable"
          scrollButtons="auto"
          aria-label="Sort feed"
          sx={{
            minHeight: 38,
            '& .MuiTabs-indicator': {
              height: 2,
              backgroundColor: 'var(--vp-primary)',
            },
          }}
        >
          {FEED_SORTS.map((tab) => (
            <Tab key={tab.value} value={tab.value} label={tab.label} />
          ))}
        </Tabs>
      </header>

      {/* Post composer or calm guest banner */}
      {isInitializing ? (
        <Box sx={{ mb: 2 }}>
          <PostCardSkeleton />
        </Box>
      ) : isAuthenticated ? (
        <PostComposer />
      ) : (
        <Box
          className="vp-card vp-anim-fade-up"
          sx={{
            px: { xs: 2, sm: 2.5 },
            py: { xs: 2, sm: 2.25 },
            mb: 2,
            display: 'flex',
            flexDirection: { xs: 'column', sm: 'row' },
            alignItems: { xs: 'flex-start', sm: 'center' },
            justifyContent: 'space-between',
            gap: 2,
          }}
        >
          <Box>
            <Typography
              sx={{
                fontFamily: 'var(--vp-font-display)',
                fontWeight: 700,
                fontSize: '0.96rem',
                color: 'var(--vp-text-primary)',
                mb: 0.3,
              }}
            >
              Welcome to VibePost
            </Typography>
            <Typography variant="body2" sx={{ color: 'var(--vp-text-tertiary)', fontSize: '0.84rem' }}>
              Browse the public stream, or sign in to create posts, like, and comment.
            </Typography>
          </Box>
          <Box sx={{ display: 'flex', gap: 1, flexShrink: 0 }}>
            <Button component={Link} to="/signup" variant="contained" color="primary" size="small">
              Create account
            </Button>
            <Button
              component={Link}
              to="/login"
              variant="outlined"
              size="small"
              sx={{
                borderColor: 'var(--vp-border-strong)',
                color: 'var(--vp-text-primary)',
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

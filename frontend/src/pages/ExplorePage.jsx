import { useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useInfiniteQuery } from '@tanstack/react-query';
import {
  Box,
  Button,
  Chip,
  CircularProgress,
  IconButton,
  InputAdornment,
  Skeleton,
  Tab,
  Tabs,
  TextField,
  Typography,
} from '@mui/material';
import SearchRoundedIcon from '@mui/icons-material/SearchRounded';
import CloseRoundedIcon from '@mui/icons-material/CloseRounded';
import TravelExploreRoundedIcon from '@mui/icons-material/TravelExploreRounded';
import GroupOutlinedIcon from '@mui/icons-material/GroupOutlined';
import ErrorOutlineRoundedIcon from '@mui/icons-material/ErrorOutlineRounded';
import { postApi } from '../api/postApi';
import { userApi } from '../api/userApi';
import { useDebouncedValue } from '../hooks/useDebouncedValue';
import { useInfiniteScroll } from '../hooks/useInfiniteScroll';
import { getErrorMessage } from '../utils/errorUtils';
import { formatJoinedDate } from '../utils/formatUtils';
import { PostCard } from '../components/post/PostCard';
import { PostCardSkeleton } from '../components/post/PostCardSkeleton';
import { UserAvatar } from '../components/common/UserAvatar';
import { EmptyState } from '../components/common/EmptyState';

export function ExplorePage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialQ = searchParams.get('q') || '';
  const initialTab = searchParams.get('tab') === 'people' ? 'people' : 'posts';
  const initialSort = searchParams.get('sort') || (initialQ ? 'relevance' : 'popular');

  const [inputValue, setInputValue] = useState(initialQ);
  const [tab, setTab] = useState(initialTab);
  const [sort, setSort] = useState(initialSort);
  const lastWrittenQRef = useRef(initialQ.trim());

  const debouncedQuery = useDebouncedValue(inputValue.trim(), 320);

  // Sync external URL changes (e.g., clicking "See all" in RightSidebar) without eating spaces while typing
  useEffect(() => {
    const paramQ = searchParams.get('q') || '';
    const paramTab = searchParams.get('tab') === 'people' ? 'people' : 'posts';
    const paramSort = searchParams.get('sort') || '';
    if (paramQ !== lastWrittenQRef.current) {
      setInputValue(paramQ);
      lastWrittenQRef.current = paramQ;
    }
    setTab(paramTab);
    if (paramSort) {
      setSort(paramSort === 'relevance' && !paramQ ? 'popular' : paramSort);
    }
  }, [searchParams]);

  // Keep sort valid when search query clears
  const effectiveSort =
    sort === 'relevance' && !debouncedQuery ? 'popular' : sort;

  const updateUrlParams = (nextQ, nextTab, nextSort) => {
    lastWrittenQRef.current = nextQ;
    const params = new URLSearchParams();
    if (nextQ) params.set('q', nextQ);
    if (nextTab === 'people') params.set('tab', 'people');
    if (nextSort && nextSort !== (nextQ ? 'relevance' : 'popular')) {
      params.set('sort', nextSort);
    }
    setSearchParams(params, { replace: true });
  };

  const postsQuery = useInfiniteQuery({
    queryKey: ['posts', 'explore', debouncedQuery, effectiveSort],
    initialPageParam: undefined,
    queryFn: ({ pageParam }) =>
      postApi.listPosts({
        q: debouncedQuery || undefined,
        sort: effectiveSort,
        cursor: pageParam,
        limit: 10,
      }),
    getNextPageParam: (lastPage) =>
      lastPage?.pagination?.hasMore ? lastPage.pagination.nextCursor : undefined,
    enabled: tab === 'posts',
    staleTime: 30_000,
  });

  const peopleQuery = useInfiniteQuery({
    queryKey: ['users', 'explore', debouncedQuery],
    initialPageParam: undefined,
    queryFn: ({ pageParam }) =>
      userApi.searchUsers({
        q: debouncedQuery || undefined,
        cursor: pageParam,
        limit: 15,
      }),
    getNextPageParam: (lastPage) =>
      lastPage?.pagination?.hasMore ? lastPage.pagination.nextCursor : undefined,
    enabled: tab === 'people',
    staleTime: 30_000,
  });

  const activeQuery = tab === 'posts' ? postsQuery : peopleQuery;

  const sentinelRef = useInfiniteScroll({
    hasNextPage: Boolean(activeQuery.hasNextPage),
    isFetchingNextPage: activeQuery.isFetchingNextPage,
    fetchNextPage: activeQuery.fetchNextPage,
  });

  const posts = postsQuery.data?.pages.flatMap((page) => page.posts || []) || [];
  const users = peopleQuery.data?.pages.flatMap((page) => page.users || []) || [];

  const sortOptions = [
    ...(debouncedQuery ? [{ value: 'relevance', label: 'Best Match' }] : []),
    { value: 'popular', label: 'Most Liked' },
    { value: 'newest', label: 'Latest' },
    { value: 'most_commented', label: 'Most Commented' },
  ];

  const handleSearchChange = (value) => {
    setInputValue(value);
    const trimmed = value.trim();
    const nextSort =
      trimmed && !debouncedQuery && sort === 'popular' ? 'relevance' : sort === 'relevance' && !trimmed ? 'popular' : sort;
    setSort(nextSort);
    updateUrlParams(trimmed, tab, nextSort);
  };

  const handleTabChange = (_e, nextTab) => {
    setTab(nextTab);
    updateUrlParams(inputValue.trim(), nextTab, effectiveSort);
  };

  const handleSortClick = (nextSort) => {
    setSort(nextSort);
    updateUrlParams(inputValue.trim(), tab, nextSort);
  };

  return (
    <Box>
      <header className="vp-page-header">
        <Box sx={{ mb: 1.5 }}>
          <Typography
            variant="h5"
            sx={{
              fontFamily: 'var(--vp-font-display)',
              fontWeight: 800,
              fontSize: '1.3rem',
              letterSpacing: '-0.025em',
              mb: 1.5,
            }}
          >
            Explore
          </Typography>

          <TextField
            fullWidth
            value={inputValue}
            onChange={(e) => handleSearchChange(e.target.value)}
            placeholder={
              tab === 'posts'
                ? 'Search posts, comments, or @usernames…'
                : 'Search people by username or display name…'
            }
            inputProps={{ 'aria-label': 'Search VibePost' }}
            slotProps={{
              input: {
                sx: {
                  borderRadius: '9999px',
                  backgroundColor: 'var(--vp-surface)',
                },
                startAdornment: (
                  <InputAdornment position="start">
                    <SearchRoundedIcon sx={{ color: 'var(--vp-text-tertiary)' }} />
                  </InputAdornment>
                ),
                endAdornment: inputValue ? (
                  <InputAdornment position="end">
                    <IconButton
                      size="small"
                      aria-label="Clear search"
                      onClick={() => handleSearchChange('')}
                    >
                      <CloseRoundedIcon fontSize="small" />
                    </IconButton>
                  </InputAdornment>
                ) : null,
              },
            }}
          />
        </Box>

        <Tabs
          value={tab}
          onChange={handleTabChange}
          aria-label="Explore sections"
          sx={{
            minHeight: 42,
            '& .MuiTabs-indicator': {
              height: 3,
              borderRadius: '3px 3px 0 0',
              background: 'var(--vp-accent-gradient)',
            },
          }}
        >
          <Tab value="posts" label="Posts" />
          <Tab value="people" label="People" />
        </Tabs>
      </header>

      {/* Filter chips for posts */}
      {tab === 'posts' && (
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2, flexWrap: 'wrap' }}>
          {sortOptions.map((option) => {
            const active = effectiveSort === option.value;
            return (
              <Chip
                key={option.value}
                label={option.label}
                clickable
                onClick={() => handleSortClick(option.value)}
                sx={{
                  fontWeight: 600,
                  fontSize: '0.83rem',
                  borderRadius: '9999px',
                  px: 0.5,
                  backgroundColor: active ? 'var(--vp-primary)' : 'var(--vp-surface)',
                  color: active ? '#fff' : 'var(--vp-text-secondary)',
                  border: `1px solid ${active ? 'transparent' : 'var(--vp-border-strong)'}`,
                  '&:hover': {
                    backgroundColor: active
                      ? 'var(--vp-primary-hover)'
                      : 'var(--vp-surface-hover)',
                  },
                }}
              />
            );
          })}
          {postsQuery.isFetching && !postsQuery.isLoading && !postsQuery.isFetchingNextPage && (
            <CircularProgress size={16} sx={{ ml: 'auto', color: 'var(--vp-primary)' }} />
          )}
        </Box>
      )}

      {/* Results body */}
      {tab === 'posts' ? (
        postsQuery.isLoading ? (
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
            <PostCardSkeleton withImage />
            <PostCardSkeleton />
          </Box>
        ) : postsQuery.isError ? (
          <EmptyState
            icon={<ErrorOutlineRoundedIcon sx={{ fontSize: 28 }} />}
            title="Search failed"
            description={getErrorMessage(postsQuery.error, 'Could not load posts.')}
            action={
              <Button variant="contained" onClick={() => postsQuery.refetch()}>
                Retry
              </Button>
            }
          />
        ) : posts.length === 0 ? (
          <EmptyState
            icon={<TravelExploreRoundedIcon sx={{ fontSize: 28 }} />}
            title={debouncedQuery ? `No posts match "${debouncedQuery}"` : 'Nothing to explore yet'}
            description={
              debouncedQuery
                ? 'Try full keywords or usernames — search matches post text, author usernames, and comments.'
                : 'Posts will appear here as soon as community members share them.'
            }
            action={
              debouncedQuery ? (
                <Button variant="outlined" onClick={() => handleSearchChange('')}>
                  Clear search
                </Button>
              ) : null
            }
          />
        ) : (
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
            {posts.map((post) => (
              <PostCard key={post.id} post={post} />
            ))}
          </Box>
        )
      ) : peopleQuery.isLoading ? (
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
          {[0, 1, 2, 3].map((i) => (
            <Box key={i} className="vp-card" sx={{ p: 2, display: 'flex', alignItems: 'center', gap: 1.75 }}>
              <Skeleton variant="circular" width={48} height={48} />
              <Box sx={{ flex: 1 }}>
                <Skeleton width="36%" height={20} />
                <Skeleton width="24%" height={16} />
                <Skeleton width="68%" height={16} sx={{ mt: 0.5 }} />
              </Box>
            </Box>
          ))}
        </Box>
      ) : peopleQuery.isError ? (
        <EmptyState
          icon={<ErrorOutlineRoundedIcon sx={{ fontSize: 28 }} />}
          title="Could not load members"
          description={getErrorMessage(peopleQuery.error)}
          action={
            <Button variant="contained" onClick={() => peopleQuery.refetch()}>
              Retry
            </Button>
          }
        />
      ) : users.length === 0 ? (
        <EmptyState
          icon={<GroupOutlinedIcon sx={{ fontSize: 28 }} />}
          title={debouncedQuery ? `No people match "${debouncedQuery}"` : 'No members yet'}
          description={
            debouncedQuery
              ? 'Try searching by a full username or display name.'
              : 'Community profiles will show up here as users join.'
          }
          action={
            debouncedQuery ? (
              <Button variant="outlined" onClick={() => handleSearchChange('')}>
                Clear search
              </Button>
            ) : null
          }
        />
      ) : (
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
          {users.map((person) => (
            <Box
              key={person.id}
              component={Link}
              to={`/u/${encodeURIComponent(person.username)}`}
              className="vp-card vp-card-interactive vp-anim-fade-up"
              sx={{
                p: 2,
                display: 'flex',
                alignItems: 'flex-start',
                gap: 1.75,
              }}
            >
              <UserAvatar user={person} size={50} />
              <Box sx={{ flex: 1, minWidth: 0 }}>
                <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 1, flexWrap: 'wrap' }}>
                  <Typography
                    noWrap
                    sx={{
                      fontFamily: 'var(--vp-font-display)',
                      fontWeight: 700,
                      fontSize: '1rem',
                      color: 'var(--vp-text-primary)',
                    }}
                  >
                    {person.displayName || person.username}
                  </Typography>
                  {person.createdAt && (
                    <Typography sx={{ fontSize: '0.75rem', color: 'var(--vp-text-tertiary)' }}>
                      Joined {formatJoinedDate(person.createdAt)}
                    </Typography>
                  )}
                </Box>
                <Typography sx={{ fontSize: '0.84rem', color: 'var(--vp-text-tertiary)', mb: person.bio ? 0.65 : 0 }}>
                  @{person.username}
                </Typography>
                {person.bio && (
                  <Typography
                    variant="body2"
                    sx={{
                      color: 'var(--vp-text-secondary)',
                      lineHeight: 1.45,
                      display: '-webkit-box',
                      WebkitLineClamp: 2,
                      WebkitBoxOrient: 'vertical',
                      overflow: 'hidden',
                    }}
                  >
                    {person.bio}
                  </Typography>
                )}
              </Box>
            </Box>
          ))}
        </Box>
      )}

      {/* Infinite scroll sentinel */}
      {(tab === 'posts' ? posts.length > 0 : users.length > 0) && (
        <Box ref={sentinelRef} sx={{ py: 2.5, textAlign: 'center' }}>
          {activeQuery.isFetchingNextPage ? (
            <CircularProgress size={24} sx={{ color: 'var(--vp-primary)' }} />
          ) : activeQuery.hasNextPage ? (
            <Button
              variant="outlined"
              onClick={() => activeQuery.fetchNextPage()}
              sx={{ borderColor: 'var(--vp-border-strong)', color: 'var(--vp-text-secondary)' }}
            >
              Load more
            </Button>
          ) : (
            <Typography variant="caption" sx={{ color: 'var(--vp-text-tertiary)' }}>
              End of results
            </Typography>
          )}
        </Box>
      )}
    </Box>
  );
}


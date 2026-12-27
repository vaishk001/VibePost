import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  Box,
  IconButton,
  InputAdornment,
  Skeleton,
  TextField,
  Typography,
} from '@mui/material';
import SearchRoundedIcon from '@mui/icons-material/SearchRounded';
import CloseRoundedIcon from '@mui/icons-material/CloseRounded';
import FavoriteRoundedIcon from '@mui/icons-material/FavoriteRounded';
import ChatBubbleOutlineRoundedIcon from '@mui/icons-material/ChatBubbleOutlineRounded';
import TrendingUpRoundedIcon from '@mui/icons-material/TrendingUpRounded';
import GroupsRoundedIcon from '@mui/icons-material/GroupsRounded';
import { postApi } from '../../api/postApi';
import { userApi } from '../../api/userApi';
import { useDebouncedValue } from '../../hooks/useDebouncedValue';
import { formatCompactNumber, formatRelativeTime } from '../../utils/formatUtils';
import { UserAvatar } from '../common/UserAvatar';

export function RightSidebar() {
  const navigate = useNavigate();
  const [searchValue, setSearchValue] = useState('');
  const [focused, setFocused] = useState(false);
  const blurTimerRef = useRef(null);
  const debouncedQuery = useDebouncedValue(searchValue.trim(), 300);

  useEffect(() => () => {
    if (blurTimerRef.current) clearTimeout(blurTimerRef.current);
  }, []);

  const popularQuery = useQuery({
    queryKey: ['posts', 'popular-widget'],
    queryFn: () => postApi.listPosts({ sort: 'popular', limit: 3 }),
    staleTime: 60_000,
  });

  const peopleQuery = useQuery({
    queryKey: ['users', 'suggested-widget'],
    queryFn: () => userApi.searchUsers({ limit: 5 }),
    staleTime: 60_000,
  });

  const quickUsersQuery = useQuery({
    queryKey: ['users', 'quick-search', debouncedQuery],
    queryFn: () => userApi.searchUsers({ q: debouncedQuery, limit: 4 }),
    enabled: debouncedQuery.length >= 2,
    staleTime: 30_000,
  });

  const quickPostsQuery = useQuery({
    queryKey: ['posts', 'quick-search', debouncedQuery],
    queryFn: () => postApi.listPosts({ q: debouncedQuery, sort: 'relevance', limit: 3 }),
    enabled: debouncedQuery.length >= 2,
    staleTime: 30_000,
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    const q = searchValue.trim();
    setFocused(false);
    if (q) {
      navigate(`/explore?q=${encodeURIComponent(q)}`);
    } else {
      navigate('/explore');
    }
  };

  const popularPosts = popularQuery.data?.posts || [];
  const people = peopleQuery.data?.users || [];
  const showDropdown = focused && debouncedQuery.length >= 2;
  const quickUsers = quickUsersQuery.data?.users || [];
  const quickPosts = quickPostsQuery.data?.posts || [];

  return (
    <aside className="vp-right-rail" aria-label="Discovery sidebar">
      {/* Live search */}
      <Box sx={{ position: 'relative' }} component="form" onSubmit={handleSubmit}>
        <TextField
          fullWidth
          size="small"
          placeholder="Search posts or people…"
          value={searchValue}
          onChange={(e) => setSearchValue(e.target.value)}
          onFocus={() => {
            if (blurTimerRef.current) clearTimeout(blurTimerRef.current);
            setFocused(true);
          }}
          onBlur={() => {
            blurTimerRef.current = setTimeout(() => setFocused(false), 180);
          }}
          onKeyDown={(e) => {
            if (e.key === 'Escape') setFocused(false);
          }}
          inputProps={{ 'aria-label': 'Search posts or people' }}
          slotProps={{
            input: {
              sx: {
                borderRadius: '9999px',
                backgroundColor: 'var(--vp-surface)',
                pr: searchValue ? 1 : 1.5,
              },
              startAdornment: (
                <InputAdornment position="start">
                  <SearchRoundedIcon sx={{ fontSize: 19, color: 'var(--vp-text-tertiary)' }} />
                </InputAdornment>
              ),
              endAdornment: searchValue ? (
                <InputAdornment position="end">
                  <IconButton
                    size="small"
                    aria-label="Clear search"
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => setSearchValue('')}
                  >
                    <CloseRoundedIcon sx={{ fontSize: 16 }} />
                  </IconButton>
                </InputAdornment>
              ) : null,
            },
          }}
        />

        {showDropdown && (
          <Box
            className="vp-card vp-anim-scale-in"
            sx={{
              position: 'absolute',
              top: 'calc(100% + 8px)',
              left: 0,
              right: 0,
              zIndex: 50,
              boxShadow: 'var(--vp-shadow-lg)',
              overflow: 'hidden',
              maxHeight: 380,
              overflowY: 'auto',
            }}
          >
            {quickUsersQuery.isLoading || quickPostsQuery.isLoading ? (
              <Box sx={{ p: 2, display: 'flex', flexDirection: 'column', gap: 1 }}>
                <Skeleton height={34} />
                <Skeleton height={34} />
              </Box>
            ) : quickUsers.length === 0 && quickPosts.length === 0 ? (
              <Box sx={{ p: 2.25, textAlign: 'center' }}>
                <Typography variant="body2" sx={{ color: 'var(--vp-text-tertiary)' }}>
                  No matches for &ldquo;{debouncedQuery}&rdquo;. Press Enter to explore.
                </Typography>
              </Box>
            ) : (
              <Box sx={{ py: 1 }}>
                {quickUsers.length > 0 && (
                  <Box sx={{ px: 1 }}>
                    <Typography
                      sx={{
                        px: 1.25,
                        py: 0.5,
                        fontSize: '0.72rem',
                        fontWeight: 700,
                        textTransform: 'uppercase',
                        letterSpacing: '0.06em',
                        color: 'var(--vp-text-tertiary)',
                      }}
                    >
                      People
                    </Typography>
                    {quickUsers.map((person) => (
                      <Box
                        key={person.id}
                        component={Link}
                        to={`/u/${encodeURIComponent(person.username)}`}
                        sx={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: 1.25,
                          px: 1.25,
                          py: 0.85,
                          borderRadius: '12px',
                          '&:hover': { backgroundColor: 'var(--vp-surface-hover)' },
                        }}
                      >
                        <UserAvatar user={person} size={32} />
                        <Box sx={{ minWidth: 0 }}>
                          <Typography noWrap sx={{ fontSize: '0.86rem', fontWeight: 600 }}>
                            {person.displayName || person.username}
                          </Typography>
                          <Typography noWrap sx={{ fontSize: '0.76rem', color: 'var(--vp-text-tertiary)' }}>
                            @{person.username}
                          </Typography>
                        </Box>
                      </Box>
                    ))}
                  </Box>
                )}

                {quickPosts.length > 0 && (
                  <Box sx={{ px: 1, mt: quickUsers.length > 0 ? 1 : 0 }}>
                    <Typography
                      sx={{
                        px: 1.25,
                        py: 0.5,
                        fontSize: '0.72rem',
                        fontWeight: 700,
                        textTransform: 'uppercase',
                        letterSpacing: '0.06em',
                        color: 'var(--vp-text-tertiary)',
                      }}
                    >
                      Posts
                    </Typography>
                    {quickPosts.map((post) => (
                      <Box
                        key={post.id}
                        component={Link}
                        to={`/posts/${post.id}`}
                        sx={{
                          display: 'block',
                          px: 1.25,
                          py: 0.85,
                          borderRadius: '12px',
                          '&:hover': { backgroundColor: 'var(--vp-surface-hover)' },
                        }}
                      >
                        <Typography sx={{ fontSize: '0.76rem', fontWeight: 600, color: 'var(--vp-text-tertiary)' }}>
                          @{post.author.username}
                        </Typography>
                        <Typography noWrap sx={{ fontSize: '0.85rem', color: 'var(--vp-text-primary)' }}>
                          {post.text || 'Photo post'}
                        </Typography>
                      </Box>
                    ))}
                  </Box>
                )}

                <Box
                  component="button"
                  type="submit"
                  sx={{
                    width: '100%',
                    border: 0,
                    borderTop: '1px solid var(--vp-divider)',
                    mt: 0.75,
                    py: 1.1,
                    px: 2,
                    textAlign: 'left',
                    background: 'transparent',
                    color: 'var(--vp-primary)',
                    fontSize: '0.84rem',
                    fontWeight: 600,
                    cursor: 'pointer',
                    '&:hover': { backgroundColor: 'var(--vp-primary-soft)' },
                  }}
                >
                  See all results for &ldquo;{debouncedQuery}&rdquo;
                </Box>
              </Box>
            )}
          </Box>
        )}
      </Box>

      {/* Popular posts widget */}
      <Box className="vp-card" sx={{ p: 2.25 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 1.5 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <TrendingUpRoundedIcon sx={{ fontSize: 19, color: 'var(--vp-primary)' }} />
            <Typography
              sx={{
                fontFamily: 'var(--vp-font-display)',
                fontWeight: 700,
                fontSize: '0.96rem',
                color: 'var(--vp-text-primary)',
              }}
            >
              Popular now
            </Typography>
          </Box>
          <Typography
            component={Link}
            to="/explore?sort=popular"
            sx={{
              fontSize: '0.78rem',
              fontWeight: 600,
              color: 'var(--vp-primary)',
              '&:hover': { textDecoration: 'underline' },
            }}
          >
            See all
          </Typography>
        </Box>

        {popularQuery.isLoading ? (
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
            {[0, 1, 2].map((i) => (
              <Box key={i}>
                <Skeleton width="45%" height={16} />
                <Skeleton width="92%" height={20} />
              </Box>
            ))}
          </Box>
        ) : popularPosts.length === 0 ? (
          <Typography variant="body2" sx={{ color: 'var(--vp-text-tertiary)', fontSize: '0.84rem' }}>
            Once members start sharing, the top posts will surface here.
          </Typography>
        ) : (
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.75 }}>
            {popularPosts.map((post) => (
              <Box
                key={post.id}
                component={Link}
                to={`/posts/${post.id}`}
                sx={{
                  display: 'flex',
                  gap: 1.25,
                  p: 1,
                  mx: -1,
                  borderRadius: '12px',
                  transition: 'background-color 0.16s ease',
                  '&:hover': { backgroundColor: 'var(--vp-surface-hover)' },
                }}
              >
                <Box sx={{ minWidth: 0, flex: 1 }}>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75, mb: 0.35 }}>
                    <UserAvatar user={post.author} size={20} />
                    <Typography noWrap sx={{ fontSize: '0.77rem', fontWeight: 600, color: 'var(--vp-text-secondary)' }}>
                      @{post.author.username}
                    </Typography>
                    <Typography sx={{ fontSize: '0.72rem', color: 'var(--vp-text-tertiary)' }}>
                      · {formatRelativeTime(post.createdAt)}
                    </Typography>
                  </Box>
                  <Typography
                    sx={{
                      fontSize: '0.855rem',
                      color: 'var(--vp-text-primary)',
                      fontWeight: 500,
                      lineHeight: 1.38,
                      display: '-webkit-box',
                      WebkitLineClamp: 2,
                      WebkitBoxOrient: 'vertical',
                      overflow: 'hidden',
                    }}
                  >
                    {post.text || `${post.images?.length || 1} photo${post.images?.length === 1 ? '' : 's'} shared`}
                  </Typography>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mt: 0.6 }}>
                    <Box sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.4, color: 'var(--vp-text-tertiary)', fontSize: '0.75rem' }}>
                      <FavoriteRoundedIcon sx={{ fontSize: 13, color: post.likeCount > 0 ? 'var(--vp-accent-rose)' : 'inherit' }} />
                      {formatCompactNumber(post.likeCount)}
                    </Box>
                    <Box sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.4, color: 'var(--vp-text-tertiary)', fontSize: '0.75rem' }}>
                      <ChatBubbleOutlineRoundedIcon sx={{ fontSize: 13 }} />
                      {formatCompactNumber(post.commentCount)}
                    </Box>
                  </Box>
                </Box>
                {post.images?.[0]?.url && (
                  <Box
                    component="img"
                    src={post.images[0].url}
                    alt=""
                    loading="lazy"
                    sx={{
                      width: 54,
                      height: 54,
                      borderRadius: '10px',
                      objectFit: 'cover',
                      flexShrink: 0,
                      border: '1px solid var(--vp-border)',
                    }}
                  />
                )}
              </Box>
            ))}
          </Box>
        )}
      </Box>

      {/* People widget */}
      <Box className="vp-card" sx={{ p: 2.25 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 1.5 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <GroupsRoundedIcon sx={{ fontSize: 19, color: 'var(--vp-primary)' }} />
            <Typography
              sx={{
                fontFamily: 'var(--vp-font-display)',
                fontWeight: 700,
                fontSize: '0.96rem',
                color: 'var(--vp-text-primary)',
              }}
            >
              People on VibePost
            </Typography>
          </Box>
          <Typography
            component={Link}
            to="/explore?tab=people"
            sx={{
              fontSize: '0.78rem',
              fontWeight: 600,
              color: 'var(--vp-primary)',
              '&:hover': { textDecoration: 'underline' },
            }}
          >
            Browse
          </Typography>
        </Box>

        {peopleQuery.isLoading ? (
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.25 }}>
            {[0, 1, 2].map((i) => (
              <Box key={i} sx={{ display: 'flex', alignItems: 'center', gap: 1.25 }}>
                <Skeleton variant="circular" width={36} height={36} />
                <Box sx={{ flex: 1 }}>
                  <Skeleton width="60%" height={16} />
                  <Skeleton width="40%" height={14} />
                </Box>
              </Box>
            ))}
          </Box>
        ) : people.length === 0 ? (
          <Typography variant="body2" sx={{ color: 'var(--vp-text-tertiary)', fontSize: '0.84rem' }}>
            New community profiles will appear here as people join.
          </Typography>
        ) : (
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.4 }}>
            {people.map((person) => (
              <Box
                key={person.id}
                component={Link}
                to={`/u/${encodeURIComponent(person.username)}`}
                sx={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 1.25,
                  p: 0.9,
                  mx: -0.9,
                  borderRadius: '12px',
                  transition: 'background-color 0.16s ease',
                  '&:hover': { backgroundColor: 'var(--vp-surface-hover)' },
                }}
              >
                <UserAvatar user={person} size={38} />
                <Box sx={{ minWidth: 0, flex: 1 }}>
                  <Typography
                    noWrap
                    sx={{
                      fontFamily: 'var(--vp-font-display)',
                      fontWeight: 700,
                      fontSize: '0.87rem',
                      color: 'var(--vp-text-primary)',
                      lineHeight: 1.25,
                    }}
                  >
                    {person.displayName || person.username}
                  </Typography>
                  <Typography
                    noWrap
                    sx={{
                      fontSize: '0.78rem',
                      color: 'var(--vp-text-tertiary)',
                      lineHeight: 1.25,
                    }}
                  >
                    @{person.username}
                  </Typography>
                </Box>
              </Box>
            ))}
          </Box>
        )}
      </Box>

      {/* Subtle footer */}
      <Box sx={{ px: 1 }}>
        <Typography variant="caption" sx={{ color: 'var(--vp-text-tertiary)', lineHeight: 1.6, display: 'block' }}>
          VibePost · Real conversations, zero noise.
        </Typography>
      </Box>
    </aside>
  );
}


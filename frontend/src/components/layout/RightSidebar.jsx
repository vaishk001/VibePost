import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  Box,
  Button,
  Skeleton,
  Typography,
} from '@mui/material';
import FavoriteRoundedIcon from '@mui/icons-material/FavoriteRounded';
import ChatBubbleOutlineRoundedIcon from '@mui/icons-material/ChatBubbleOutlineRounded';
import TrendingUpRoundedIcon from '@mui/icons-material/TrendingUpRounded';
import GroupsOutlinedIcon from '@mui/icons-material/GroupsOutlined';
import MonitorHeartOutlinedIcon from '@mui/icons-material/MonitorHeartOutlined';
import KeyboardOutlinedIcon from '@mui/icons-material/KeyboardOutlined';
import RefreshRoundedIcon from '@mui/icons-material/RefreshRounded';
import { postApi } from '../../api/postApi';
import { userApi } from '../../api/userApi';
import { formatCompactNumber, formatRelativeTime } from '../../utils/formatUtils';
import { UserAvatar } from '../common/UserAvatar';

export function RightSidebar() {
  const popularQuery = useQuery({
    queryKey: ['posts', 'popular-widget'],
    queryFn: () => postApi.listPosts({ sort: 'popular', limit: 3 }),
    staleTime: 60_000,
    retry: 0,
  });

  const peopleQuery = useQuery({
    queryKey: ['users', 'suggested-widget'],
    queryFn: () => userApi.searchUsers({ limit: 5 }),
    staleTime: 60_000,
    retry: 0,
  });

  const healthQuery = useQuery({
    queryKey: ['health'],
    queryFn: () => postApi.health(),
    staleTime: 30_000,
    retry: 0,
    refetchInterval: 60_000,
  });

  const popularPosts = popularQuery.data?.posts || [];
  const people = peopleQuery.data?.users || [];
  const health = healthQuery.data;
  const apiOnline = health?.status === 'ok';

  return (
    <aside className="vp-right-rail" aria-label="Details and discovery">
      {/* Popular posts */}
      <Box className="vp-card" sx={{ p: 2 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 1.25 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.9 }}>
            <TrendingUpRoundedIcon sx={{ fontSize: 17, color: 'var(--vp-text-tertiary)' }} />
            <Typography sx={{ fontWeight: 600, fontSize: '0.86rem', color: 'var(--vp-text-primary)' }}>
              Popular now
            </Typography>
          </Box>
          <Typography
            component={Link}
            to="/explore?sort=popular"
            sx={{
              fontSize: '0.75rem',
              fontWeight: 600,
              color: 'var(--vp-primary)',
              '&:hover': { textDecoration: 'underline' },
            }}
          >
            View all
          </Typography>
        </Box>

        {popularQuery.isLoading ? (
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.25 }}>
            {[0, 1, 2].map((i) => (
              <Box key={i}>
                <Skeleton width="42%" height={14} />
                <Skeleton width="90%" height={18} />
              </Box>
            ))}
          </Box>
        ) : popularQuery.isError ? (
          <Box sx={{ py: 0.5 }}>
            <Typography sx={{ fontSize: '0.8rem', color: 'var(--vp-text-tertiary)', mb: 1 }}>
              Unable to load popular posts while the API is offline.
            </Typography>
            <Button
              size="small"
              variant="text"
              startIcon={<RefreshRoundedIcon sx={{ fontSize: 15 }} />}
              onClick={() => popularQuery.refetch()}
              sx={{ p: 0, minWidth: 'auto', fontSize: '0.76rem' }}
            >
              Retry
            </Button>
          </Box>
        ) : popularPosts.length === 0 ? (
          <Typography sx={{ fontSize: '0.8rem', color: 'var(--vp-text-tertiary)', lineHeight: 1.5 }}>
            Top posts will surface here once members start sharing.
          </Typography>
        ) : (
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.5 }}>
            {popularPosts.map((post) => (
              <Box
                key={post.id}
                component={Link}
                to={`/posts/${post.id}`}
                sx={{
                  display: 'flex',
                  gap: 1.1,
                  p: 0.85,
                  mx: -0.85,
                  borderRadius: '8px',
                  transition: 'background-color 0.14s ease',
                  '&:hover': { backgroundColor: 'var(--vp-surface-hover)' },
                }}
              >
                <Box sx={{ minWidth: 0, flex: 1 }}>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.65, mb: 0.25 }}>
                    <UserAvatar user={post.author} size={18} />
                    <Typography noWrap sx={{ fontSize: '0.74rem', fontWeight: 600, color: 'var(--vp-text-secondary)' }}>
                      @{post.author.username}
                    </Typography>
                    <Typography sx={{ fontSize: '0.7rem', color: 'var(--vp-text-tertiary)' }}>
                      · {formatRelativeTime(post.createdAt)}
                    </Typography>
                  </Box>
                  <Typography
                    sx={{
                      fontSize: '0.82rem',
                      color: 'var(--vp-text-primary)',
                      lineHeight: 1.38,
                      display: '-webkit-box',
                      WebkitLineClamp: 2,
                      WebkitBoxOrient: 'vertical',
                      overflow: 'hidden',
                    }}
                  >
                    {post.text || `${post.images?.length || 1} photo${post.images?.length === 1 ? '' : 's'} shared`}
                  </Typography>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.25, mt: 0.45 }}>
                    <Box sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.35, color: 'var(--vp-text-tertiary)', fontSize: '0.72rem' }}>
                      <FavoriteRoundedIcon sx={{ fontSize: 12, color: post.likeCount > 0 ? 'var(--vp-accent-rose)' : 'inherit' }} />
                      {formatCompactNumber(post.likeCount)}
                    </Box>
                    <Box sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.35, color: 'var(--vp-text-tertiary)', fontSize: '0.72rem' }}>
                      <ChatBubbleOutlineRoundedIcon sx={{ fontSize: 12 }} />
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
                      width: 48,
                      height: 48,
                      borderRadius: '7px',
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

      {/* People on VibePost */}
      <Box className="vp-card" sx={{ p: 2 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 1.25 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.9 }}>
            <GroupsOutlinedIcon sx={{ fontSize: 17, color: 'var(--vp-text-tertiary)' }} />
            <Typography sx={{ fontWeight: 600, fontSize: '0.86rem', color: 'var(--vp-text-primary)' }}>
              People
            </Typography>
          </Box>
          <Typography
            component={Link}
            to="/explore?tab=people"
            sx={{
              fontSize: '0.75rem',
              fontWeight: 600,
              color: 'var(--vp-primary)',
              '&:hover': { textDecoration: 'underline' },
            }}
          >
            Browse
          </Typography>
        </Box>

        {peopleQuery.isLoading ? (
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.1 }}>
            {[0, 1, 2].map((i) => (
              <Box key={i} sx={{ display: 'flex', alignItems: 'center', gap: 1.1 }}>
                <Skeleton variant="circular" width={32} height={32} />
                <Box sx={{ flex: 1 }}>
                  <Skeleton width="58%" height={14} />
                  <Skeleton width="38%" height={12} />
                </Box>
              </Box>
            ))}
          </Box>
        ) : peopleQuery.isError ? (
          <Box sx={{ py: 0.5 }}>
            <Typography sx={{ fontSize: '0.8rem', color: 'var(--vp-text-tertiary)', mb: 1 }}>
              Unable to load members while the API is offline.
            </Typography>
            <Button
              size="small"
              variant="text"
              startIcon={<RefreshRoundedIcon sx={{ fontSize: 15 }} />}
              onClick={() => peopleQuery.refetch()}
              sx={{ p: 0, minWidth: 'auto', fontSize: '0.76rem' }}
            >
              Retry
            </Button>
          </Box>
        ) : people.length === 0 ? (
          <Typography sx={{ fontSize: '0.8rem', color: 'var(--vp-text-tertiary)', lineHeight: 1.5 }}>
            New community profiles will appear here as people join.
          </Typography>
        ) : (
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.25 }}>
            {people.map((person) => (
              <Box
                key={person.id}
                component={Link}
                to={`/u/${encodeURIComponent(person.username)}`}
                sx={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 1.1,
                  p: 0.75,
                  mx: -0.75,
                  borderRadius: '8px',
                  transition: 'background-color 0.14s ease',
                  '&:hover': { backgroundColor: 'var(--vp-surface-hover)' },
                }}
              >
                <UserAvatar user={person} size={32} />
                <Box sx={{ minWidth: 0, flex: 1 }}>
                  <Typography noWrap sx={{ fontWeight: 600, fontSize: '0.82rem', color: 'var(--vp-text-primary)', lineHeight: 1.25 }}>
                    {person.displayName || person.username}
                  </Typography>
                  <Typography noWrap sx={{ fontSize: '0.74rem', color: 'var(--vp-text-tertiary)', lineHeight: 1.25 }}>
                    @{person.username}
                  </Typography>
                </Box>
              </Box>
            ))}
          </Box>
        )}
      </Box>

      {/* Live System Status (real /api/v1/health data) */}
      <Box className="vp-card" sx={{ p: 2 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 1.25 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.9 }}>
            <MonitorHeartOutlinedIcon sx={{ fontSize: 17, color: 'var(--vp-text-tertiary)' }} />
            <Typography sx={{ fontWeight: 600, fontSize: '0.86rem', color: 'var(--vp-text-primary)' }}>
              System status
            </Typography>
          </Box>
          {healthQuery.isError && (
            <Button
              size="small"
              variant="text"
              onClick={() => healthQuery.refetch()}
              sx={{ p: 0, minWidth: 'auto', fontSize: '0.74rem' }}
            >
              Check
            </Button>
          )}
        </Box>

        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.85, fontSize: '0.79rem' }}>
          {[
            {
              label: 'API server',
              ok: apiOnline,
              text: healthQuery.isLoading ? 'Checking…' : apiOnline ? 'Online' : 'Offline',
            },
            {
              label: 'Database',
              ok: health?.database?.readyState === 1,
              text: healthQuery.isLoading
                ? 'Checking…'
                : health?.database?.readyState === 1
                  ? 'Connected'
                  : 'Unavailable',
            },
            {
              label: 'Media uploads',
              ok: Boolean(health?.cloudinaryConfigured),
              text: healthQuery.isLoading
                ? 'Checking…'
                : health
                  ? health.cloudinaryConfigured
                    ? 'Ready'
                    : 'Not configured'
                  : 'Unavailable',
            },
          ].map((row) => (
            <Box key={row.label} sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <Typography sx={{ fontSize: '0.79rem', color: 'var(--vp-text-secondary)' }}>
                {row.label}
              </Typography>
              <Box sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.65 }}>
                <Box
                  sx={{
                    width: 6,
                    height: 6,
                    borderRadius: '50%',
                    backgroundColor: healthQuery.isLoading
                      ? 'var(--vp-text-tertiary)'
                      : row.ok
                        ? 'var(--vp-success)'
                        : 'var(--vp-danger)',
                  }}
                />
                <Typography
                  sx={{
                    fontSize: '0.76rem',
                    fontWeight: 600,
                    color: healthQuery.isLoading
                      ? 'var(--vp-text-tertiary)'
                      : row.ok
                        ? 'var(--vp-success)'
                        : 'var(--vp-text-tertiary)',
                  }}
                >
                  {row.text}
                </Typography>
              </Box>
            </Box>
          ))}
        </Box>
      </Box>

      {/* Keyboard shortcuts */}
      <Box className="vp-card" sx={{ p: 2 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.9, mb: 1.1 }}>
          <KeyboardOutlinedIcon sx={{ fontSize: 17, color: 'var(--vp-text-tertiary)' }} />
          <Typography sx={{ fontWeight: 600, fontSize: '0.84rem', color: 'var(--vp-text-primary)' }}>
            Shortcuts
          </Typography>
        </Box>
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.7 }}>
          {[
            { label: 'Focus search', keys: ['/'] },
            { label: 'Quick search', keys: ['Ctrl', 'K'] },
            { label: 'Submit post', keys: ['Ctrl', 'Enter'] },
          ].map((item) => (
            <Box key={item.label} sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <Typography sx={{ fontSize: '0.78rem', color: 'var(--vp-text-tertiary)' }}>
                {item.label}
              </Typography>
              <Box sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.4 }}>
                {item.keys.map((k) => (
                  <span key={k} className="vp-kbd">
                    {k}
                  </span>
                ))}
              </Box>
            </Box>
          ))}
        </Box>
      </Box>
    </aside>
  );
}

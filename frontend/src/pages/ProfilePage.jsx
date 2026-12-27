import { useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useInfiniteQuery, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Box,
  Button,
  CircularProgress,
  IconButton,
  LinearProgress,
  Skeleton,
  Tab,
  Tabs,
  Tooltip,
  Typography,
} from '@mui/material';
import ArrowBackRoundedIcon from '@mui/icons-material/ArrowBackRounded';
import CalendarTodayOutlinedIcon from '@mui/icons-material/CalendarTodayOutlined';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import SettingsOutlinedIcon from '@mui/icons-material/SettingsOutlined';
import PhotoCameraOutlinedIcon from '@mui/icons-material/PhotoCameraOutlined';
import DeleteOutlineRoundedIcon from '@mui/icons-material/DeleteOutlineRounded';
import PersonOffRoundedIcon from '@mui/icons-material/PersonOffRounded';
import ArticleOutlinedIcon from '@mui/icons-material/ArticleOutlined';
import ErrorOutlineRoundedIcon from '@mui/icons-material/ErrorOutlineRounded';
import { userApi } from '../api/userApi';
import { useAuth } from '../context/AuthContext';
import { useComposer } from '../context/ComposerContext';
import { useToast } from '../context/ToastContext';
import { useInfiniteScroll } from '../hooks/useInfiniteScroll';
import { validateImageFiles } from '../utils/fileUtils';
import { formatCompactNumber, formatJoinedDate } from '../utils/formatUtils';
import { getErrorMessage } from '../utils/errorUtils';
import { UserAvatar } from '../components/common/UserAvatar';
import { EmptyState } from '../components/common/EmptyState';
import { PostCard } from '../components/post/PostCard';
import { PostCardSkeleton } from '../components/post/PostCardSkeleton';
import { EditProfileDialog } from '../components/profile/EditProfileDialog';
import { AccountSettingsDialog } from '../components/profile/AccountSettingsDialog';

const SORT_TABS = [
  { value: 'newest', label: 'Latest' },
  { value: 'popular', label: 'Most Liked' },
  { value: 'most_commented', label: 'Most Commented' },
];

export function ProfilePage() {
  const { username = '' } = useParams();
  const normalizedUsername = username.toLowerCase();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const toast = useToast();
  const { user: currentUser, updateCurrentUser } = useAuth();
  const { openCompose } = useComposer();

  const [sort, setSort] = useState('newest');
  const [editOpen, setEditOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [avatarProgress, setAvatarProgress] = useState(null);
  const [avatarBusy, setAvatarBusy] = useState(false);

  const fileInputRef = useRef(null);

  const profileQuery = useQuery({
    queryKey: ['user', normalizedUsername],
    queryFn: () => userApi.getPublicProfile(normalizedUsername),
    enabled: Boolean(normalizedUsername),
    staleTime: 30_000,
    retry: (failureCount, error) =>
      error?.response?.status === 404 ? false : failureCount < 2,
  });

  const postsQuery = useInfiniteQuery({
    queryKey: ['posts', 'user', normalizedUsername, sort],
    initialPageParam: undefined,
    queryFn: ({ pageParam }) =>
      userApi.getUserPosts({
        username: normalizedUsername,
        sort,
        cursor: pageParam,
        limit: 10,
      }),
    getNextPageParam: (lastPage) =>
      lastPage?.pagination?.hasMore ? lastPage.pagination.nextCursor : undefined,
    enabled: Boolean(profileQuery.data?.user),
    staleTime: 30_000,
  });

  const sentinelRef = useInfiniteScroll({
    hasNextPage: Boolean(postsQuery.hasNextPage),
    isFetchingNextPage: postsQuery.isFetchingNextPage,
    fetchNextPage: postsQuery.fetchNextPage,
  });

  const profile = profileQuery.data?.user;
  const isOwner = Boolean(currentUser && profile && currentUser.id === profile.id);
  const posts = postsQuery.data?.pages.flatMap((page) => page.posts || []) || [];

  const handleAvatarUpload = async (fileList) => {
    const { accepted, errors } = validateImageFiles(fileList, 0, 1);
    if (errors.length > 0) {
      toast.error(errors[0]);
      return;
    }
    if (accepted.length === 0) return;

    setAvatarBusy(true);
    setAvatarProgress(0);
    try {
      const data = await userApi.uploadAvatar(accepted[0], (pct) => setAvatarProgress(pct));
      if (data?.user) {
        updateCurrentUser(data.user);
        queryClient.invalidateQueries({ queryKey: ['user', normalizedUsername] });
        queryClient.invalidateQueries({ queryKey: ['posts'] });
        queryClient.invalidateQueries({ queryKey: ['users'] });
        toast.success('Profile photo updated');
      }
    } catch (err) {
      toast.error(getErrorMessage(err, 'Could not upload avatar.'));
    } finally {
      setAvatarBusy(false);
      setAvatarProgress(null);
    }
  };

  const handleRemoveAvatar = async () => {
    setAvatarBusy(true);
    try {
      const data = await userApi.deleteAvatar();
      if (data?.user) {
        updateCurrentUser(data.user);
        queryClient.invalidateQueries({ queryKey: ['user', normalizedUsername] });
        queryClient.invalidateQueries({ queryKey: ['posts'] });
        queryClient.invalidateQueries({ queryKey: ['users'] });
        toast.info('Profile photo removed');
      }
    } catch (err) {
      toast.error(getErrorMessage(err, 'Could not remove avatar.'));
    } finally {
      setAvatarBusy(false);
    }
  };

  if (profileQuery.isLoading) {
    return (
      <Box>
        <Box className="vp-card" sx={{ overflow: 'hidden', mb: 2.25 }}>
          <Skeleton variant="rectangular" height={148} />
          <Box sx={{ px: 3, pb: 3 }}>
            <Skeleton
              variant="circular"
              width={96}
              height={96}
              sx={{ mt: '-48px', border: '4px solid var(--vp-surface)' }}
            />
            <Skeleton width="38%" height={28} sx={{ mt: 1.5 }} />
            <Skeleton width="22%" height={18} />
            <Skeleton width="76%" height={18} sx={{ mt: 1.5 }} />
          </Box>
        </Box>
        <PostCardSkeleton />
      </Box>
    );
  }

  if (profileQuery.isError || !profile) {
    return (
      <Box sx={{ pt: 2 }}>
        <EmptyState
          icon={<PersonOffRoundedIcon sx={{ fontSize: 28 }} />}
          title="Profile not found"
          description={`We couldn't find an account with the username @${normalizedUsername}.`}
          action={
            <Button component={Link} to="/" variant="contained" color="primary">
              Back to feed
            </Button>
          }
        />
      </Box>
    );
  }

  return (
    <Box>
      {/* Top sticky back bar */}
      <header className="vp-page-header vp-page-header--plain">
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
          <IconButton
            size="small"
            onClick={() => (window.history.length > 1 ? navigate(-1) : navigate('/'))}
            aria-label="Go back"
            sx={{ color: 'var(--vp-text-primary)' }}
          >
            <ArrowBackRoundedIcon />
          </IconButton>
          <Box sx={{ minWidth: 0 }}>
            <Typography
              noWrap
              sx={{
                fontFamily: 'var(--vp-font-display)',
                fontWeight: 800,
                fontSize: '1.1rem',
                lineHeight: 1.2,
              }}
            >
              {profile.displayName || profile.username}
            </Typography>
            <Typography sx={{ fontSize: '0.78rem', color: 'var(--vp-text-tertiary)' }}>
              {formatCompactNumber(profile.postCount ?? 0)}{' '}
              {profile.postCount === 1 ? 'post' : 'posts'}
            </Typography>
          </Box>
        </Box>
      </header>

      {/* Profile hero card */}
      <Box className="vp-card vp-anim-fade-up" sx={{ overflow: 'hidden', mb: 2 }}>
        <Box
          sx={{
            height: { xs: 120, sm: 152 },
            background: 'var(--vp-cover-gradient)',
            borderBottom: '1px solid var(--vp-border)',
          }}
        />

        <Box sx={{ px: { xs: 2.25, sm: 3 }, pb: 2.75 }}>
          <Box
            sx={{
              display: 'flex',
              alignItems: 'flex-end',
              justifyContent: 'space-between',
              gap: 1.5,
              mt: { xs: '-42px', sm: '-48px' },
              mb: 1.75,
              flexWrap: 'wrap',
            }}
          >
            <Box sx={{ position: 'relative' }}>
              <UserAvatar
                user={profile}
                size={96}
                sx={{
                  border: '4px solid var(--vp-surface)',
                  boxShadow: 'var(--vp-shadow-sm)',
                }}
              />

              {isOwner && (
                <>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/gif"
                    hidden
                    onChange={(e) => {
                      if (e.target.files?.length) handleAvatarUpload(e.target.files);
                      e.target.value = '';
                    }}
                  />
                  <Tooltip title="Upload profile photo">
                    <IconButton
                      size="small"
                      disabled={avatarBusy}
                      aria-label="Upload profile photo"
                      onClick={() => fileInputRef.current?.click()}
                      sx={{
                        position: 'absolute',
                        right: 0,
                        bottom: 0,
                        width: 34,
                        height: 34,
                        backgroundColor: 'var(--vp-primary)',
                        color: '#fff',
                        border: '3px solid var(--vp-surface)',
                        '&:hover': { backgroundColor: 'var(--vp-primary-hover)' },
                      }}
                    >
                      <PhotoCameraOutlinedIcon sx={{ fontSize: 16 }} />
                    </IconButton>
                  </Tooltip>
                </>
              )}
            </Box>

            {isOwner && (
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, pb: 0.5 }}>
                {profile.avatar?.url && (
                  <Tooltip title="Remove profile photo">
                    <IconButton
                      size="small"
                      disabled={avatarBusy}
                      onClick={handleRemoveAvatar}
                      aria-label="Remove profile photo"
                      sx={{
                        border: '1px solid var(--vp-border-strong)',
                        color: 'var(--vp-text-tertiary)',
                        '&:hover': { color: 'var(--vp-danger)', borderColor: 'var(--vp-danger)' },
                      }}
                    >
                      <DeleteOutlineRoundedIcon fontSize="small" />
                    </IconButton>
                  </Tooltip>
                )}
                <Button
                  variant="outlined"
                  size="small"
                  startIcon={<EditOutlinedIcon fontSize="small" />}
                  onClick={() => setEditOpen(true)}
                  sx={{ borderColor: 'var(--vp-border-strong)', color: 'var(--vp-text-primary)' }}
                >
                  Edit profile
                </Button>
                <Tooltip title="Account & Security">
                  <IconButton
                    size="small"
                    aria-label="Account settings"
                    onClick={() => setSettingsOpen(true)}
                    sx={{
                      border: '1px solid var(--vp-border-strong)',
                      color: 'var(--vp-text-secondary)',
                    }}
                  >
                    <SettingsOutlinedIcon fontSize="small" />
                  </IconButton>
                </Tooltip>
              </Box>
            )}
          </Box>

          {avatarBusy && avatarProgress !== null && (
            <Box sx={{ mb: 1.5 }}>
              <Typography sx={{ fontSize: '0.76rem', color: 'var(--vp-primary)', fontWeight: 600, mb: 0.4 }}>
                Uploading photo… {avatarProgress}%
              </Typography>
              <LinearProgress
                variant={avatarProgress < 100 ? 'determinate' : 'indeterminate'}
                value={avatarProgress}
                sx={{ height: 5, borderRadius: 9999 }}
              />
            </Box>
          )}

          <Typography
            variant="h5"
            sx={{
              fontFamily: 'var(--vp-font-display)',
              fontWeight: 800,
              fontSize: '1.38rem',
              letterSpacing: '-0.025em',
              color: 'var(--vp-text-primary)',
            }}
          >
            {profile.displayName || profile.username}
          </Typography>
          <Typography sx={{ fontSize: '0.9rem', color: 'var(--vp-text-tertiary)', mb: profile.bio ? 1.5 : 1.25 }}>
            @{profile.username}
          </Typography>

          {profile.bio && (
            <Typography
              sx={{
                fontSize: '0.95rem',
                lineHeight: 1.56,
                color: 'var(--vp-text-primary)',
                whiteSpace: 'pre-wrap',
                overflowWrap: 'anywhere',
                mb: 1.75,
              }}
            >
              {profile.bio}
            </Typography>
          )}

          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2.5, flexWrap: 'wrap' }}>
            <Box sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.75, color: 'var(--vp-text-tertiary)', fontSize: '0.84rem' }}>
              <CalendarTodayOutlinedIcon sx={{ fontSize: 15 }} />
              <span>Joined {formatJoinedDate(profile.createdAt)}</span>
            </Box>
            <Box sx={{ fontSize: '0.88rem', color: 'var(--vp-text-secondary)' }}>
              <strong style={{ color: 'var(--vp-text-primary)', fontWeight: 700 }}>
                {formatCompactNumber(profile.postCount ?? 0)}
              </strong>{' '}
              {profile.postCount === 1 ? 'post' : 'posts'}
            </Box>
          </Box>
        </Box>

        <Tabs
          value={sort}
          onChange={(_e, next) => setSort(next)}
          sx={{
            px: { xs: 1.5, sm: 2.5 },
            borderTop: '1px solid var(--vp-divider)',
            '& .MuiTabs-indicator': {
              height: 3,
              borderRadius: '3px 3px 0 0',
              background: 'var(--vp-accent-gradient)',
            },
          }}
        >
          {SORT_TABS.map((tab) => (
            <Tab key={tab.value} value={tab.value} label={tab.label} />
          ))}
        </Tabs>
      </Box>

      {/* User's posts */}
      {postsQuery.isLoading ? (
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
          <PostCardSkeleton withImage />
          <PostCardSkeleton />
        </Box>
      ) : postsQuery.isError ? (
        <EmptyState
          compact
          icon={<ErrorOutlineRoundedIcon sx={{ fontSize: 24 }} />}
          title="Could not load posts"
          description={getErrorMessage(postsQuery.error, 'Please try again in a moment.')}
          action={
            <Button variant="contained" color="primary" onClick={() => postsQuery.refetch()}>
              Retry
            </Button>
          }
        />
      ) : posts.length === 0 ? (
        <EmptyState
          compact
          icon={<ArticleOutlinedIcon sx={{ fontSize: 24 }} />}
          title={isOwner ? "You haven't posted yet" : `@${profile.username} hasn't posted yet`}
          description={
            isOwner
              ? 'Share your first thought or photo with the VibePost community.'
              : 'Check back later for new updates.'
          }
          action={
            isOwner ? (
              <Button variant="contained" color="primary" onClick={openCompose}>
                Write a post
              </Button>
            ) : null
          }
        />
      ) : (
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
          {posts.map((post) => (
            <PostCard key={post.id} post={post} />
          ))}

          <Box ref={sentinelRef} sx={{ py: 2, textAlign: 'center' }}>
            {postsQuery.isFetchingNextPage ? (
              <CircularProgress size={22} sx={{ color: 'var(--vp-primary)' }} />
            ) : postsQuery.hasNextPage ? (
              <Button
                variant="outlined"
                onClick={() => postsQuery.fetchNextPage()}
                sx={{ borderColor: 'var(--vp-border-strong)', color: 'var(--vp-text-secondary)' }}
              >
                Load more posts
              </Button>
            ) : (
              <Typography variant="caption" sx={{ color: 'var(--vp-text-tertiary)' }}>
                No more posts
              </Typography>
            )}
          </Box>
        </Box>
      )}

      {isOwner && (
        <>
          <EditProfileDialog
            open={editOpen}
            onClose={() => setEditOpen(false)}
            onUsernameChanged={(newUsername) =>
              navigate(`/u/${encodeURIComponent(newUsername)}`, { replace: true })
            }
          />
          <AccountSettingsDialog
            open={settingsOpen}
            onClose={() => setSettingsOpen(false)}
          />
        </>
      )}
    </Box>
  );
}


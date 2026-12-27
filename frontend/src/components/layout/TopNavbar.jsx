import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  Box,
  Button,
  Divider,
  IconButton,
  InputAdornment,
  ListItemIcon,
  Menu,
  MenuItem,
  Skeleton,
  TextField,
  Tooltip,
  Typography,
  useMediaQuery,
} from '@mui/material';
import SearchRoundedIcon from '@mui/icons-material/SearchRounded';
import CloseRoundedIcon from '@mui/icons-material/CloseRounded';
import AddRoundedIcon from '@mui/icons-material/AddRounded';
import LightModeRoundedIcon from '@mui/icons-material/LightModeRounded';
import DarkModeRoundedIcon from '@mui/icons-material/DarkModeRounded';
import PersonOutlineRoundedIcon from '@mui/icons-material/PersonOutlineRounded';
import SettingsOutlinedIcon from '@mui/icons-material/SettingsOutlined';
import LogoutRoundedIcon from '@mui/icons-material/LogoutRounded';
import DevicesRoundedIcon from '@mui/icons-material/DevicesRounded';
import KeyboardArrowDownRoundedIcon from '@mui/icons-material/KeyboardArrowDownRounded';
import { postApi } from '../../api/postApi';
import { userApi } from '../../api/userApi';
import { useAuth } from '../../context/AuthContext';
import { useThemeMode } from '../../context/ThemeContext';
import { useComposer } from '../../context/ComposerContext';
import { useToast } from '../../context/ToastContext';
import { useDebouncedValue } from '../../hooks/useDebouncedValue';
import { BrandLogo } from '../common/BrandLogo';
import { UserAvatar } from '../common/UserAvatar';

export function TopNavbar({ onOpenSettings }) {
  const { user, isAuthenticated, logout, logoutAll } = useAuth();
  const { isDark, toggleMode } = useThemeMode();
  const { openCompose } = useComposer();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const isMobile = useMediaQuery('(max-width:767px)');

  const [searchValue, setSearchValue] = useState('');
  const [focused, setFocused] = useState(false);
  const [menuAnchor, setMenuAnchor] = useState(null);

  const searchInputRef = useRef(null);
  const blurTimerRef = useRef(null);
  const debouncedQuery = useDebouncedValue(searchValue.trim(), 280);

  // Global keyboard shortcut: "/" or Ctrl/Cmd+K focuses navbar search
  useEffect(() => {
    const handleKey = (e) => {
      const tag = document.activeElement?.tagName?.toLowerCase();
      const isTyping =
        tag === 'input' ||
        tag === 'textarea' ||
        document.activeElement?.isContentEditable;

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        searchInputRef.current?.focus();
      } else if (e.key === '/' && !isTyping) {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => {
      window.removeEventListener('keydown', handleKey);
      if (blurTimerRef.current) clearTimeout(blurTimerRef.current);
    };
  }, []);

  const healthQuery = useQuery({
    queryKey: ['health'],
    queryFn: () => postApi.health(),
    staleTime: 30_000,
    retry: 0,
    refetchInterval: 60_000,
  });

  const quickUsersQuery = useQuery({
    queryKey: ['users', 'nav-search', debouncedQuery],
    queryFn: () => userApi.searchUsers({ q: debouncedQuery, limit: 4 }),
    enabled: focused && debouncedQuery.length >= 2,
    staleTime: 30_000,
    retry: 0,
  });

  const quickPostsQuery = useQuery({
    queryKey: ['posts', 'nav-search', debouncedQuery],
    queryFn: () => postApi.listPosts({ q: debouncedQuery, sort: 'relevance', limit: 3 }),
    enabled: focused && debouncedQuery.length >= 2,
    staleTime: 30_000,
    retry: 0,
  });

  const isOnline = healthQuery.data?.status === 'ok';
  const showDropdown = focused && debouncedQuery.length >= 2;
  const quickUsers = quickUsersQuery.data?.users || [];
  const quickPosts = quickPostsQuery.data?.posts || [];
  const quickHasError = quickUsersQuery.isError && quickPostsQuery.isError;

  const handleSubmit = (e) => {
    e.preventDefault();
    const q = searchValue.trim();
    setFocused(false);
    searchInputRef.current?.blur();
    navigate(q ? `/explore?q=${encodeURIComponent(q)}` : '/explore');
  };

  const handleCompose = () => {
    if (!isAuthenticated) {
      navigate('/login', { state: { from: `${location.pathname}${location.search}` } });
      return;
    }
    openCompose();
  };

  const handleLogout = async () => {
    setMenuAnchor(null);
    await logout();
    toast.info('Signed out');
    navigate('/');
  };

  const handleLogoutAll = async () => {
    setMenuAnchor(null);
    try {
      await logoutAll();
      toast.info('Signed out from all devices');
      navigate('/');
    } catch {
      toast.error('Could not revoke all sessions.');
    }
  };

  return (
    <header className="vp-navbar" role="banner">
      <div className="vp-navbar-inner">
        {/* Left: subtle brand mark */}
        <Box sx={{ display: 'flex', alignItems: 'center', minWidth: 0 }}>
          <Link to="/" aria-label="VibePost Home" style={{ display: 'inline-flex', alignItems: 'center' }}>
            <BrandLogo size={28} wordmarkClassName="" />
          </Link>
        </Box>

        {/* Center: Global navbar search (desktop & tablet) */}
        <Box className="vp-navbar-search-wrap" component="form" onSubmit={handleSubmit}>
          <TextField
            fullWidth
            size="small"
            inputRef={searchInputRef}
            placeholder="Search posts, people, or topics…"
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
              if (e.key === 'Escape') {
                setFocused(false);
                searchInputRef.current?.blur();
              }
            }}
            inputProps={{ 'aria-label': 'Search posts, people, or topics' }}
            slotProps={{
              input: {
                sx: {
                  height: 38,
                  borderRadius: '9px',
                  fontSize: '0.865rem',
                  pr: 1,
                },
                startAdornment: (
                  <InputAdornment position="start">
                    <SearchRoundedIcon sx={{ fontSize: 18, color: 'var(--vp-text-tertiary)' }} />
                  </InputAdornment>
                ),
                endAdornment: searchValue ? (
                  <InputAdornment position="end">
                    <IconButton
                      size="small"
                      aria-label="Clear search"
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => setSearchValue('')}
                      sx={{ p: 0.35 }}
                    >
                      <CloseRoundedIcon sx={{ fontSize: 15 }} />
                    </IconButton>
                  </InputAdornment>
                ) : (
                  <InputAdornment position="end" sx={{ display: { xs: 'none', sm: 'flex' } }}>
                    <span className="vp-kbd">/</span>
                  </InputAdornment>
                ),
              },
            }}
          />

          {showDropdown && (
            <Box
              className="vp-card vp-anim-scale-in"
              sx={{
                position: 'absolute',
                top: 'calc(100% + 6px)',
                left: 0,
                right: 0,
                zIndex: 60,
                boxShadow: 'var(--vp-shadow-lg)',
                overflow: 'hidden',
                maxHeight: 380,
                overflowY: 'auto',
              }}
            >
              {quickUsersQuery.isLoading || quickPostsQuery.isLoading ? (
                <Box sx={{ p: 1.75, display: 'flex', flexDirection: 'column', gap: 1 }}>
                  <Skeleton height={30} />
                  <Skeleton height={30} />
                </Box>
              ) : quickHasError ? (
                <Box sx={{ p: 2, textAlign: 'center' }}>
                  <Typography variant="body2" sx={{ color: 'var(--vp-text-tertiary)', fontSize: '0.84rem' }}>
                    Search is temporarily unavailable — API offline.
                  </Typography>
                </Box>
              ) : quickUsers.length === 0 && quickPosts.length === 0 ? (
                <Box sx={{ p: 2, textAlign: 'center' }}>
                  <Typography variant="body2" sx={{ color: 'var(--vp-text-tertiary)', fontSize: '0.84rem' }}>
                    No matches for &ldquo;{debouncedQuery}&rdquo;. Press Enter to explore.
                  </Typography>
                </Box>
              ) : (
                <Box sx={{ py: 0.75 }}>
                  {quickUsers.length > 0 && (
                    <Box sx={{ px: 0.75 }}>
                      <Typography
                        sx={{
                          px: 1.25,
                          py: 0.45,
                          fontSize: '0.68rem',
                          fontWeight: 700,
                          textTransform: 'uppercase',
                          letterSpacing: '0.07em',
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
                          onClick={() => setFocused(false)}
                          sx={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: 1.15,
                            px: 1.25,
                            py: 0.75,
                            borderRadius: '8px',
                            '&:hover': { backgroundColor: 'var(--vp-surface-hover)' },
                          }}
                        >
                          <UserAvatar user={person} size={28} />
                          <Box sx={{ minWidth: 0 }}>
                            <Typography noWrap sx={{ fontSize: '0.84rem', fontWeight: 600 }}>
                              {person.displayName || person.username}
                            </Typography>
                            <Typography noWrap sx={{ fontSize: '0.74rem', color: 'var(--vp-text-tertiary)' }}>
                              @{person.username}
                            </Typography>
                          </Box>
                        </Box>
                      ))}
                    </Box>
                  )}

                  {quickPosts.length > 0 && (
                    <Box sx={{ px: 0.75, mt: quickUsers.length > 0 ? 0.75 : 0 }}>
                      <Typography
                        sx={{
                          px: 1.25,
                          py: 0.45,
                          fontSize: '0.68rem',
                          fontWeight: 700,
                          textTransform: 'uppercase',
                          letterSpacing: '0.07em',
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
                          onClick={() => setFocused(false)}
                          sx={{
                            display: 'block',
                            px: 1.25,
                            py: 0.75,
                            borderRadius: '8px',
                            '&:hover': { backgroundColor: 'var(--vp-surface-hover)' },
                          }}
                        >
                          <Typography sx={{ fontSize: '0.73rem', fontWeight: 600, color: 'var(--vp-text-tertiary)' }}>
                            @{post.author.username}
                          </Typography>
                          <Typography noWrap sx={{ fontSize: '0.84rem', color: 'var(--vp-text-primary)' }}>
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
                      mt: 0.5,
                      py: 0.95,
                      px: 2,
                      textAlign: 'left',
                      background: 'transparent',
                      color: 'var(--vp-primary)',
                      fontSize: '0.82rem',
                      fontWeight: 600,
                      cursor: 'pointer',
                      '&:hover': { backgroundColor: 'var(--vp-primary-soft)' },
                    }}
                  >
                    View all results for &ldquo;{debouncedQuery}&rdquo;
                  </Box>
                </Box>
              )}
            </Box>
          )}
        </Box>

        {/* Right: compact dashboard actions */}
        <Box className="vp-navbar-actions">
          {/* Mobile search shortcut */}
          {isMobile && (
            <IconButton
              size="small"
              aria-label="Search and explore"
              onClick={() => navigate('/explore')}
              sx={{ color: 'var(--vp-text-secondary)' }}
            >
              <SearchRoundedIcon fontSize="small" />
            </IconButton>
          )}

          {/* Subtle API health pill (desktop/tablet) */}
          <Tooltip
            title={
              healthQuery.isLoading
                ? 'Checking API connection…'
                : isOnline
                  ? `API connected · Database ${healthQuery.data?.database?.status || 'connected'}`
                  : 'API server unreachable — check backend status'
            }
          >
            <Box
              sx={{
                display: { xs: 'none', md: 'inline-flex' },
                alignItems: 'center',
                gap: 0.75,
                px: 1.15,
                py: 0.45,
                borderRadius: '9999px',
                border: '1px solid var(--vp-border)',
                backgroundColor: 'var(--vp-surface-muted)',
                fontSize: '0.73rem',
                fontWeight: 600,
                color: 'var(--vp-text-secondary)',
                userSelect: 'none',
              }}
            >
              <Box
                sx={{
                  width: 7,
                  height: 7,
                  borderRadius: '50%',
                  backgroundColor: healthQuery.isLoading
                    ? 'var(--vp-text-tertiary)'
                    : isOnline
                      ? 'var(--vp-success)'
                      : 'var(--vp-danger)',
                }}
              />
              <span>{healthQuery.isLoading ? 'Checking' : isOnline ? 'Online' : 'Offline'}</span>
            </Box>
          </Tooltip>

          {/* Theme toggle */}
          <Tooltip title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}>
            <IconButton
              size="small"
              onClick={toggleMode}
              aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
              sx={{
                width: 34,
                height: 34,
                borderRadius: '8px',
                border: '1px solid var(--vp-border)',
                color: 'var(--vp-text-secondary)',
                '&:hover': {
                  color: 'var(--vp-text-primary)',
                  backgroundColor: 'var(--vp-surface-hover)',
                },
              }}
            >
              {isDark ? <LightModeRoundedIcon sx={{ fontSize: 18 }} /> : <DarkModeRoundedIcon sx={{ fontSize: 18 }} />}
            </IconButton>
          </Tooltip>

          {/* New post CTA (signed-in desktop/tablet) */}
          {isAuthenticated && (
            <Button
              variant="contained"
              color="primary"
              size="small"
              onClick={handleCompose}
              startIcon={<AddRoundedIcon sx={{ fontSize: 17 }} />}
              sx={{
                display: { xs: 'none', sm: 'inline-flex' },
                height: 34,
                px: 1.5,
                fontSize: '0.82rem',
              }}
            >
              New Post
            </Button>
          )}

          {/* Account menu or auth links */}
          {isAuthenticated && user ? (
            <>
              <Box
                component="button"
                type="button"
                onClick={(e) => setMenuAnchor(e.currentTarget)}
                aria-label="Open account menu"
                sx={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 0.75,
                  border: '1px solid var(--vp-border)',
                  borderRadius: '9px',
                  backgroundColor: 'var(--vp-surface)',
                  p: '3px 8px 3px 3px',
                  cursor: 'pointer',
                  color: 'var(--vp-text-primary)',
                  transition: 'border-color 0.15s ease, background-color 0.15s ease',
                  '&:hover': {
                    borderColor: 'var(--vp-border-strong)',
                    backgroundColor: 'var(--vp-surface-hover)',
                  },
                }}
              >
                <UserAvatar user={user} size={26} />
                <Typography
                  noWrap
                  sx={{
                    display: { xs: 'none', md: 'block' },
                    maxWidth: 108,
                    fontSize: '0.82rem',
                    fontWeight: 600,
                  }}
                >
                  {user.username}
                </Typography>
                <KeyboardArrowDownRoundedIcon
                  sx={{ fontSize: 16, color: 'var(--vp-text-tertiary)', display: { xs: 'none', sm: 'block' } }}
                />
              </Box>

              <Menu
                anchorEl={menuAnchor}
                open={Boolean(menuAnchor)}
                onClose={() => setMenuAnchor(null)}
                anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
                transformOrigin={{ vertical: 'top', horizontal: 'right' }}
              >
                <Box sx={{ px: 1.75, py: 1 }}>
                  <Typography noWrap sx={{ fontSize: '0.86rem', fontWeight: 700 }}>
                    {user.displayName || user.username}
                  </Typography>
                  <Typography noWrap sx={{ fontSize: '0.76rem', color: 'var(--vp-text-tertiary)' }}>
                    @{user.username}
                  </Typography>
                </Box>
                <Divider sx={{ my: 0.5 }} />
                <MenuItem
                  onClick={() => {
                    setMenuAnchor(null);
                    navigate(`/u/${encodeURIComponent(user.username)}`);
                  }}
                >
                  <ListItemIcon sx={{ minWidth: 26 }}>
                    <PersonOutlineRoundedIcon fontSize="small" />
                  </ListItemIcon>
                  View profile
                </MenuItem>
                {onOpenSettings && (
                  <MenuItem
                    onClick={() => {
                      setMenuAnchor(null);
                      onOpenSettings();
                    }}
                  >
                    <ListItemIcon sx={{ minWidth: 26 }}>
                      <SettingsOutlinedIcon fontSize="small" />
                    </ListItemIcon>
                    Account settings
                  </MenuItem>
                )}
                <Divider sx={{ my: 0.5 }} />
                <MenuItem onClick={handleLogout}>
                  <ListItemIcon sx={{ minWidth: 26 }}>
                    <LogoutRoundedIcon fontSize="small" />
                  </ListItemIcon>
                  Sign out
                </MenuItem>
                <MenuItem onClick={handleLogoutAll} sx={{ color: 'var(--vp-danger)' }}>
                  <ListItemIcon sx={{ minWidth: 26, color: 'inherit' }}>
                    <DevicesRoundedIcon fontSize="small" />
                  </ListItemIcon>
                  Sign out all devices
                </MenuItem>
              </Menu>
            </>
          ) : (
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75 }}>
              <Button
                component={Link}
                to="/login"
                size="small"
                color="inherit"
                sx={{
                  display: { xs: 'none', sm: 'inline-flex' },
                  height: 34,
                  color: 'var(--vp-text-secondary)',
                  '&:hover': { color: 'var(--vp-text-primary)', backgroundColor: 'var(--vp-surface-hover)' },
                }}
              >
                Sign in
              </Button>
              <Button
                component={Link}
                to="/signup"
                variant="contained"
                color="primary"
                size="small"
                sx={{ height: 34, px: 1.6, fontSize: '0.82rem' }}
              >
                Sign up
              </Button>
            </Box>
          )}
        </Box>
      </div>
    </header>
  );
}

import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  Box,
  Button,
  Divider,
  Tooltip,
  Typography,
  useMediaQuery,
} from '@mui/material';
import HomeRoundedIcon from '@mui/icons-material/HomeRounded';
import HomeOutlinedIcon from '@mui/icons-material/HomeOutlined';
import ExploreRoundedIcon from '@mui/icons-material/ExploreRounded';
import ExploreOutlinedIcon from '@mui/icons-material/ExploreOutlined';
import PersonRoundedIcon from '@mui/icons-material/PersonRounded';
import PersonOutlineRoundedIcon from '@mui/icons-material/PersonOutlineRounded';
import TrendingUpRoundedIcon from '@mui/icons-material/TrendingUpRounded';
import GroupsOutlinedIcon from '@mui/icons-material/GroupsOutlined';
import SettingsOutlinedIcon from '@mui/icons-material/SettingsOutlined';
import AddRoundedIcon from '@mui/icons-material/AddRounded';
import LightModeOutlinedIcon from '@mui/icons-material/LightModeOutlined';
import DarkModeOutlinedIcon from '@mui/icons-material/DarkModeOutlined';
import { UserAvatar } from '../common/UserAvatar';
import { useAuth } from '../../context/AuthContext';
import { useThemeMode } from '../../context/ThemeContext';
import { useComposer } from '../../context/ComposerContext';

export function LeftSidebar({ onOpenSettings }) {
  const { user, isAuthenticated } = useAuth();
  const { isDark, toggleMode } = useThemeMode();
  const { openCompose } = useComposer();
  const location = useLocation();
  const navigate = useNavigate();
  const isCompactRail = useMediaQuery('(max-width:1199px)');

  const isHomeActive = location.pathname === '/';
  const isPopularActive =
    location.pathname.startsWith('/explore') && location.search.includes('sort=popular');
  const isPeopleActive =
    location.pathname.startsWith('/explore') && location.search.includes('tab=people');
  const isExploreActive =
    location.pathname.startsWith('/explore') && !isPopularActive && !isPeopleActive;
  const isProfileActive =
    isAuthenticated &&
    user?.username &&
    (location.pathname === `/u/${user.username}` || location.pathname === '/profile');

  const handleCompose = () => {
    if (!isAuthenticated) {
      navigate('/login', { state: { from: `${location.pathname}${location.search}` } });
      return;
    }
    openCompose();
  };

  return (
    <aside className="vp-left-rail" aria-label="Sidebar navigation">
      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2.25, width: '100%' }}>
        {/* Workspace section */}
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.35, alignItems: isCompactRail ? 'center' : 'stretch' }}>
          <div className="vp-sidebar-section-label">Workspace</div>

          <Tooltip title="Feed" placement="right" arrow disableHoverListener={!isCompactRail}>
            <Link to="/" className={`vp-nav-item${isHomeActive ? ' is-active' : ''}`}>
              {isHomeActive ? <HomeRoundedIcon /> : <HomeOutlinedIcon />}
              <span className="vp-nav-label">Feed</span>
            </Link>
          </Tooltip>

          <Tooltip title="Explore" placement="right" arrow disableHoverListener={!isCompactRail}>
            <Link to="/explore" className={`vp-nav-item${isExploreActive ? ' is-active' : ''}`}>
              {isExploreActive ? <ExploreRoundedIcon /> : <ExploreOutlinedIcon />}
              <span className="vp-nav-label">Explore</span>
            </Link>
          </Tooltip>

          <Tooltip title="Popular Posts" placement="right" arrow disableHoverListener={!isCompactRail}>
            <Link
              to="/explore?sort=popular"
              className={`vp-nav-item${isPopularActive ? ' is-active' : ''}`}
            >
              <TrendingUpRoundedIcon />
              <span className="vp-nav-label">Popular</span>
            </Link>
          </Tooltip>

          <Tooltip title="Members" placement="right" arrow disableHoverListener={!isCompactRail}>
            <Link
              to="/explore?tab=people"
              className={`vp-nav-item${isPeopleActive ? ' is-active' : ''}`}
            >
              <GroupsOutlinedIcon />
              <span className="vp-nav-label">People</span>
            </Link>
          </Tooltip>
        </Box>

        {/* Account section */}
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.35, alignItems: isCompactRail ? 'center' : 'stretch' }}>
          <div className="vp-sidebar-section-label">Account</div>

          {isAuthenticated && user && (
            <>
              <Tooltip title="Profile" placement="right" arrow disableHoverListener={!isCompactRail}>
                <Link
                  to={`/u/${encodeURIComponent(user.username)}`}
                  className={`vp-nav-item${isProfileActive ? ' is-active' : ''}`}
                >
                  {isProfileActive ? <PersonRoundedIcon /> : <PersonOutlineRoundedIcon />}
                  <span className="vp-nav-label">Profile</span>
                </Link>
              </Tooltip>

              {onOpenSettings && (
                <Tooltip title="Settings" placement="right" arrow disableHoverListener={!isCompactRail}>
                  <button type="button" onClick={onOpenSettings} className="vp-nav-item">
                    <SettingsOutlinedIcon />
                    <span className="vp-nav-label">Settings</span>
                  </button>
                </Tooltip>
              )}
            </>
          )}

          <Tooltip title="New Post" placement="right" arrow disableHoverListener={!isCompactRail}>
            <button type="button" onClick={handleCompose} className="vp-nav-item">
              <AddRoundedIcon />
              <span className="vp-nav-label">Create Post</span>
            </button>
          </Tooltip>

          <Tooltip
            title={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
            placement="right"
            arrow
            disableHoverListener={!isCompactRail}
          >
            <button type="button" onClick={toggleMode} className="vp-nav-item">
              {isDark ? <LightModeOutlinedIcon /> : <DarkModeOutlinedIcon />}
              <span className="vp-nav-label">{isDark ? 'Light Theme' : 'Dark Theme'}</span>
            </button>
          </Tooltip>
        </Box>
      </Box>

      {/* Bottom compact user / guest summary */}
      <Box sx={{ width: '100%', pt: 2 }}>
        <Divider sx={{ mb: 1.5 }} />

        {isAuthenticated && user ? (
          <Box
            component={Link}
            to={`/u/${encodeURIComponent(user.username)}`}
            sx={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: isCompactRail ? 'center' : 'flex-start',
              gap: 1.15,
              p: isCompactRail ? 0.5 : 1,
              borderRadius: '10px',
              border: '1px solid transparent',
              transition: 'background-color 0.15s ease, border-color 0.15s ease',
              '&:hover': {
                backgroundColor: 'var(--vp-surface-hover)',
                borderColor: 'var(--vp-border)',
              },
            }}
          >
            <UserAvatar user={user} size={34} />
            <Box className="vp-rail-user-text" sx={{ minWidth: 0, flex: 1 }}>
              <Typography
                noWrap
                sx={{
                  fontSize: '0.84rem',
                  fontWeight: 600,
                  color: 'var(--vp-text-primary)',
                  lineHeight: 1.25,
                }}
              >
                {user.displayName || user.username}
              </Typography>
              <Typography
                noWrap
                sx={{
                  fontSize: '0.75rem',
                  color: 'var(--vp-text-tertiary)',
                  lineHeight: 1.25,
                }}
              >
                @{user.username}
              </Typography>
            </Box>
          </Box>
        ) : (
          <Box
            className="vp-desktop-only"
            sx={{
              p: 1.5,
              borderRadius: '10px',
              backgroundColor: 'var(--vp-surface-muted)',
              border: '1px solid var(--vp-border)',
            }}
          >
            <Typography sx={{ fontSize: '0.83rem', fontWeight: 600, mb: 0.4 }}>
              Join VibePost
            </Typography>
            <Typography sx={{ fontSize: '0.76rem', color: 'var(--vp-text-tertiary)', lineHeight: 1.45, mb: 1.25 }}>
              Sign in to post updates, upload photos, like, and reply.
            </Typography>
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.75 }}>
              <Button component={Link} to="/signup" variant="contained" color="primary" size="small" fullWidth>
                Create account
              </Button>
              <Button
                component={Link}
                to="/login"
                variant="outlined"
                size="small"
                fullWidth
                sx={{
                  borderColor: 'var(--vp-border-strong)',
                  color: 'var(--vp-text-primary)',
                  backgroundColor: 'var(--vp-surface)',
                }}
              >
                Sign in
              </Button>
            </Box>
          </Box>
        )}
      </Box>
    </aside>
  );
}

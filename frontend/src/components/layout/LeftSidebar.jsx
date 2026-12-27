import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  Box,
  Button,
  Divider,
  IconButton,
  ListItemIcon,
  Menu,
  MenuItem,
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
import EditRoundedIcon from '@mui/icons-material/EditRounded';
import LightModeRoundedIcon from '@mui/icons-material/LightModeRounded';
import DarkModeRoundedIcon from '@mui/icons-material/DarkModeRounded';
import MoreHorizRoundedIcon from '@mui/icons-material/MoreHorizRounded';
import LogoutRoundedIcon from '@mui/icons-material/LogoutRounded';
import DevicesRoundedIcon from '@mui/icons-material/DevicesRounded';
import LoginRoundedIcon from '@mui/icons-material/LoginRounded';
import { BrandLogo } from '../common/BrandLogo';
import { UserAvatar } from '../common/UserAvatar';
import { useAuth } from '../../context/AuthContext';
import { useThemeMode } from '../../context/ThemeContext';
import { useComposer } from '../../context/ComposerContext';
import { useToast } from '../../context/ToastContext';

export function LeftSidebar() {
  const { user, isAuthenticated, logout, logoutAll } = useAuth();
  const { isDark, toggleMode } = useThemeMode();
  const { openCompose } = useComposer();
  const toast = useToast();
  const location = useLocation();
  const navigate = useNavigate();
  const isCompactRail = useMediaQuery('(max-width:1199px)');
  const [menuAnchor, setMenuAnchor] = useState(null);

  const isHomeActive = location.pathname === '/';
  const isExploreActive = location.pathname.startsWith('/explore');
  const isProfileActive =
    isAuthenticated &&
    user?.username &&
    (location.pathname === `/u/${user.username}` || location.pathname === '/profile');

  const handleCompose = () => {
    if (!isAuthenticated) {
      navigate('/login', { state: { from: location.pathname } });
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
      toast.error('Could not revoke all sessions. Please try again.');
    }
  };

  return (
    <aside className="vp-left-rail" aria-label="Primary navigation">
      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2.25, width: '100%', alignItems: isCompactRail ? 'center' : 'stretch' }}>
        <Box
          component={Link}
          to="/"
          sx={{
            display: 'inline-flex',
            alignItems: 'center',
            px: isCompactRail ? 0 : 1.5,
            py: 0.75,
            borderRadius: '14px',
            width: 'fit-content',
          }}
        >
          <BrandLogo size={36} />
        </Box>

        <Box
          component="nav"
          sx={{
            display: 'flex',
            flexDirection: 'column',
            gap: 0.6,
            width: '100%',
            alignItems: isCompactRail ? 'center' : 'stretch',
          }}
        >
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

          {isAuthenticated && user && (
            <Tooltip title="Profile" placement="right" arrow disableHoverListener={!isCompactRail}>
              <Link
                to={`/u/${encodeURIComponent(user.username)}`}
                className={`vp-nav-item${isProfileActive ? ' is-active' : ''}`}
              >
                {isProfileActive ? <PersonRoundedIcon /> : <PersonOutlineRoundedIcon />}
                <span className="vp-nav-label">Profile</span>
              </Link>
            </Tooltip>
          )}

          <Tooltip
            title={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
            placement="right"
            arrow
            disableHoverListener={!isCompactRail}
          >
            <button type="button" onClick={toggleMode} className="vp-nav-item">
              {isDark ? <LightModeRoundedIcon /> : <DarkModeRoundedIcon />}
              <span className="vp-nav-label">{isDark ? 'Light mode' : 'Dark mode'}</span>
            </button>
          </Tooltip>
        </Box>

        <Tooltip title="Create post" placement="right" arrow disableHoverListener={!isCompactRail}>
          <Button
            variant="contained"
            color="primary"
            onClick={handleCompose}
            aria-label="Create new post"
            sx={{
              mt: 0.5,
              py: isCompactRail ? 0 : 1.35,
              px: isCompactRail ? 0 : 2.5,
              minWidth: isCompactRail ? 48 : '100%',
              width: isCompactRail ? 48 : '100%',
              height: isCompactRail ? 48 : 'auto',
              fontSize: '0.96rem',
              fontWeight: 700,
              gap: 1,
            }}
          >
            <EditRoundedIcon sx={{ fontSize: 20 }} />
            <span className="vp-compose-label">New Post</span>
          </Button>
        </Tooltip>
      </Box>

      {/* Bottom account card or sign-in card */}
      <Box sx={{ width: '100%', mt: 2, display: 'flex', flexDirection: 'column', alignItems: isCompactRail ? 'center' : 'stretch' }}>
        {isAuthenticated && user ? (
          <>
            <Box
              onClick={(e) => setMenuAnchor(e.currentTarget)}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  setMenuAnchor(e.currentTarget);
                }
              }}
              aria-label="Account menu"
              sx={{
                display: 'flex',
                alignItems: 'center',
                gap: 1.25,
                p: isCompactRail ? 0.5 : 1.1,
                borderRadius: '9999px',
                cursor: 'pointer',
                transition: 'background-color 0.18s ease',
                border: '1px solid transparent',
                '&:hover': {
                  backgroundColor: 'var(--vp-surface)',
                  borderColor: 'var(--vp-border)',
                },
              }}
            >
              <UserAvatar user={user} size={40} />
              <Box className="vp-rail-user-text" sx={{ minWidth: 0, flex: 1 }}>
                <Typography
                  noWrap
                  sx={{
                    fontFamily: 'var(--vp-font-display)',
                    fontWeight: 700,
                    fontSize: '0.9rem',
                    color: 'var(--vp-text-primary)',
                    lineHeight: 1.25,
                  }}
                >
                  {user.displayName || user.username}
                </Typography>
                <Typography
                  noWrap
                  sx={{
                    fontSize: '0.8rem',
                    color: 'var(--vp-text-tertiary)',
                    lineHeight: 1.25,
                  }}
                >
                  @{user.username}
                </Typography>
              </Box>
              <MoreHorizRoundedIcon
                className="vp-rail-user-text"
                sx={{ color: 'var(--vp-text-tertiary)', fontSize: 20 }}
              />
            </Box>

            <Menu
              anchorEl={menuAnchor}
              open={Boolean(menuAnchor)}
              onClose={() => setMenuAnchor(null)}
              anchorOrigin={{ vertical: 'top', horizontal: 'left' }}
              transformOrigin={{ vertical: 'bottom', horizontal: 'left' }}
            >
              <MenuItem
                onClick={() => {
                  setMenuAnchor(null);
                  navigate(`/u/${encodeURIComponent(user.username)}`);
                }}
              >
                <ListItemIcon sx={{ minWidth: 28 }}>
                  <PersonOutlineRoundedIcon fontSize="small" />
                </ListItemIcon>
                View profile
              </MenuItem>
              <Divider sx={{ my: 0.5 }} />
              <MenuItem onClick={handleLogout}>
                <ListItemIcon sx={{ minWidth: 28 }}>
                  <LogoutRoundedIcon fontSize="small" />
                </ListItemIcon>
                Log out @{user.username}
              </MenuItem>
              <MenuItem onClick={handleLogoutAll} sx={{ color: 'var(--vp-danger)' }}>
                <ListItemIcon sx={{ minWidth: 28, color: 'inherit' }}>
                  <DevicesRoundedIcon fontSize="small" />
                </ListItemIcon>
                Log out all devices
              </MenuItem>
            </Menu>
          </>
        ) : (
          <Box
            className="vp-desktop-only vp-card"
            sx={{ p: 2.25, display: 'flex', flexDirection: 'column', gap: 1.25 }}
          >
            <Typography
              sx={{
                fontFamily: 'var(--vp-font-display)',
                fontWeight: 700,
                fontSize: '0.96rem',
                color: 'var(--vp-text-primary)',
              }}
            >
              Join the vibe
            </Typography>
            <Typography variant="body2" sx={{ color: 'var(--vp-text-tertiary)', fontSize: '0.84rem', lineHeight: 1.5 }}>
              Share photos, join threads, and connect with creators in real time.
            </Typography>
            <Button
              component={Link}
              to="/signup"
              variant="contained"
              color="primary"
              fullWidth
              sx={{ py: 0.95 }}
            >
              Create account
            </Button>
            <Button
              component={Link}
              to="/login"
              variant="outlined"
              fullWidth
              sx={{
                py: 0.85,
                borderColor: 'var(--vp-border-strong)',
                color: 'var(--vp-text-primary)',
              }}
            >
              Sign in
            </Button>
          </Box>
        )}

        {!isAuthenticated && isCompactRail && (
          <Box sx={{ display: 'flex', justifyContent: 'center' }}>
            <Tooltip title="Sign in" placement="right" arrow>
              <IconButton
                component={Link}
                to="/login"
                aria-label="Sign in"
                sx={{
                  width: 46,
                  height: 46,
                  border: '1px solid var(--vp-border-strong)',
                  backgroundColor: 'var(--vp-surface)',
                  color: 'var(--vp-text-primary)',
                }}
              >
                <LoginRoundedIcon />
              </IconButton>
            </Tooltip>
          </Box>
        )}
      </Box>
    </aside>
  );
}

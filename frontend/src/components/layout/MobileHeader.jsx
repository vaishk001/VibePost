import { Link, useNavigate } from 'react-router-dom';
import { Box, Button, IconButton } from '@mui/material';
import SearchRoundedIcon from '@mui/icons-material/SearchRounded';
import LightModeRoundedIcon from '@mui/icons-material/LightModeRounded';
import DarkModeRoundedIcon from '@mui/icons-material/DarkModeRounded';
import { BrandLogo } from '../common/BrandLogo';
import { UserAvatar } from '../common/UserAvatar';
import { useAuth } from '../../context/AuthContext';
import { useThemeMode } from '../../context/ThemeContext';

export function MobileHeader() {
  const { user, isAuthenticated } = useAuth();
  const { isDark, toggleMode } = useThemeMode();
  const navigate = useNavigate();

  return (
    <header className="vp-mobile-header">
      <Link to="/" aria-label="VibePost Home">
        <BrandLogo size={30} wordmarkClassName="" />
      </Link>

      <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75 }}>
        <IconButton
          size="small"
          aria-label="Search and explore"
          onClick={() => navigate('/explore')}
          sx={{ color: 'var(--vp-text-secondary)' }}
        >
          <SearchRoundedIcon />
        </IconButton>
        <IconButton
          size="small"
          aria-label={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
          onClick={toggleMode}
          sx={{ color: 'var(--vp-text-secondary)' }}
        >
          {isDark ? <LightModeRoundedIcon fontSize="small" /> : <DarkModeRoundedIcon fontSize="small" />}
        </IconButton>
        {isAuthenticated && user ? (
          <IconButton
            size="small"
            onClick={() => navigate(`/u/${encodeURIComponent(user.username)}`)}
            aria-label="Your profile"
            sx={{ p: 0.25 }}
          >
            <UserAvatar user={user} size={32} />
          </IconButton>
        ) : (
          <Button
            component={Link}
            to="/login"
            size="small"
            variant="contained"
            color="primary"
            sx={{ px: 1.6, py: 0.5, fontSize: '0.8rem' }}
          >
            Sign in
          </Button>
        )}
      </Box>
    </header>
  );
}


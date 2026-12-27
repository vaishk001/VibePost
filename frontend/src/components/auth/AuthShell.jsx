import { Link } from 'react-router-dom';
import { Box, IconButton, Typography, useMediaQuery } from '@mui/material';
import LightModeOutlinedIcon from '@mui/icons-material/LightModeOutlined';
import DarkModeOutlinedIcon from '@mui/icons-material/DarkModeOutlined';
import BoltRoundedIcon from '@mui/icons-material/BoltRounded';
import PhotoLibraryOutlinedIcon from '@mui/icons-material/PhotoLibraryOutlined';
import ForumOutlinedIcon from '@mui/icons-material/ForumOutlined';
import { BrandLogo } from '../common/BrandLogo';
import { useThemeMode } from '../../context/ThemeContext';

const HIGHLIGHTS = [
  {
    icon: <BoltRoundedIcon sx={{ fontSize: 18 }} />,
    title: 'Instant interactions',
    text: 'Likes and comments reflect immediately with automatic rollback on failure.',
  },
  {
    icon: <PhotoLibraryOutlinedIcon sx={{ fontSize: 18 }} />,
    title: 'Photo & text posts',
    text: 'Share text, up to four images, or both with live previews and a lightbox viewer.',
  },
  {
    icon: <ForumOutlinedIcon sx={{ fontSize: 18 }} />,
    title: 'Quiet, focused feed',
    text: 'Search, sort, and browse real conversations without visual clutter.',
  },
];

export function AuthShell({ children }) {
  const { isDark, toggleMode } = useThemeMode();
  const isStacked = useMediaQuery('(max-width:959px)');

  return (
    <div className="vp-auth-shell">
      {/* Subtle editorial left panel */}
      <div className="vp-auth-showcase">
        <Box>
          <Link to="/" aria-label="Back to VibePost feed">
            <BrandLogo size={32} wordmarkClassName="" />
          </Link>
        </Box>

        <Box sx={{ maxWidth: 430, my: 'auto', py: 5 }}>
          <Typography
            variant="h3"
            sx={{
              fontFamily: 'var(--vp-font-display)',
              fontWeight: 700,
              fontSize: { lg: '2.15rem', xl: '2.35rem' },
              lineHeight: 1.18,
              letterSpacing: '-0.028em',
              color: 'var(--vp-text-primary)',
              mb: 1.75,
            }}
          >
            A calmer space for everyday conversation.
          </Typography>
          <Typography
            sx={{
              color: 'var(--vp-text-secondary)',
              fontSize: '0.96rem',
              lineHeight: 1.6,
              mb: 4,
            }}
          >
            Publish updates, share photos, and connect with community members in a clean social workspace.
          </Typography>

          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
            {HIGHLIGHTS.map((item) => (
              <Box
                key={item.title}
                sx={{
                  display: 'flex',
                  alignItems: 'flex-start',
                  gap: 1.5,
                  p: 1.6,
                  borderRadius: '12px',
                  backgroundColor: 'var(--vp-bg)',
                  border: '1px solid var(--vp-border)',
                }}
              >
                <Box
                  sx={{
                    width: 34,
                    height: 34,
                    borderRadius: '9px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    backgroundColor: 'var(--vp-primary-soft)',
                    color: 'var(--vp-primary)',
                    flexShrink: 0,
                  }}
                >
                  {item.icon}
                </Box>
                <Box>
                  <Typography
                    sx={{
                      fontWeight: 600,
                      fontSize: '0.88rem',
                      color: 'var(--vp-text-primary)',
                      mb: 0.25,
                    }}
                  >
                    {item.title}
                  </Typography>
                  <Typography variant="body2" sx={{ color: 'var(--vp-text-tertiary)', fontSize: '0.82rem', lineHeight: 1.45 }}>
                    {item.text}
                  </Typography>
                </Box>
              </Box>
            ))}
          </Box>
        </Box>

        <Typography sx={{ fontSize: '0.78rem', color: 'var(--vp-text-tertiary)' }}>
          © {new Date().getFullYear()} VibePost
        </Typography>
      </div>

      {/* Form panel */}
      <div className="vp-auth-panel">
        <Box sx={{ width: '100%', maxWidth: 430 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 2.5 }}>
            {isStacked && (
              <Link to="/">
                <BrandLogo size={30} wordmarkClassName="" />
              </Link>
            )}
            <Box sx={{ ml: 'auto', display: 'flex', alignItems: 'center', gap: 1.25 }}>
              <Link
                to="/"
                style={{
                  fontSize: '0.83rem',
                  fontWeight: 500,
                  color: 'var(--vp-text-tertiary)',
                }}
              >
                Back to feed
              </Link>
              <IconButton
                size="small"
                onClick={toggleMode}
                aria-label={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
                sx={{
                  border: '1px solid var(--vp-border)',
                  borderRadius: '8px',
                  backgroundColor: 'var(--vp-surface)',
                  color: 'var(--vp-text-secondary)',
                }}
              >
                {isDark ? <LightModeOutlinedIcon sx={{ fontSize: 18 }} /> : <DarkModeOutlinedIcon sx={{ fontSize: 18 }} />}
              </IconButton>
            </Box>
          </Box>

          <Box className="vp-card vp-anim-fade-up" sx={{ p: { xs: 2.75, sm: 3.5 }, boxShadow: 'var(--vp-shadow-sm)' }}>
            {children}
          </Box>
        </Box>
      </div>
    </div>
  );
}

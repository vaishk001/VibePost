import { Link } from 'react-router-dom';
import { Box, IconButton, Typography, useMediaQuery } from '@mui/material';
import LightModeRoundedIcon from '@mui/icons-material/LightModeRounded';
import DarkModeRoundedIcon from '@mui/icons-material/DarkModeRounded';
import BoltRoundedIcon from '@mui/icons-material/BoltRounded';
import PhotoLibraryRoundedIcon from '@mui/icons-material/PhotoLibraryRounded';
import ForumRoundedIcon from '@mui/icons-material/ForumRounded';
import { BrandLogo } from '../common/BrandLogo';
import { useThemeMode } from '../../context/ThemeContext';

const HIGHLIGHTS = [
  {
    icon: <BoltRoundedIcon sx={{ fontSize: 19 }} />,
    title: 'Instant interactions',
    text: 'Like and comment with immediate visual feedback backed by atomic updates.',
  },
  {
    icon: <PhotoLibraryRoundedIcon sx={{ fontSize: 19 }} />,
    title: 'Rich photo stories',
    text: 'Share up to four crisp images per post with live previews and a full-screen viewer.',
  },
  {
    icon: <ForumRoundedIcon sx={{ fontSize: 19 }} />,
    title: 'Signal over clutter',
    text: 'A calm, refined timeline built around real voices and thoughtful discovery.',
  },
];

export function AuthShell({ children }) {
  const { isDark, toggleMode } = useThemeMode();
  const isStacked = useMediaQuery('(max-width:959px)');

  return (
    <div className="vp-auth-shell">
      {/* Editorial brand panel (desktop) */}
      <div className="vp-auth-showcase">
        <div className="vp-auth-orb vp-auth-orb--1" />
        <div className="vp-auth-orb vp-auth-orb--2" />

        <Box sx={{ position: 'relative', zIndex: 1 }}>
          <Link to="/" aria-label="Back to VibePost feed">
            <BrandLogo size={40} wordmarkClassName="" />
          </Link>
        </Box>

        <Box sx={{ position: 'relative', zIndex: 1, maxWidth: 460, my: 'auto', py: 5 }}>
          <Typography
            variant="h2"
            sx={{
              fontFamily: 'var(--vp-font-display)',
              fontWeight: 800,
              fontSize: { lg: '2.55rem', xl: '2.85rem' },
              lineHeight: 1.12,
              letterSpacing: '-0.03em',
              color: 'var(--vp-text-primary)',
              mb: 2,
            }}
          >
            Share the moments that{' '}
            <Box
              component="span"
              sx={{
                background: 'var(--vp-accent-gradient)',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
              }}
            >
              actually spark
            </Box>{' '}
            conversation.
          </Typography>
          <Typography
            sx={{
              color: 'var(--vp-text-secondary)',
              fontSize: '1.02rem',
              lineHeight: 1.6,
              mb: 4,
            }}
          >
            VibePost brings together clean typography, fast media sharing, and focused feeds —
            without algorithmic noise.
          </Typography>

          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
            {HIGHLIGHTS.map((item) => (
              <Box
                key={item.title}
                sx={{
                  display: 'flex',
                  alignItems: 'flex-start',
                  gap: 1.5,
                  p: 1.75,
                  borderRadius: '16px',
                  backgroundColor: 'var(--vp-card-glass)',
                  border: '1px solid var(--vp-border)',
                  backdropFilter: 'blur(12px)',
                }}
              >
                <Box
                  sx={{
                    width: 36,
                    height: 36,
                    borderRadius: '11px',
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
                      fontFamily: 'var(--vp-font-display)',
                      fontWeight: 700,
                      fontSize: '0.92rem',
                      color: 'var(--vp-text-primary)',
                      mb: 0.25,
                    }}
                  >
                    {item.title}
                  </Typography>
                  <Typography variant="body2" sx={{ color: 'var(--vp-text-tertiary)', fontSize: '0.84rem', lineHeight: 1.45 }}>
                    {item.text}
                  </Typography>
                </Box>
              </Box>
            ))}
          </Box>
        </Box>

        <Typography sx={{ position: 'relative', zIndex: 1, fontSize: '0.8rem', color: 'var(--vp-text-tertiary)' }}>
          © {new Date().getFullYear()} VibePost · Built for clean social sharing
        </Typography>
      </div>

      {/* Form panel */}
      <div className="vp-auth-panel">
        <Box sx={{ width: '100%', maxWidth: 440, position: 'relative' }}>
          <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 3 }}>
            {isStacked && (
              <Box>
                <Link to="/">
                  <BrandLogo size={34} wordmarkClassName="" />
                </Link>
              </Box>
            )}
            <Box sx={{ ml: 'auto', display: 'flex', alignItems: 'center', gap: 1 }}>
              <Link
                to="/"
                style={{
                  fontSize: '0.84rem',
                  fontWeight: 600,
                  color: 'var(--vp-text-tertiary)',
                }}
              >
                Explore feed
              </Link>
              <IconButton
                size="small"
                onClick={toggleMode}
                aria-label={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
                sx={{
                  border: '1px solid var(--vp-border)',
                  backgroundColor: 'var(--vp-surface)',
                  color: 'var(--vp-text-secondary)',
                }}
              >
                {isDark ? <LightModeRoundedIcon fontSize="small" /> : <DarkModeRoundedIcon fontSize="small" />}
              </IconButton>
            </Box>
          </Box>

          <Box className="vp-card vp-anim-fade-up" sx={{ p: { xs: 3, sm: 4 }, boxShadow: 'var(--vp-shadow-md)' }}>
            {children}
          </Box>
        </Box>
      </div>
    </div>
  );
}

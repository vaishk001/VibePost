import { Box, Typography } from '@mui/material';

export function BrandLogo({ size = 36, showWordmark = true, wordmarkClassName = 'vp-brand-text' }) {
  return (
    <Box
      sx={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 1.3,
        userSelect: 'none',
      }}
    >
      <Box
        component="svg"
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 64 64"
        fill="none"
        sx={{
          width: size,
          height: size,
          flexShrink: 0,
          borderRadius: `${Math.round(size * 0.28)}px`,
          boxShadow: '0 8px 20px -8px rgba(79, 70, 229, 0.55)',
        }}
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="vp-logo-grad" x1="6" y1="6" x2="58" y2="58" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#4F46E5" />
            <stop offset="55%" stopColor="#6366F1" />
            <stop offset="100%" stopColor="#EC4899" />
          </linearGradient>
        </defs>
        <rect width="64" height="64" rx="18" fill="url(#vp-logo-grad)" />
        <path
          d="M19 21.5L32 45L45 21.5"
          stroke="#FFFFFF"
          strokeWidth="5.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="32" cy="19.5" r="4" fill="#FFFFFF" />
      </Box>
      {showWordmark && (
        <Typography
          component="span"
          className={wordmarkClassName}
          sx={{
            fontFamily: 'var(--vp-font-display)',
            fontWeight: 800,
            fontSize: size >= 34 ? '1.28rem' : '1.1rem',
            letterSpacing: '-0.03em',
            color: 'var(--vp-text-primary)',
            lineHeight: 1,
          }}
        >
          Vibe
          <Box
            component="span"
            sx={{
              background: 'var(--vp-accent-gradient)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
            }}
          >
            Post
          </Box>
        </Typography>
      )}
    </Box>
  );
}


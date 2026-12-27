import { Box, Typography } from '@mui/material';

export function BrandLogo({ size = 30, showWordmark = true, wordmarkClassName = 'vp-brand-text' }) {
  return (
    <Box
      sx={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 1.15,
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
          borderRadius: `${Math.round(size * 0.26)}px`,
        }}
        aria-hidden="true"
      >
        <rect width="64" height="64" rx="16" fill="#3B52B8" />
        <path
          d="M19 22L32 44.5L45 22"
          stroke="#FFFFFF"
          strokeWidth="5.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="32" cy="19.5" r="3.6" fill="#FFFFFF" />
      </Box>
      {showWordmark && (
        <Typography
          component="span"
          className={wordmarkClassName}
          sx={{
            fontFamily: 'var(--vp-font-display)',
            fontWeight: 700,
            fontSize: size >= 34 ? '1.16rem' : '1.03rem',
            letterSpacing: '-0.025em',
            color: 'var(--vp-text-primary)',
            lineHeight: 1,
          }}
        >
          VibePost
        </Typography>
      )}
    </Box>
  );
}

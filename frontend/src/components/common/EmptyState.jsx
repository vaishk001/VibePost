import { Box, Typography } from '@mui/material';

export function EmptyState({ icon, title, description, action, compact = false }) {
  return (
    <Box
      className="vp-card vp-anim-fade-up"
      sx={{
        px: compact ? 3 : 4,
        py: compact ? 4 : 6,
        textAlign: 'center',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: 1.5,
      }}
    >
      {icon && (
        <Box
          sx={{
            width: compact ? 46 : 60,
            height: compact ? 46 : 60,
            borderRadius: '18px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: 'var(--vp-primary-soft)',
            color: 'var(--vp-primary)',
            mb: 0.5,
          }}
        >
          {icon}
        </Box>
      )}
      <Typography
        variant={compact ? 'subtitle1' : 'h6'}
        sx={{
          fontFamily: 'var(--vp-font-display)',
          fontWeight: 700,
          color: 'var(--vp-text-primary)',
        }}
      >
        {title}
      </Typography>
      {description && (
        <Typography
          variant="body2"
          sx={{
            color: 'var(--vp-text-tertiary)',
            maxWidth: 380,
            lineHeight: 1.55,
          }}
        >
          {description}
        </Typography>
      )}
      {action && <Box sx={{ mt: 1 }}>{action}</Box>}
    </Box>
  );
}


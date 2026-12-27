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
            width: compact ? 44 : 52,
            height: compact ? 44 : 52,
            borderRadius: '14px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: 'var(--vp-surface-muted)',
            border: '1px solid var(--vp-border)',
            color: 'var(--vp-text-secondary)',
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


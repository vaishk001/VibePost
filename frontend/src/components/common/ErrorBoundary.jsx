import { Component } from 'react';
import { Box, Button, Typography } from '@mui/material';
import ErrorOutlineRoundedIcon from '@mui/icons-material/ErrorOutlineRounded';
import RefreshRoundedIcon from '@mui/icons-material/RefreshRounded';

export class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error) {
    return {
      hasError: true,
      message: error?.message || 'An unexpected rendering error occurred.',
    };
  }

  componentDidCatch(error, info) {
    console.error('[VibePost ErrorBoundary]', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <Box
          sx={{
            minHeight: '100dvh',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            p: 3,
            backgroundColor: 'var(--vp-bg)',
            color: 'var(--vp-text-primary)',
          }}
        >
          <Box
            className="vp-card"
            sx={{
              maxWidth: 440,
              width: '100%',
              p: 4,
              textAlign: 'center',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: 1.5,
            }}
          >
            <Box
              sx={{
                width: 56,
                height: 56,
                borderRadius: '18px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: 'var(--vp-danger-soft)',
                color: 'var(--vp-danger)',
              }}
            >
              <ErrorOutlineRoundedIcon sx={{ fontSize: 30 }} />
            </Box>
            <Typography
              variant="h6"
              sx={{ fontFamily: 'var(--vp-font-display)', fontWeight: 800 }}
            >
              Something went wrong
            </Typography>
            <Typography variant="body2" sx={{ color: 'var(--vp-text-secondary)', lineHeight: 1.55 }}>
              {this.state.message}
            </Typography>
            <Button
              variant="contained"
              color="primary"
              startIcon={<RefreshRoundedIcon />}
              onClick={() => window.location.assign('/')}
              sx={{ mt: 1 }}
            >
              Reload VibePost
            </Button>
          </Box>
        </Box>
      );
    }

    return this.props.children;
  }
}


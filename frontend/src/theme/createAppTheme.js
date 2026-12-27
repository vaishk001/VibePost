import { createTheme } from '@mui/material/styles';

export function createAppTheme(mode = 'light') {
  const isDark = mode === 'dark';

  const palette = isDark
    ? {
        mode: 'dark',
        primary: {
          main: '#818CF8',
          light: '#A5B4FC',
          dark: '#6366F1',
          contrastText: '#0F172A',
        },
        secondary: {
          main: '#FB7185',
          light: '#FDA4AF',
          dark: '#F43F5E',
          contrastText: '#0F172A',
        },
        success: { main: '#34D399' },
        warning: { main: '#FBBF24' },
        error: { main: '#FB7185' },
        background: {
          default: '#080B12',
          paper: '#111622',
        },
        text: {
          primary: '#F1F5F9',
          secondary: '#94A3B8',
        },
        divider: 'rgba(148, 163, 184, 0.14)',
      }
    : {
        mode: 'light',
        primary: {
          main: '#4F46E5',
          light: '#6366F1',
          dark: '#4338CA',
          contrastText: '#FFFFFF',
        },
        secondary: {
          main: '#F43F5E',
          light: '#FB7185',
          dark: '#E11D48',
          contrastText: '#FFFFFF',
        },
        success: { main: '#059669' },
        warning: { main: '#D97706' },
        error: { main: '#E11D48' },
        background: {
          default: '#F6F7FB',
          paper: '#FFFFFF',
        },
        text: {
          primary: '#0F172A',
          secondary: '#526074',
        },
        divider: 'rgba(15, 23, 42, 0.08)',
      };

  return createTheme({
    palette,
    shape: {
      borderRadius: 14,
    },
    typography: {
      fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif",
      h1: {
        fontFamily: "'Plus Jakarta Sans', 'Inter', sans-serif",
        fontWeight: 800,
        letterSpacing: '-0.03em',
      },
      h2: {
        fontFamily: "'Plus Jakarta Sans', 'Inter', sans-serif",
        fontWeight: 800,
        letterSpacing: '-0.025em',
      },
      h3: {
        fontFamily: "'Plus Jakarta Sans', 'Inter', sans-serif",
        fontWeight: 700,
        letterSpacing: '-0.02em',
      },
      h4: {
        fontFamily: "'Plus Jakarta Sans', 'Inter', sans-serif",
        fontWeight: 700,
        letterSpacing: '-0.02em',
      },
      h5: {
        fontFamily: "'Plus Jakarta Sans', 'Inter', sans-serif",
        fontWeight: 700,
        letterSpacing: '-0.015em',
      },
      h6: {
        fontFamily: "'Plus Jakarta Sans', 'Inter', sans-serif",
        fontWeight: 700,
        letterSpacing: '-0.012em',
      },
      subtitle1: {
        fontWeight: 600,
      },
      button: {
        fontFamily: "'Plus Jakarta Sans', 'Inter', sans-serif",
        fontWeight: 600,
        textTransform: 'none',
        letterSpacing: '-0.008em',
      },
    },
    components: {
      MuiCssBaseline: {
        styleOverrides: {
          body: {
            backgroundColor: palette.background.default,
            color: palette.text.primary,
          },
        },
      },
      MuiButton: {
        defaultProps: {
          disableElevation: true,
        },
        styleOverrides: {
          root: {
            borderRadius: 9999,
            padding: '8px 18px',
            transition: 'all 0.18s cubic-bezier(0.22, 1, 0.36, 1)',
          },
          containedPrimary: {
            background: isDark
              ? 'linear-gradient(135deg, #6366F1 0%, #818CF8 100%)'
              : 'linear-gradient(135deg, #4F46E5 0%, #6366F1 100%)',
            color: '#FFFFFF',
            boxShadow: isDark
              ? '0 8px 20px -8px rgba(99, 102, 241, 0.6)'
              : '0 8px 20px -8px rgba(79, 70, 229, 0.52)',
            '&:hover': {
              background: isDark
                ? 'linear-gradient(135deg, #4F46E5 0%, #6366F1 100%)'
                : 'linear-gradient(135deg, #4338CA 0%, #4F46E5 100%)',
              transform: 'translateY(-1px)',
            },
            '&.Mui-disabled': {
              background: isDark ? 'rgba(148, 163, 184, 0.14)' : 'rgba(15, 23, 42, 0.08)',
              color: isDark ? 'rgba(241, 245, 249, 0.36)' : 'rgba(15, 23, 42, 0.34)',
              boxShadow: 'none',
            },
          },
        },
      },
      MuiPaper: {
        styleOverrides: {
          root: {
            backgroundImage: 'none',
          },
        },
      },
      MuiDialog: {
        styleOverrides: {
          paper: {
            borderRadius: 22,
            border: `1px solid ${palette.divider}`,
            boxShadow: isDark
              ? '0 28px 70px -16px rgba(0, 0, 0, 0.78)'
              : '0 28px 70px -16px rgba(15, 23, 42, 0.22)',
          },
        },
      },
      MuiMenu: {
        styleOverrides: {
          paper: {
            borderRadius: 16,
            border: `1px solid ${palette.divider}`,
            boxShadow: isDark
              ? '0 16px 40px -10px rgba(0, 0, 0, 0.68)'
              : '0 16px 40px -10px rgba(15, 23, 42, 0.16)',
            minWidth: 184,
            padding: '4px 0',
          },
        },
      },
      MuiMenuItem: {
        styleOverrides: {
          root: {
            borderRadius: 10,
            margin: '2px 6px',
            padding: '9px 12px',
            fontSize: '0.9rem',
            fontWeight: 500,
            gap: 10,
          },
        },
      },
      MuiOutlinedInput: {
        styleOverrides: {
          root: {
            borderRadius: 14,
            backgroundColor: isDark ? 'rgba(255, 255, 255, 0.025)' : 'rgba(15, 23, 42, 0.018)',
            transition: 'box-shadow 0.18s ease, background-color 0.18s ease',
            '& .MuiOutlinedInput-notchedOutline': {
              borderColor: palette.divider,
            },
            '&:hover .MuiOutlinedInput-notchedOutline': {
              borderColor: isDark ? 'rgba(148, 163, 184, 0.3)' : 'rgba(15, 23, 42, 0.2)',
            },
            '&.Mui-focused': {
              backgroundColor: isDark ? 'rgba(255, 255, 255, 0.04)' : '#FFFFFF',
              boxShadow: isDark
                ? '0 0 0 3px rgba(129, 140, 248, 0.18)'
                : '0 0 0 3px rgba(79, 70, 229, 0.12)',
            },
          },
        },
      },
      MuiTab: {
        styleOverrides: {
          root: {
            textTransform: 'none',
            fontFamily: "'Plus Jakarta Sans', 'Inter', sans-serif",
            fontWeight: 600,
            fontSize: '0.92rem',
            minHeight: 44,
            padding: '10px 14px',
          },
        },
      },
      MuiTooltip: {
        styleOverrides: {
          tooltip: {
            borderRadius: 10,
            fontSize: '0.76rem',
            fontWeight: 600,
            backgroundColor: isDark ? '#1E293B' : '#0F172A',
            padding: '6px 10px',
          },
        },
      },
      MuiSkeleton: {
        styleOverrides: {
          root: {
            backgroundColor: isDark ? 'rgba(148, 163, 184, 0.11)' : 'rgba(15, 23, 42, 0.065)',
          },
        },
      },
    },
  });
}


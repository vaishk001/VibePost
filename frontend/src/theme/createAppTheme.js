import { createTheme } from '@mui/material/styles';

export function createAppTheme(mode = 'light') {
  const isDark = mode === 'dark';

  const palette = isDark
    ? {
      mode: 'dark',
      primary: {
        main: '#7C93E8',
        light: '#9AAEF0',
        dark: '#5C74D6',
        contrastText: '#FFFFFF',
      },
      secondary: {
        main: '#E66B81',
        light: '#EE8F9F',
        dark: '#C94E66',
        contrastText: '#FFFFFF',
      },
      success: { main: '#34C38F' },
      warning: { main: '#E0A442' },
      error: { main: '#E66B81' },
      background: {
        default: '#0E1116',
        paper: '#141820',
      },
      text: {
        primary: '#E8ECF2',
        secondary: '#9CA7B8',
      },
      divider: 'rgba(255, 255, 255, 0.08)',
    }
    : {
      mode: 'light',
      primary: {
        main: '#3B52B8',
        light: '#5A6FCC',
        dark: '#2F449E',
        contrastText: '#FFFFFF',
      },
      secondary: {
        main: '#D94660',
        light: '#E46E83',
        dark: '#BA2F48',
        contrastText: '#FFFFFF',
      },
      success: { main: '#0D9468' },
      warning: { main: '#C27803' },
      error: { main: '#C83349' },
      background: {
        default: '#F6F7F9',
        paper: '#FFFFFF',
      },
      text: {
        primary: '#141821',
        secondary: '#4A5365',
      },
      divider: '#E6E9EF',
    };

  return createTheme({
    palette,
    shape: {
      borderRadius: 10,
    },
    typography: {
      fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif",
      h1: {
        fontFamily: "'Plus Jakarta Sans', 'Inter', sans-serif",
        fontWeight: 700,
        letterSpacing: '-0.025em',
      },
      h2: {
        fontFamily: "'Plus Jakarta Sans', 'Inter', sans-serif",
        fontWeight: 700,
        letterSpacing: '-0.02em',
      },
      h3: {
        fontFamily: "'Plus Jakarta Sans', 'Inter', sans-serif",
        fontWeight: 700,
        letterSpacing: '-0.018em',
      },
      h4: {
        fontFamily: "'Plus Jakarta Sans', 'Inter', sans-serif",
        fontWeight: 700,
        letterSpacing: '-0.018em',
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
        fontFamily: "'Inter', sans-serif",
        fontWeight: 600,
        textTransform: 'none',
        letterSpacing: '-0.005em',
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
            borderRadius: 9,
            padding: '7px 15px',
            fontSize: '0.875rem',
            transition: 'background-color 0.16s ease, border-color 0.16s ease, color 0.16s ease',
          },
          containedPrimary: {
            backgroundColor: isDark ? '#4F65C7' : '#3B52B8',
            color: '#FFFFFF',
            '&:hover': {
              backgroundColor: isDark ? '#5C73D6' : '#2F449E',
            },
            '&.Mui-disabled': {
              backgroundColor: isDark ? 'rgba(255, 255, 255, 0.08)' : 'rgba(20, 24, 33, 0.08)',
              color: isDark ? 'rgba(232, 236, 242, 0.34)' : 'rgba(20, 24, 33, 0.34)',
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
            borderRadius: 16,
            border: `1px solid ${palette.divider}`,
            boxShadow: isDark
              ? '0 24px 56px -16px rgba(0, 0, 0, 0.72)'
              : '0 20px 48px -16px rgba(16, 24, 40, 0.18)',
          },
        },
      },
      MuiMenu: {
        styleOverrides: {
          paper: {
            borderRadius: 12,
            border: `1px solid ${palette.divider}`,
            boxShadow: isDark
              ? '0 14px 34px -10px rgba(0, 0, 0, 0.65)'
              : '0 12px 28px -10px rgba(16, 24, 40, 0.14)',
            minWidth: 184,
            padding: '4px 0',
          },
        },
      },
      MuiMenuItem: {
        styleOverrides: {
          root: {
            borderRadius: 8,
            margin: '2px 5px',
            padding: '8px 11px',
            fontSize: '0.875rem',
            fontWeight: 500,
            gap: 10,
          },
        },
      },
      MuiOutlinedInput: {
        styleOverrides: {
          root: {
            borderRadius: 10,
            backgroundColor: isDark ? '#1B202B' : '#F6F7F9',
            fontSize: '0.9rem',
            transition: 'background-color 0.15s ease, box-shadow 0.15s ease',
            '& .MuiOutlinedInput-notchedOutline': {
              borderColor: palette.divider,
            },
            '&:hover .MuiOutlinedInput-notchedOutline': {
              borderColor: isDark ? 'rgba(255, 255, 255, 0.18)' : '#CBD2DE',
            },
            '&.Mui-focused': {
              backgroundColor: isDark ? '#141820' : '#FFFFFF',
              boxShadow: isDark
                ? '0 0 0 3px rgba(124, 147, 232, 0.16)'
                : '0 0 0 3px rgba(59, 82, 184, 0.1)',
            },
          },
        },
      },
      MuiTab: {
        styleOverrides: {
          root: {
            textTransform: 'none',
            fontFamily: "'Inter', sans-serif",
            fontWeight: 600,
            fontSize: '0.875rem',
            minHeight: 40,
            padding: '8px 14px',
          },
        },
      },
      MuiTooltip: {
        styleOverrides: {
          tooltip: {
            borderRadius: 7,
            fontSize: '0.74rem',
            fontWeight: 500,
            backgroundColor: isDark ? '#232938' : '#141821',
            padding: '5px 9px',
          },
        },
      },
      MuiSkeleton: {
        styleOverrides: {
          root: {
            backgroundColor: isDark ? 'rgba(255, 255, 255, 0.06)' : 'rgba(20, 24, 33, 0.06)',
          },
        },
      },
    },
  });
}

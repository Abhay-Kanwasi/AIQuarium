import { createTheme, type ThemeOptions } from '@mui/material';

export type ThemeMode = 'light' | 'dark';

export const createAppTheme = (mode: ThemeMode = 'dark') => {
  const glassBackground = mode === 'dark' ? 'rgba(18, 18, 42, 0.6)' : 'rgba(255, 255, 255, 0.7)';
  const glassBorder = '1px solid rgba(99, 102, 241, 0.12)';
  const glowShadow = '0 0 30px rgba(99, 102, 241, 0.15)';

  const options: ThemeOptions = {
    palette: {
      mode,
      primary: {
        main: '#6366f1',
        light: '#818cf8',
        dark: '#4f46e5',
      },
      secondary: {
        main: '#a855f7',
        light: '#c084fc',
        dark: '#9333ea',
      },
      background: {
        default: mode === 'dark' ? '#06060f' : '#f8fafc',
        paper: mode === 'dark' ? '#12122a' : '#ffffff',
      },
      text: {
        primary: mode === 'dark' ? '#f1f5f9' : '#0f172a',
        secondary: mode === 'dark' ? '#94a3b8' : '#475569',
        disabled: mode === 'dark' ? '#475569' : '#94a3b8',
      },
      divider: 'rgba(99, 102, 241, 0.12)',
      error: { main: '#f87171' },
      warning: { main: '#fbbf24' },
      success: { main: '#10b981' },
      info: { main: '#22d3ee' },
    },
    typography: {
      fontFamily: '"Inter", "Roboto", "Helvetica", "Arial", sans-serif',
      h1: { fontWeight: 800, letterSpacing: '-0.03em' },
      h2: { fontWeight: 700, letterSpacing: '-0.02em' },
      h3: { fontWeight: 700, letterSpacing: '-0.01em' },
      h4: { fontWeight: 600 },
      h5: { fontWeight: 600 },
      h6: { fontWeight: 600 },
      button: { fontWeight: 600, textTransform: 'none' as const },
    },
    shape: { borderRadius: 12 },
    components: {
      MuiCssBaseline: {
        styleOverrides: {
          body: {
            backgroundColor: mode === 'dark' ? '#06060f' : '#f8fafc',
            color: mode === 'dark' ? '#f1f5f9' : '#0f172a',
          },
        },
      },
      MuiButton: {
        styleOverrides: {
          root: {
            borderRadius: 10,
            textTransform: 'none',
            fontWeight: 600,
            padding: '8px 20px',
          },
          contained: {
            background: 'linear-gradient(135deg, #6366f1 0%, #a855f7 100%)',
            boxShadow: '0 4px 20px rgba(99, 102, 241, 0.3)',
            '&:hover': {
              background: 'linear-gradient(135deg, #818cf8 0%, #c084fc 100%)',
              boxShadow: '0 6px 28px rgba(99, 102, 241, 0.45)',
            },
          },
          outlined: {
            borderColor: 'rgba(99, 102, 241, 0.3)',
            '&:hover': {
              borderColor: '#6366f1',
              backgroundColor: 'rgba(99, 102, 241, 0.08)',
              boxShadow: '0 0 16px rgba(99, 102, 241, 0.15)',
            },
          },
          text: {
            '&:hover': {
              backgroundColor: 'rgba(99, 102, 241, 0.08)',
            },
          },
        },
      },
      MuiCard: {
        styleOverrides: {
          root: {
            borderRadius: 16,
            background: glassBackground,
            backdropFilter: 'blur(16px)',
            border: glassBorder,
            boxShadow: 'none',
            transition: 'border-color 0.3s, box-shadow 0.3s, transform 0.3s',
            '&:hover': {
              borderColor: 'rgba(99, 102, 241, 0.3)',
              boxShadow: glowShadow,
            },
          },
        },
      },
      MuiPaper: {
        styleOverrides: {
          root: {
            backgroundImage: 'none',
            background: glassBackground,
            backdropFilter: 'blur(16px)',
            border: glassBorder,
          },
        },
      },
      MuiTextField: {
        styleOverrides: {
          root: {
            '& .MuiOutlinedInput-root': {
              borderRadius: 10,
              '& fieldset': {
                borderColor: 'rgba(99, 102, 241, 0.2)',
              },
              '&:hover fieldset': {
                borderColor: 'rgba(99, 102, 241, 0.4)',
              },
              '&.Mui-focused fieldset': {
                borderColor: '#6366f1',
                boxShadow: '0 0 12px rgba(99, 102, 241, 0.2)',
              },
            },
          },
        },
      },
      MuiChip: {
        styleOverrides: {
          root: {
            borderRadius: 8,
            fontWeight: 500,
          },
          outlined: {
            borderColor: 'rgba(99, 102, 241, 0.2)',
          },
          filled: {
            background: 'linear-gradient(135deg, rgba(99,102,241,0.2) 0%, rgba(168,85,247,0.2) 100%)',
          },
        },
      },
      MuiDialog: {
        styleOverrides: {
          paper: {
            borderRadius: 16,
            background: mode === 'dark' ? 'rgba(18, 18, 42, 0.85)' : 'rgba(255,255,255,0.95)',
            backdropFilter: 'blur(20px)',
            border: glassBorder,
          },
        },
      },
      MuiAppBar: {
        styleOverrides: {
          root: {
            backgroundImage: 'none',
          },
        },
      },
      MuiSelect: {
        styleOverrides: {
          outlined: {
            '&.MuiOutlinedInput-root': {
              '& fieldset': {
                borderColor: 'rgba(99, 102, 241, 0.2)',
              },
            },
          },
        },
      },
      MuiTableCell: {
        styleOverrides: {
          root: {
            borderColor: 'rgba(99, 102, 241, 0.08)',
          },
          head: {
            backgroundColor: mode === 'dark' ? 'rgba(18, 18, 42, 0.8)' : 'rgba(99, 102, 241, 0.08)',
            fontWeight: 600,
          },
        },
      },
      MuiTableRow: {
        styleOverrides: {
          root: {
            '&:hover': {
              backgroundColor: 'rgba(99, 102, 241, 0.04) !important',
            },
          },
        },
      },
      MuiTab: {
        styleOverrides: {
          root: {
            textTransform: 'none',
            fontWeight: 500,
            '&.Mui-selected': {
              color: '#a855f7',
            },
          },
        },
      },
      MuiTabs: {
        styleOverrides: {
          indicator: {
            background: 'linear-gradient(90deg, #6366f1, #a855f7)',
            height: 3,
            borderRadius: 2,
          },
        },
      },
      MuiLinearProgress: {
        styleOverrides: {
          root: {
            backgroundColor: 'rgba(99, 102, 241, 0.1)',
            borderRadius: 4,
          },
          bar: {
            background: 'linear-gradient(90deg, #6366f1, #a855f7, #22d3ee)',
            borderRadius: 4,
          },
        },
      },
      MuiAlert: {
        styleOverrides: {
          root: {
            borderRadius: 10,
          },
        },
      },
      MuiDivider: {
        styleOverrides: {
          root: {
            borderColor: 'rgba(99, 102, 241, 0.1)',
          },
        },
      },
    },
  };

  return createTheme(options);
};

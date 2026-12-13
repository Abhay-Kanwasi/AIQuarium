import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { ThemeProvider, CssBaseline } from '@mui/material';
import { createAppTheme, type ThemeMode } from '../themes/CustomTheme';

const ACTIVE_THEME_KEY = 'dp_theme_mode';

type ThemeCtx = {
  mode: ThemeMode;
  toggleMode: () => void;
};

const ThemeContext = createContext<ThemeCtx | null>(null);

export function useThemeMode() {
  const ctx = useContext(ThemeContext);
  if (!ctx) return { mode: 'dark' as const, toggleMode: () => {} };
  return ctx;
}

export function AppThemeProvider({ children }: { children: ReactNode }) {
  const [mode, setMode] = useState<ThemeMode>('dark');

  useEffect(() => {
    const stored = localStorage.getItem(ACTIVE_THEME_KEY);
    if (stored === 'light' || stored === 'dark') {
      setMode(stored);
      return;
    }

    // Fallback to system preference.
    const prefersLight = window.matchMedia?.('(prefers-color-scheme: light)')?.matches;
    setMode(prefersLight ? 'light' : 'dark');
  }, []);

  useEffect(() => {
    document.documentElement.dataset.theme = mode;
  }, [mode]);

  const toggleMode = () => {
    setMode((prev) => {
      const next: ThemeMode = prev === 'dark' ? 'light' : 'dark';
      localStorage.setItem(ACTIVE_THEME_KEY, next);
      return next;
    });
  };

  const theme = useMemo(() => createAppTheme(mode), [mode]);

  const value = useMemo(() => ({ mode, toggleMode }), [mode]);

  return (
    <ThemeContext.Provider value={value}>
      <ThemeProvider theme={theme}>
        <CssBaseline />
        {children}
      </ThemeProvider>
    </ThemeContext.Provider>
  );
}

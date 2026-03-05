import { createContext, useContext, useMemo, type ReactNode } from 'react';
import { ThemeProvider, CssBaseline } from '@mui/material';
import { createAppTheme } from '../themes/CustomTheme';

const ThemeContext = createContext<null>(null);

export function useThemeMode() {
  useContext(ThemeContext);
  return { mode: 'dark' as const };
}

export function AppThemeProvider({ children }: { children: ReactNode }) {
  const theme = useMemo(() => createAppTheme(), []);

  return (
    <ThemeContext.Provider value={null}>
      <ThemeProvider theme={theme}>
        <CssBaseline />
        {children}
      </ThemeProvider>
    </ThemeContext.Provider>
  );
}

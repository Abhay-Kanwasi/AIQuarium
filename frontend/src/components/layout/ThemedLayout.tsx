import type { ReactNode } from 'react';
import { Box, Container, Typography } from '@mui/material';
import { ArrowBackIosNew } from '@mui/icons-material';
import { useNavigate } from 'react-router-dom';
import HeaderBar from '../header/Header';
import { useThemeMode } from '../../context/ThemeContext';

interface ThemedLayoutProps {
  children: ReactNode;
  maxWidth?: 'xs' | 'sm' | 'md' | 'lg' | 'xl' | false;
  noPadding?: boolean;
  backTo?: { label: string; path: string };
}

const ThemedLayout: React.FC<ThemedLayoutProps> = ({
  children,
  maxWidth = 'lg',
  noPadding = false,
  backTo,
}) => {
  const navigate = useNavigate();
  const { mode } = useThemeMode();
  const locked = maxWidth === false || noPadding;

  const backBar = backTo ? (
    <Box
      onClick={() => navigate(backTo.path)}
      sx={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 0.5,
        cursor: 'pointer',
        px: locked ? 3 : 0,
        pt: locked ? 1.5 : 0,
        pb: locked ? 1 : 0,
        mb: 1.5,
        color: '#64748b',
        transition: 'color 0.15s',
        '&:hover': { color: mode === 'dark' ? '#a5b4fc' : '#6366f1' },
        width: 'fit-content',
      }}
    >
      <ArrowBackIosNew sx={{ fontSize: 13 }} />
      <Typography
        variant="caption"
        sx={{ fontFamily: '"JetBrains Mono", monospace', fontSize: '0.78rem' }}
      >
        {backTo.label}
      </Typography>
    </Box>
  ) : null;

  return (
    <Box
      sx={{
        ...(locked
          ? { height: '100vh', overflow: 'hidden' }
          : { minHeight: '100vh' }),
        display: 'flex',
        flexDirection: 'column',
        position: 'relative',
      }}
    >
      <div className="mesh-bg">
        <div className="mesh-orb3" />
      </div>
      <div className="dot-grid" />

      <Box
        sx={{
          position: 'relative',
          zIndex: 1,
          display: 'flex',
          flexDirection: 'column',
          ...(locked ? { flex: 1, minHeight: 0 } : { minHeight: '100vh' }),
        }}
      >
        <HeaderBar />
        {locked ? (
          <Box sx={{ flex: 1, display: 'flex', flexDirection: 'column', minHeight: 0 }}>
            {backBar}
            {children}
          </Box>
        ) : (
          <Container maxWidth={maxWidth} sx={{ flex: 1, py: 4, display: 'flex', flexDirection: 'column' }}>
            {backBar}
            {children}
          </Container>
        )}
      </Box>
    </Box>
  );
};

export default ThemedLayout;

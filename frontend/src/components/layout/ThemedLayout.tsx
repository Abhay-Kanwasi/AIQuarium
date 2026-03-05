import type { ReactNode } from 'react';
import { Box, Container } from '@mui/material';
import HeaderBar from '../header/Header';

interface ThemedLayoutProps {
  children: ReactNode;
  maxWidth?: 'xs' | 'sm' | 'md' | 'lg' | 'xl' | false;
  noPadding?: boolean;
}

const ThemedLayout: React.FC<ThemedLayoutProps> = ({
  children,
  maxWidth = 'lg',
  noPadding = false,
}) => {
  const locked = maxWidth === false || noPadding;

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
            {children}
          </Box>
        ) : (
          <Container maxWidth={maxWidth} sx={{ flex: 1, py: 4, display: 'flex', flexDirection: 'column' }}>
            {children}
          </Container>
        )}
      </Box>
    </Box>
  );
};

export default ThemedLayout;

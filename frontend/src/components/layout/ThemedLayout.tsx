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
  return (
    <Box sx={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', position: 'relative' }}>
      {/* Animated mesh background */}
      <div className="mesh-bg">
        <div className="mesh-orb3" />
      </div>
      <div className="dot-grid" />

      {/* Content */}
      <Box sx={{ position: 'relative', zIndex: 1, display: 'flex', flexDirection: 'column', minHeight: '100vh' }}>
        <HeaderBar />
        {maxWidth === false || noPadding ? (
          <Box sx={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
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

import React from 'react';
import { Box, Typography, IconButton } from '@mui/material';
import { LightMode, DarkMode, AutoAwesome } from '@mui/icons-material';

interface HeaderBarProps {
  mode: 'light' | 'dark';
  toggleTheme: () => void;
  handleBackToHome: () => void;
}

const HeaderBar: React.FC<HeaderBarProps> = ({ mode, toggleTheme, handleBackToHome }) => {
  return (
    <Box
      sx={{
        py: 2,
        px: 3,
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        backdropFilter: 'blur(8px)',
        backgroundColor: mode === 'light' ? 'rgba(255, 255, 255, 0.9)' : 'rgba(15, 23, 42, 0.9)',
      }}
    >
      <Typography
        variant="h6"
        component="div"
        sx={{
          display: 'flex',
          alignItems: 'center',
          fontWeight: 700,
          letterSpacing: '0.5px',
          cursor: 'pointer',
        }}
        onClick={handleBackToHome}
      >
        <AutoAwesome sx={{ mr: 1 }} />
        AIQuarium
      </Typography>
      <IconButton
        onClick={toggleTheme}
        color="inherit"
        sx={{
          backgroundColor: mode === 'light' ? 'rgba(37, 99, 235, 0.1)' : 'rgba(96, 165, 250, 0.1)',
          '&:hover': {
            backgroundColor: mode === 'light' ? 'rgba(37, 99, 235, 0.2)' : 'rgba(96, 165, 250, 0.2)',
          },
        }}
      >
        {mode === 'dark' ? <LightMode /> : <DarkMode />}
      </IconButton>
    </Box>
  );
};

export default HeaderBar;

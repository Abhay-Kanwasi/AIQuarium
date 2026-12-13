import React, { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import {
  AppBar,
  Box,
  Toolbar,
  Typography,
  IconButton,
  Button,
  Drawer,
  List,
  ListItem,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Divider,
  Avatar,
  Menu,
  MenuItem,
  useTheme,
  useMediaQuery,
} from '@mui/material';
import {
  AutoAwesome,
  DarkMode,
  LightMode,
  Menu as MenuIcon,
  Dashboard,
  Logout,
  Person,
} from '@mui/icons-material';
import { useThemeMode } from '../../context/ThemeContext';

const navItems = [
  { label: 'Dashboard', path: '/dashboard', icon: <Dashboard fontSize="small" /> },
];

const HeaderBar: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const theme = useTheme();
  const { mode, toggleMode } = useThemeMode();
  const isMobile = useMediaQuery(theme.breakpoints.down('md'));

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null);

  const auth = (() => {
    try { return JSON.parse(localStorage.getItem('auth') || 'null'); }
    catch { return null; }
  })();

  const handleLogout = () => {
    localStorage.removeItem('auth');
    setAnchorEl(null);
    navigate('/login');
  };

  const isActive = (path: string) =>
    location.pathname === path || location.pathname.startsWith(path + '/');

  return (
    <>
      <AppBar
        position="sticky"
        elevation={0}
        sx={{
          background: mode === 'dark' ? 'rgba(6, 6, 15, 0.7)' : 'rgba(248, 250, 252, 0.85)',
          backdropFilter: 'blur(16px)',
          borderBottom: '1px solid rgba(99, 102, 241, 0.1)',
          '&::after': {
            content: '""',
            position: 'absolute',
            bottom: 0,
            left: 0,
            right: 0,
            height: '1px',
            background: 'linear-gradient(90deg, transparent, rgba(99,102,241,0.3), rgba(168,85,247,0.3), transparent)',
          },
        }}
      >
        <Toolbar sx={{ gap: 1 }}>
          {isMobile && auth && (
            <IconButton edge="start" onClick={() => setDrawerOpen(true)} sx={{ color: '#94a3b8' }}>
              <MenuIcon />
            </IconButton>
          )}

          <Box
            sx={{ display: 'flex', alignItems: 'center', cursor: 'pointer', mr: 3 }}
            onClick={() => navigate('/')}
          >
            <AutoAwesome sx={{ mr: 1, color: '#a855f7' }} />
            <Typography
              variant="h6"
              fontWeight={800}
              letterSpacing="-0.02em"
              className="gradient-text"
            >
              AIQuarium
            </Typography>
          </Box>

          {!isMobile && auth && (
            <Box sx={{ display: 'flex', gap: 0.5 }}>
              {navItems.map(item => (
                <Button
                  key={item.path}
                  size="small"
                  startIcon={item.icon}
                  onClick={() => navigate(item.path)}
                  sx={{
                    color: isActive(item.path) 
                      ? (mode === 'dark' ? '#f1f5f9' : '#0f172a') 
                      : (mode === 'dark' ? '#64748b' : '#64748b'),
                    position: 'relative',
                    px: 1.5,
                    minWidth: 'auto',
                    '&:hover': {
                      color: mode === 'dark' ? '#f1f5f9' : '#0f172a',
                      backgroundColor: 'rgba(99, 102, 241, 0.06)',
                    },
                    '&::after': isActive(item.path) ? {
                      content: '""',
                      position: 'absolute',
                      bottom: 0,
                      left: '20%',
                      right: '20%',
                      height: '2px',
                      borderRadius: '2px',
                      background: 'linear-gradient(90deg, #6366f1, #a855f7)',
                    } : {},
                  }}
                >
                  {item.label}
                </Button>
              ))}
            </Box>
          )}

          <Box sx={{ flexGrow: 1 }} />

          {auth ? (
            <>
              <IconButton
                onClick={toggleMode}
                size="small"
                sx={{ ml: 0.5, color: mode === 'dark' ? '#94a3b8' : '#64748b' }}
              >
                {mode === 'dark' ? <LightMode fontSize="small" /> : <DarkMode fontSize="small" />}
              </IconButton>
              <IconButton onClick={(e) => setAnchorEl(e.currentTarget)} size="small" sx={{ ml: 0.5 }}>
                <Avatar
                  sx={{
                    width: 34,
                    height: 34,
                    fontSize: '0.875rem',
                    background: 'linear-gradient(135deg, #6366f1, #a855f7)',
                    border: '2px solid rgba(99, 102, 241, 0.3)',
                  }}
                >
                  {auth.user?.email?.[0]?.toUpperCase() || 'U'}
                </Avatar>
              </IconButton>
              <Menu
                anchorEl={anchorEl}
                open={Boolean(anchorEl)}
                onClose={() => setAnchorEl(null)}
                transformOrigin={{ horizontal: 'right', vertical: 'top' }}
                anchorOrigin={{ horizontal: 'right', vertical: 'bottom' }}
                slotProps={{ 
                  paper: { 
                    sx: { 
                      mt: 1, 
                      minWidth: 180, 
                      background: mode === 'dark' ? 'rgba(18,18,42,0.95)' : 'rgba(255,255,255,0.95)', 
                      backdropFilter: 'blur(20px)',
                      border: '1px solid rgba(99, 102, 241, 0.1)',
                    } 
                  } 
                }}
              >
                <MenuItem disabled sx={{ opacity: '1 !important' }}>
                  <Box>
                    <Typography variant="body2" fontWeight={600} color="text.primary">
                      {auth.user?.first_name || auth.user?.email || 'User'}
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      {auth.user?.email}
                    </Typography>
                  </Box>
                </MenuItem>
                <Divider />
                <MenuItem onClick={() => { setAnchorEl(null); navigate('/logging'); }}>
                  <ListItemIcon><Person fontSize="small" sx={{ color: '#94a3b8' }} /></ListItemIcon>
                  Activity Logs
                </MenuItem>
                <MenuItem onClick={handleLogout} sx={{ color: '#f87171' }}>
                  <ListItemIcon><Logout fontSize="small" sx={{ color: '#f87171' }} /></ListItemIcon>
                  Sign Out
                </MenuItem>
              </Menu>
            </>
          ) : (
            <Box sx={{ display: 'flex', gap: 1, ml: 1 }}>
              <Button variant="text" size="small" onClick={() => navigate('/login')} sx={{ color: '#94a3b8' }}>
                Sign In
              </Button>
              <Button variant="contained" size="small" onClick={() => navigate('/register')}>
                Sign Up
              </Button>
            </Box>
          )}
        </Toolbar>
      </AppBar>

      <Drawer
        anchor="left"
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        slotProps={{
          paper: {
            sx: {
              width: 260,
              pt: 1,
              background: mode === 'dark' ? 'rgba(6, 6, 15, 0.95)' : 'rgba(255,255,255,0.95)',
              backdropFilter: 'blur(20px)',
              borderRight: '1px solid rgba(99, 102, 241, 0.1)',
            },
          },
        }}
      >
        <Box sx={{ px: 2, py: 1.5, display: 'flex', alignItems: 'center' }}>
          <AutoAwesome sx={{ mr: 1, color: '#a855f7' }} />
          <Typography variant="h6" fontWeight={800} className="gradient-text">AIQuarium</Typography>
        </Box>
        <Divider sx={{ borderColor: 'rgba(99, 102, 241, 0.1)' }} />
        <List>
          {navItems.map(item => (
            <ListItem key={item.path} disablePadding>
              <ListItemButton
                selected={isActive(item.path)}
                onClick={() => { navigate(item.path); setDrawerOpen(false); }}
                sx={{
                  borderRadius: 2,
                  mx: 1,
                  my: 0.25,
                  '&.Mui-selected': {
                    background: 'linear-gradient(90deg, rgba(99,102,241,0.12), rgba(168,85,247,0.08))',
                    borderLeft: '2px solid #a855f7',
                  },
                }}
              >
                <ListItemIcon sx={{ minWidth: 36, color: isActive(item.path) ? '#a855f7' : (mode === 'dark' ? '#64748b' : '#64748b') }}>
                  {item.icon}
                </ListItemIcon>
                <ListItemText 
                  primary={item.label} 
                  sx={{ 
                    '& .MuiTypography-root': { 
                      color: isActive(item.path) 
                        ? (mode === 'dark' ? '#f1f5f9' : '#0f172a') 
                        : (mode === 'dark' ? '#94a3b8' : '#64748b') 
                    } 
                  }} 
                />
              </ListItemButton>
            </ListItem>
          ))}
        </List>
        <Divider sx={{ borderColor: 'rgba(99, 102, 241, 0.1)' }} />
        <List>
          <ListItem disablePadding>
            <ListItemButton
              onClick={() => { handleLogout(); setDrawerOpen(false); }}
              sx={{ borderRadius: 2, mx: 1, color: '#f87171' }}
            >
              <ListItemIcon sx={{ minWidth: 36 }}><Logout fontSize="small" sx={{ color: '#f87171' }} /></ListItemIcon>
              <ListItemText primary="Sign Out" />
            </ListItemButton>
          </ListItem>
        </List>
      </Drawer>
    </>
  );
};

export default HeaderBar;

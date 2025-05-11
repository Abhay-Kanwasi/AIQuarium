import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate } from "react-router-dom";
import {
  Box,
  TextField,
  Button,
  Link,
  InputAdornment,
  Card,
  CardContent,
  Typography,
  Fade,
  ThemeProvider,
  Container,
  CssBaseline,
  useMediaQuery,
  Alert
} from '@mui/material';

import {
  Key as PasswordIcon,
  AutoAwesome
} from '@mui/icons-material';

import axiosService, { getBaseURL } from '../../helpers/axios';

import { createAppTheme } from '../../themes/CustomTheme';
import { CARD_HEADING, CARD_SUBHEADING } from '../../constants/CardMessages';
import HeaderBar from '../../components/header/Header';

// Define theme options type
type ThemeMode = 'light' | 'dark';

const ForgotPassword: React.FC = () => {
  const navigate = useNavigate();
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [showStatus, setShowStatus] = useState(false);

  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('')
  const [currentPassword, setCurrentPassword] = useState('');

  // Detect system preference for dark mode
  const prefersDarkMode = useMediaQuery('(prefers-color-scheme: dark)');
  const [mode, setMode] = useState<ThemeMode>(prefersDarkMode ? 'dark' : 'light');
  const theme = useMemo(() => createAppTheme(mode), [mode]);

  // Toggle theme
  const toggleTheme = () => {
    setMode((prevMode) => (prevMode === 'light' ? 'dark' : 'light'));
  };

  // Update status message visibility with animation
  useEffect(() => {
    if (error || success) {
      setShowStatus(true);
    }
  }, [error, success]);

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    const data = {
      current_password: currentPassword,
      new_password: newPassword,
      confirm_password: confirmPassword
    };
    
    axiosService
      .post(`${getBaseURL()}/account/api/forget_password/`, data)
      .then(() => {
        setSuccess('Email sent successfully! Please check your inbox for password reset instructions.');
        setError('');
        handleBackToHome()
      })
      .catch((err) => {
        if (err.response) {
          setError(err.response.data.message || 'Something went wrong! Please try again.');
          setSuccess('');
        }
      });
  };

  const handleBackToHome = () => {
    navigate("/");
  };

  const handleLogin = () => {
    navigate("/login");
  };

  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <Box
        sx={{
          minHeight: '100vh',
          display: 'flex',
          flexDirection: 'column',
          backgroundColor: theme.palette.background.default,
          backgroundImage: mode === 'light'
            ? 'radial-gradient(circle at 50% 50%, rgba(37, 99, 235, 0.1), rgba(255, 255, 255, 0) 70%)'
            : 'radial-gradient(circle at 50% 50%, rgba(96, 165, 250, 0.05), rgba(15, 23, 42, 0) 70%)',
        }}
      >
        <HeaderBar
          mode={mode}
          toggleTheme={toggleTheme}
          handleBackToHome={handleBackToHome}
        />

        {/* Main Content */}
        <Container
          component="main"
          maxWidth="sm"
          sx={{
            flex: 1,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            py: 4
          }}
        >
          <Fade in={true} timeout={800}>
            <Card
              elevation={4}
              sx={{
                width: '100%',
                p: 3,
                borderRadius: 4,
                transition: 'transform 0.3s ease-in-out, box-shadow 0.3s ease-in-out',
                '&:hover': {
                  transform: 'translateY(-8px)',
                  boxShadow: theme.shadows[10],
                }
              }}
            >
              <CardContent>
                <Box sx={{ display: 'flex', justifyContent: 'center', mb: 4 }}>
                  <Box
                    sx={{
                      display: 'flex',
                      justifyContent: 'center',
                      alignItems: 'center',
                      width: 80,
                      height: 80,
                      borderRadius: '50%',
                      backgroundColor: mode === 'light'
                        ? 'rgba(37, 99, 235, 0.1)'
                        : 'rgba(96, 165, 250, 0.1)',
                    }}
                  >
                    <AutoAwesome sx={{ fontSize: 40, color: mode === 'light' ? '#2563eb' : '#60a5fa' }} />
                  </Box>
                </Box>

                <Typography
                  variant="h4"
                  align="center"
                  fontWeight={700}
                  sx={{
                    mb: 1,
                    background: mode === 'light'
                      ? 'linear-gradient(90deg, #2563eb 0%, #10b981 100%)'
                      : 'linear-gradient(90deg, #60a5fa 0%, #34d399 100%)',
                    WebkitBackgroundClip: 'text',
                    WebkitTextFillColor: 'transparent',
                  }}
                >
                  {CARD_HEADING.FORGOT_PASSWORD}
                </Typography>

                <Typography
                  variant="body1"
                  color="text.secondary"
                  align="center"
                  sx={{ mb: 4 }}
                >
                  {CARD_SUBHEADING.FORGOT_PASSWORD_SUBHEADING}
                </Typography>

                <form onSubmit={handleSubmit}>
                  <TextField
                    fullWidth
                    label="Current Password"
                    required
                    type="password"
                    variant="outlined"
                    margin="normal"
                    InputProps={{
                      startAdornment: (
                        <InputAdornment position="start">
                          <PasswordIcon color="primary" />
                        </InputAdornment>
                      ),
                      sx: {
                        borderRadius: 2,
                      }
                    }}
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    sx={{
                      '& .MuiInputLabel-root': {
                        fontWeight: 500,
                      },
                      '& .MuiInputBase-input': {
                        fontWeight: 500,
                      }
                    }}
                  />
                  <TextField
                    fullWidth
                    label="New Password"
                    required
                    type="password"
                    variant="outlined"
                    margin="normal"
                    InputProps={{
                      startAdornment: (
                        <InputAdornment position="start">
                          <PasswordIcon color="primary" />
                        </InputAdornment>
                      ),
                      sx: {
                        borderRadius: 2,
                      }
                    }}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    sx={{
                      '& .MuiInputLabel-root': {
                        fontWeight: 500,
                      },
                      '& .MuiInputBase-input': {
                        fontWeight: 500,
                      }
                    }}
                  />
                  <TextField
                    fullWidth
                    label="Confirm Password"
                    required
                    type="password"
                    variant="outlined"
                    margin="normal"
                    InputProps={{
                      startAdornment: (
                        <InputAdornment position="start">
                          <PasswordIcon color="primary" />
                        </InputAdornment>
                      ),
                      sx: {
                        borderRadius: 2,
                      }
                    }}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    sx={{
                      '& .MuiInputLabel-root': {
                        fontWeight: 500,
                      },
                      '& .MuiInputBase-input': {
                        fontWeight: 500,
                      }
                    }}
                  />

                  {(error || success) && (
                    <Fade in={showStatus} timeout={500} unmountOnExit>
                      <Box sx={{ mt: 2, mb: 2 }}>
                        <Alert 
                          severity={error ? "error" : "success"}
                          sx={{ 
                            borderRadius: 2,
                            fontWeight: 500
                          }}
                        >
                          {error || success}
                        </Alert>
                      </Box>
                    </Fade>
                  )}

                  <Box sx={{ textAlign: 'center', mt: 3 }}>
                    <Button
                      type="submit"
                      variant="contained"
                      color="primary"
                      fullWidth
                      size="large"
                      sx={{
                        py: 1.5,
                        fontSize: '1.1rem',
                        fontWeight: 600,
                        '&:hover': {
                          transform: 'translateY(-2px)',
                          boxShadow: theme.shadows[8],
                        },
                        transition: 'all 0.2s ease-in-out'
                      }}
                    >
                      Reset Password
                    </Button>
                  </Box>
                </form>

                <Box
                  sx={{
                    display: 'flex',
                    justifyContent: 'center',
                    alignItems: 'center',
                    mt: 3
                  }}
                >
                  <Typography variant="body2" color="text.secondary">
                    Remember your password?{' '}
                    <Link
                      onClick={handleLogin}
                      sx={{
                        cursor: 'pointer',
                        color: theme.palette.primary.main,
                        fontWeight: 600,
                        textDecoration: 'none',
                        '&:hover': {
                          textDecoration: 'underline'
                        }
                      }}
                    >
                      Sign in
                    </Link>
                  </Typography>
                </Box>
              </CardContent>
            </Card>
          </Fade>
        </Container>
      </Box>
    </ThemeProvider>
  );
};

export default ForgotPassword;
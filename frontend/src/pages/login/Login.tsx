import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate } from "react-router-dom";
import axios from "axios";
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
  Divider,
} from '@mui/material';

import {
  Email as EmailIcon,
  Lock as LockIcon,
  AutoAwesome
} from '@mui/icons-material';
import { GoogleOAuthProvider, GoogleLogin } from '@react-oauth/google';
import HeaderBar from '../../components/header/Header';
import { getBaseURL } from '../../helpers/axios';

import { CARD_BUTTON, CARD_ERRORS } from '../../constants/CardMessages';
import { createAppTheme } from '../../themes/CustomTheme';

// Define theme options type
type ThemeMode = 'light' | 'dark';

const Login: React.FC = () => {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [showError, setShowError] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);

  const GOOGLE_CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID;

  // Detect system preference for dark mode
  const prefersDarkMode = useMediaQuery('(prefers-color-scheme: dark)');
  const [mode, setMode] = useState<ThemeMode>(prefersDarkMode ? 'dark' : 'light');
  const theme = useMemo(() => createAppTheme(mode), [mode]);

  // Toggle theme
  const toggleTheme = () => {
    setMode((prevMode) => (prevMode === 'light' ? 'dark' : 'light'));
  };

  // Update error visibility with animation
  useEffect(() => {
    if (error) {
      setShowError(true);
    }
  }, [error]);

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    let data = {
      email: email,
      password: password
    };

    axios
      .post(`${getBaseURL()}/account/api/login/`, data)
      .then((res) => {
        localStorage.setItem("auth", JSON.stringify({
          access: res.data.access,
          refresh: res.data.refresh,
          user: res.data.user,
        }));
        navigate("/dashboard");
      })
      .catch((err) => {
        if (err.message) {
          setError(err.request?.response || 'Invalid credentials!');
        }
      });
  }

  const handleGoogleSuccess = async (credentialResponse: any) => {
    if (!credentialResponse?.credential) {
      setError('Google login failed. Please try again.');
      return;
    }

    setGoogleLoading(true);
    setError('');

    try {
      const response = await axios.post(`${getBaseURL()}/account/api/auth/google/`, {
        token: credentialResponse.credential
      });
      console.log(response)

      localStorage.setItem("auth", JSON.stringify({
        access: response.data.access,
        refresh: response.data.refresh,
        user: response.data.user,
      }));

      setGoogleLoading(false);
      navigate("/dashboard");

    } catch (err: any) {
      console.log(err);
      if (err.response?.data?.error) {
        setError(Array.isArray(err.response.data.error) ? err.response.data.error[0] : err.response.data.error);
      } else {
        setError('Google login failed. Please try again.');
      }
      setGoogleLoading(false);
    }
  };

  const handleGoogleError = () => {
    setError('Google login failed. Please try again.');
    setGoogleLoading(false);
  };

  const handleSignup = () => {
    navigate("/register");
  };

  const handleForgotPassword = () => {
    navigate("/forgot-password");
  };

  const handleBackToHome = () => {
    navigate("/dashboard");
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
                  Welcome Back
                </Typography>
                <Typography
                  variant="body1"
                  color="text.secondary"
                  align="center"
                  sx={{ mb: 4 }}
                >
                  Sign in to access your AI tools and workspace
                </Typography>

                <GoogleOAuthProvider clientId={GOOGLE_CLIENT_ID}>
                  {/* Google Login Button */}
                  <Box sx={{ mb: 3, display: 'flex', justifyContent: 'center' }}>
                    <GoogleLogin
                      onSuccess={handleGoogleSuccess}
                      onError={handleGoogleError}
                      useOneTap={false}
                      theme="outline"
                      size="large"
                      text="continue_with"
                      shape="rectangular"
                      logo_alignment="left"
                    />
                  </Box>

                  {/* Divider */}
                  <Box sx={{ display: 'flex', alignItems: 'center', mb: 3 }}>
                    <Divider sx={{ flex: 1 }} />
                    <Typography variant="body2" sx={{ px: 2, color: 'text.secondary' }}>
                      OR
                    </Typography>
                    <Divider sx={{ flex: 1 }} />
                  </Box>

                  {/* Email/Password Login Form */}
                  <form onSubmit={handleSubmit}>
                    <TextField
                      fullWidth
                      label="Email"
                      required
                      variant="outlined"
                      margin="normal"
                      InputProps={{
                        startAdornment: (
                          <InputAdornment position="start">
                            <EmailIcon color="primary" />
                          </InputAdornment>
                        ),
                        sx: {
                          borderRadius: 2,
                        }
                      }}
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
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
                      label="Password"
                      type="password"
                      required
                      variant="outlined"
                      margin="normal"
                      InputProps={{
                        startAdornment: (
                          <InputAdornment position="start">
                            <LockIcon color="primary" />
                          </InputAdornment>
                        ),
                        sx: {
                          borderRadius: 2,
                        }
                      }}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      sx={{
                        '& .MuiInputLabel-root': {
                          fontWeight: 500,
                        },
                        '& .MuiInputBase-input': {
                          fontWeight: 500,
                        }
                      }}
                    />

                    <Fade in={showError} timeout={500} unmountOnExit>
                      <Typography
                        variant="body2"
                        color="error"
                        align="center"
                        sx={{
                          mt: 2,
                          mb: 2,
                          fontWeight: 600,
                          padding: 1,
                          borderRadius: 1,
                          backgroundColor: mode === 'light' ? 'rgba(239, 68, 68, 0.1)' : 'rgba(239, 68, 68, 0.2)',
                        }}
                      >
                        {error || CARD_ERRORS.INVALID_ERROR}
                      </Typography>
                    </Fade>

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
                        {CARD_BUTTON.LOGIN}
                      </Button>
                    </Box>
                  </form>
                </GoogleOAuthProvider>

                <Box
                  sx={{
                    display: 'flex',
                    justifyContent: 'center',
                    alignItems: 'center',
                    mt: 3,
                    gap: 2
                  }}
                >
                  <Link
                    onClick={handleForgotPassword}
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
                    Forgot password?
                  </Link>
                  <Box sx={{ color: 'text.secondary' }}>|</Box>
                  <Link
                    onClick={handleSignup}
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
                    Register
                  </Link>
                </Box>

                <Typography
                  variant="body2"
                  color="text.secondary"
                  align="center"
                  sx={{ mt: 4 }}
                >
                  By signing in, you agree to our Terms of Service and Privacy Policy
                </Typography>
              </CardContent>
            </Card>
          </Fade>
        </Container>
      </Box>
    </ThemeProvider>
  );
};

export default Login;
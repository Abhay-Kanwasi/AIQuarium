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
  Snackbar,
  Alert
} from '@mui/material';

import {
  Email as EmailIcon,
  Lock as LockIcon,
  AutoAwesome,
  AccountCircle as AccountCircleIcon
} from '@mui/icons-material';

import { getBaseURL } from '../../helpers/axios';
import { CARD_BUTTON } from '../../constants/CardMessages';
import { createAppTheme } from '../../themes/CustomTheme';
import HeaderBar from '../../components/header/Header';

// Define theme options type
type ThemeMode = 'light' | 'dark';

const Register: React.FC = () => {
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [errors, setErrors] = useState<string[]>([]);
  const [showErrors, setShowErrors] = useState(false);
  const [formData, setFormData] = useState({
    tenant_name: '',
    email: '',
    password1: '',
    password2: ''
  });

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
    if (errors.length > 0) {
      setShowErrors(true);
    }
  }, [errors]);

  const handleSnackbarClose = () => {
    setOpen(false);
    navigate(`/activate/${formData.email}`);
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData({
      ...formData,
      [name]: value
    });
  };

  const handleLogin = () => {
    navigate("/login");
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const data = {
      tenant_name: formData.tenant_name,
      email: formData.email,
      password1: formData.password1,
      password2: formData.password2
    };

    axios
      .post(`${getBaseURL()}/api/register/`, data)
      .then((res) => {
        if (res.data.success) {
          setOpen(true);
        }
        localStorage.setItem("auth", JSON.stringify({
          access: res.data.access,
          refresh: res.data.refresh,
          user: res.data.user,
        }));
      })
      .catch((err) => {
        if (err.message) {
          const responseErrors = err.response?.data?.error;
          if (Array.isArray(responseErrors)) {
            setErrors(responseErrors);
          } else if (typeof responseErrors === 'string') {
            setErrors([responseErrors]);
          } else {
            setErrors(['An unexpected error occurred']);
          }
        }
      });
  };

  const handleBackToHome = () => {
    navigate("/");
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
        {/* Header */}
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
                  Create Account
                </Typography>

                <Typography
                  variant="body1"
                  color="text.secondary"
                  align="center"
                  sx={{ mb: 4 }}
                >
                  Sign up to start using our AI tools and workspace
                </Typography>

                <form onSubmit={handleSubmit}>
                  <TextField
                    fullWidth
                    label="Tenant Name"
                    required
                    variant="outlined"
                    margin="normal"
                    InputProps={{
                      startAdornment: (
                        <InputAdornment position="start">
                          <AccountCircleIcon color="primary" />
                        </InputAdornment>
                      ),
                      sx: {
                        borderRadius: 2,
                      }
                    }}
                    name="tenant_name"
                    value={formData.tenant_name}
                    onChange={handleChange}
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
                    name="email"
                    value={formData.email}
                    onChange={handleChange}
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
                    name="password1"
                    value={formData.password1}
                    onChange={handleChange}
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
                    name="password2"
                    value={formData.password2}
                    onChange={handleChange}
                    sx={{
                      '& .MuiInputLabel-root': {
                        fontWeight: 500,
                      },
                      '& .MuiInputBase-input': {
                        fontWeight: 500,
                      }
                    }}
                  />

                  {errors.length > 0 && (
                    <Fade in={showErrors} timeout={500} unmountOnExit>
                      <Box 
                        sx={{
                          mt: 2,
                          mb: 2,
                          padding: 2,
                          borderRadius: 2,
                          backgroundColor: mode === 'light' ? 'rgba(239, 68, 68, 0.1)' : 'rgba(239, 68, 68, 0.2)',
                        }}
                      >
                        {errors.map((errorMessage, index) => (
                          <Typography
                            key={index}
                            variant="body2"
                            color="error"
                            align="center"
                            sx={{ fontWeight: 600 }}
                          >
                            {errorMessage}
                          </Typography>
                        ))}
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
                      {CARD_BUTTON.REGISTER}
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
                    Already have an account?{' '}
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

                <Typography
                  variant="body2"
                  color="text.secondary"
                  align="center"
                  sx={{ mt: 4 }}
                >
                  By signing up, you agree to our Terms of Service and Privacy Policy
                </Typography>
              </CardContent>
            </Card>
          </Fade>
        </Container>
      </Box>

      <Snackbar
        open={open}
        autoHideDuration={6000}
        onClose={handleSnackbarClose}
        anchorOrigin={{ vertical: 'top', horizontal: 'center' }}
      >
        <Alert onClose={handleSnackbarClose} severity="success" sx={{ width: '100%' }}>
          Registration Successful
        </Alert>
      </Snackbar>
    </ThemeProvider>
  );
};

export default Register;
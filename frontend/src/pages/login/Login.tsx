import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import axios from 'axios';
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
  Container,
  Divider,
  Alert,
} from '@mui/material';
import { Email as EmailIcon, Lock as LockIcon, AutoAwesome } from '@mui/icons-material';
import { GoogleOAuthProvider, GoogleLogin } from '@react-oauth/google';

import { getBaseURL } from '../../helpers/axios';

const Login: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTo = (location.state as { from?: string })?.from || '/';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [googleLoading, setGoogleLoading] = useState(false);

  const GOOGLE_CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID;

  useEffect(() => {
    if (error) {
      const timer = setTimeout(() => setError(''), 5000);
      return () => clearTimeout(timer);
    }
  }, [error]);

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    axios
      .post(`${getBaseURL()}/account/api/login/`, { email, password })
      .then((res) => {
        localStorage.setItem('auth', JSON.stringify({
          access: res.data.access,
          refresh: res.data.refresh,
          user: res.data.user,
        }));
        navigate(redirectTo, { replace: true });
      })
      .catch((err) => {
        setError(err.request?.response || 'Invalid credentials!');
      });
  };

  const handleGoogleSuccess = async (credentialResponse: any) => {
    if (!credentialResponse?.credential) {
      setError('Google login failed. Please try again.');
      return;
    }
    setGoogleLoading(true);
    setError('');
    try {
      const response = await axios.post(`${getBaseURL()}/account/api/auth/google/`, {
        token: credentialResponse.credential,
      });
      localStorage.setItem('auth', JSON.stringify({
        access: response.data.access,
        refresh: response.data.refresh,
        user: response.data.user,
      }));
      setGoogleLoading(false);
      navigate(redirectTo, { replace: true });
    } catch (err: any) {
      const msg = err.response?.data?.error;
      setError(Array.isArray(msg) ? msg[0] : msg || 'Google login failed. Please try again.');
      setGoogleLoading(false);
    }
  };

  return (
    <Box sx={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', position: 'relative' }}>
      <div className="mesh-bg"><div className="mesh-orb3" /></div>
      <div className="dot-grid" />

      <Container
        component="main"
        maxWidth="sm"
        sx={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', py: 4, position: 'relative', zIndex: 1 }}
      >
        <Fade in timeout={600}>
          <Card
            elevation={0}
            sx={{
              width: '100%',
              maxWidth: 440,
              p: { xs: 2, sm: 3 },
              background: 'rgba(18, 18, 42, 0.6)',
              backdropFilter: 'blur(20px)',
              border: '1px solid rgba(99, 102, 241, 0.12)',
            }}
          >
            <CardContent sx={{ p: { xs: 1, sm: 2 } }}>
              <Box sx={{ textAlign: 'center', mb: 4 }}>
                <Box
                  sx={{
                    width: 64,
                    height: 64,
                    borderRadius: '50%',
                    background: 'linear-gradient(135deg, #6366f1, #a855f7)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    mx: 'auto',
                    mb: 2.5,
                    boxShadow: '0 0 30px rgba(99, 102, 241, 0.3)',
                  }}
                >
                  <AutoAwesome sx={{ fontSize: 32, color: '#fff' }} />
                </Box>
                <Typography variant="h4" fontWeight={700} gutterBottom className="gradient-text">
                  Welcome back
                </Typography>
                <Typography variant="body1" sx={{ color: '#94a3b8' }}>
                  Sign in to continue
                </Typography>
              </Box>

              <GoogleOAuthProvider clientId={GOOGLE_CLIENT_ID || ''}>
                <Box sx={{ mb: 3, display: 'flex', justifyContent: 'center' }}>
                  <GoogleLogin
                    onSuccess={handleGoogleSuccess}
                    onError={() => { setError('Google login failed.'); setGoogleLoading(false); }}
                    useOneTap={false}
                    theme="filled_black"
                    size="large"
                    text="continue_with"
                    shape="rectangular"
                    logo_alignment="left"
                  />
                </Box>
                <Box sx={{ display: 'flex', alignItems: 'center', mb: 3 }}>
                  <Divider sx={{ flex: 1 }} />
                  <Typography variant="caption" sx={{ px: 2, color: '#64748b', fontWeight: 500 }}>OR</Typography>
                  <Divider sx={{ flex: 1 }} />
                </Box>
              </GoogleOAuthProvider>

              <form onSubmit={handleSubmit}>
                <TextField
                  fullWidth
                  label="Email"
                  type="email"
                  required
                  margin="normal"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  InputProps={{
                    startAdornment: (
                      <InputAdornment position="start"><EmailIcon fontSize="small" sx={{ color: '#64748b' }} /></InputAdornment>
                    ),
                  }}
                />
                <TextField
                  fullWidth
                  label="Password"
                  type="password"
                  required
                  margin="normal"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  InputProps={{
                    startAdornment: (
                      <InputAdornment position="start"><LockIcon fontSize="small" sx={{ color: '#64748b' }} /></InputAdornment>
                    ),
                  }}
                />

                {error && (
                  <Fade in>
                    <Alert severity="error" sx={{ mt: 2 }} onClose={() => setError('')}>{error}</Alert>
                  </Fade>
                )}

                <Button
                  type="submit"
                  variant="contained"
                  fullWidth
                  size="large"
                  disabled={googleLoading}
                  sx={{ mt: 3, py: 1.5, fontSize: '1rem' }}
                >
                  Sign In
                </Button>
              </form>

              <Box sx={{ display: 'flex', justifyContent: 'center', gap: 2, mt: 3 }}>
                <Link onClick={() => navigate('/forgot-password')} sx={{ cursor: 'pointer', fontWeight: 500, textDecoration: 'none', fontSize: '0.875rem', color: '#818cf8' }}>
                  Forgot password?
                </Link>
                <Typography sx={{ color: '#475569' }}>|</Typography>
                <Link onClick={() => navigate('/register', { state: { from: redirectTo } })} sx={{ cursor: 'pointer', fontWeight: 500, textDecoration: 'none', fontSize: '0.875rem', color: '#818cf8' }}>
                  Create account
                </Link>
              </Box>

              <Typography variant="caption" align="center" display="block" sx={{ mt: 3, color: '#475569' }}>
                By signing in, you agree to our Terms of Service and Privacy Policy
              </Typography>
            </CardContent>
          </Card>
        </Fade>
      </Container>
    </Box>
  );
};

export default Login;

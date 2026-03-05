import React, { useState } from 'react';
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
  Snackbar,
  Alert,
} from '@mui/material';
import {
  Email as EmailIcon,
  Lock as LockIcon,
  AutoAwesome,
  AccountCircle as AccountCircleIcon,
} from '@mui/icons-material';

import { getBaseURL } from '../../helpers/axios';

const Register: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTo = (location.state as { from?: string })?.from || '/';

  const [successOpen, setSuccessOpen] = useState(false);
  const [errors, setErrors] = useState<string[]>([]);
  const [formData, setFormData] = useState({
    tenant_name: '',
    email: '',
    password1: '',
    password2: '',
  });

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrors([]);

    axios
      .post(`${getBaseURL()}/account/api/register/`, formData)
      .then((res) => {
        localStorage.setItem('auth', JSON.stringify({
          access: res.data.access,
          refresh: res.data.refresh,
          user: res.data.user,
        }));
        setSuccessOpen(true);
        setTimeout(() => navigate(redirectTo, { replace: true }), 1200);
      })
      .catch((err) => {
        const responseErrors = err.response?.data?.error;
        if (Array.isArray(responseErrors)) setErrors(responseErrors);
        else if (typeof responseErrors === 'string') setErrors([responseErrors]);
        else setErrors(['An unexpected error occurred']);
      });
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
                    background: 'linear-gradient(135deg, #a855f7, #6366f1)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    mx: 'auto',
                    mb: 2.5,
                    boxShadow: '0 0 30px rgba(168, 85, 247, 0.3)',
                  }}
                >
                  <AutoAwesome sx={{ fontSize: 32, color: '#fff' }} />
                </Box>
                <Typography variant="h4" fontWeight={700} gutterBottom className="gradient-text">
                  Create account
                </Typography>
                <Typography variant="body1" sx={{ color: '#94a3b8' }}>
                  Create an account to get started
                </Typography>
              </Box>

              <form onSubmit={handleSubmit}>
                <TextField
                  fullWidth
                  label="Organization Name"
                  name="tenant_name"
                  required
                  margin="normal"
                  value={formData.tenant_name}
                  onChange={handleChange}
                  InputProps={{
                    startAdornment: (
                      <InputAdornment position="start"><AccountCircleIcon fontSize="small" sx={{ color: '#64748b' }} /></InputAdornment>
                    ),
                  }}
                />
                <TextField
                  fullWidth
                  label="Email"
                  name="email"
                  type="email"
                  required
                  margin="normal"
                  value={formData.email}
                  onChange={handleChange}
                  InputProps={{
                    startAdornment: (
                      <InputAdornment position="start"><EmailIcon fontSize="small" sx={{ color: '#64748b' }} /></InputAdornment>
                    ),
                  }}
                />
                <TextField
                  fullWidth
                  label="Password"
                  name="password1"
                  type="password"
                  required
                  margin="normal"
                  value={formData.password1}
                  onChange={handleChange}
                  InputProps={{
                    startAdornment: (
                      <InputAdornment position="start"><LockIcon fontSize="small" sx={{ color: '#64748b' }} /></InputAdornment>
                    ),
                  }}
                />
                <TextField
                  fullWidth
                  label="Confirm Password"
                  name="password2"
                  type="password"
                  required
                  margin="normal"
                  value={formData.password2}
                  onChange={handleChange}
                  InputProps={{
                    startAdornment: (
                      <InputAdornment position="start"><LockIcon fontSize="small" sx={{ color: '#64748b' }} /></InputAdornment>
                    ),
                  }}
                />

                {errors.length > 0 && (
                  <Fade in>
                    <Alert severity="error" sx={{ mt: 2 }} onClose={() => setErrors([])}>
                      {errors.map((msg, i) => (
                        <Box key={i}>{msg}</Box>
                      ))}
                    </Alert>
                  </Fade>
                )}

                <Button type="submit" variant="contained" fullWidth size="large" sx={{ mt: 3, py: 1.5, fontSize: '1rem' }}>
                  Create Account
                </Button>
              </form>

              <Box sx={{ textAlign: 'center', mt: 3 }}>
                <Typography variant="body2" sx={{ color: '#94a3b8' }}>
                  Already have an account?{' '}
                  <Link onClick={() => navigate('/login', { state: { from: redirectTo } })} sx={{ cursor: 'pointer', fontWeight: 600, textDecoration: 'none', color: '#818cf8' }}>
                    Sign in
                  </Link>
                </Typography>
              </Box>

              <Typography variant="caption" align="center" display="block" sx={{ mt: 3, color: '#475569' }}>
                By creating an account, you agree to our Terms of Service and Privacy Policy
              </Typography>
            </CardContent>
          </Card>
        </Fade>
      </Container>

      <Snackbar open={successOpen} autoHideDuration={3000} anchorOrigin={{ vertical: 'top', horizontal: 'center' }}>
        <Alert severity="success" variant="filled">
          Account created! Redirecting...
        </Alert>
      </Snackbar>
    </Box>
  );
};

export default Register;

import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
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
  Alert,
} from '@mui/material';
import { Key as PasswordIcon, LockReset } from '@mui/icons-material';

import axiosService, { getBaseURL } from '../../helpers/axios';

const ForgotPassword: React.FC = () => {
  const navigate = useNavigate();

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    setError('');
    setSuccess('');

    axiosService
      .post(`${getBaseURL()}/account/api/forget_password/`, {
        current_password: currentPassword,
        new_password: newPassword,
        confirm_password: confirmPassword,
      })
      .then(() => {
        setSuccess('Password updated successfully!');
        setTimeout(() => navigate('/'), 2000);
      })
      .catch((err) => {
        setError(err.response?.data?.message || 'Something went wrong. Please try again.');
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
                    background: 'linear-gradient(135deg, #6366f1, #a855f7)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    mx: 'auto',
                    mb: 2.5,
                    boxShadow: '0 0 30px rgba(99, 102, 241, 0.3)',
                  }}
                >
                  <LockReset sx={{ fontSize: 32, color: '#fff' }} />
                </Box>
                <Typography variant="h4" fontWeight={700} gutterBottom className="gradient-text">
                  Reset Password
                </Typography>
                <Typography variant="body1" sx={{ color: '#94a3b8' }}>
                  Enter your current password and choose a new one
                </Typography>
              </Box>

              <form onSubmit={handleSubmit}>
                <TextField
                  fullWidth
                  label="Current Password"
                  type="password"
                  required
                  margin="normal"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  InputProps={{
                    startAdornment: (
                      <InputAdornment position="start"><PasswordIcon fontSize="small" sx={{ color: '#64748b' }} /></InputAdornment>
                    ),
                  }}
                />
                <TextField
                  fullWidth
                  label="New Password"
                  type="password"
                  required
                  margin="normal"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  InputProps={{
                    startAdornment: (
                      <InputAdornment position="start"><PasswordIcon fontSize="small" sx={{ color: '#64748b' }} /></InputAdornment>
                    ),
                  }}
                />
                <TextField
                  fullWidth
                  label="Confirm New Password"
                  type="password"
                  required
                  margin="normal"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  InputProps={{
                    startAdornment: (
                      <InputAdornment position="start"><PasswordIcon fontSize="small" sx={{ color: '#64748b' }} /></InputAdornment>
                    ),
                  }}
                />

                {(error || success) && (
                  <Fade in>
                    <Alert
                      severity={error ? 'error' : 'success'}
                      sx={{ mt: 2 }}
                      onClose={() => { setError(''); setSuccess(''); }}
                    >
                      {error || success}
                    </Alert>
                  </Fade>
                )}

                <Button type="submit" variant="contained" fullWidth size="large" sx={{ mt: 3, py: 1.5, fontSize: '1rem' }}>
                  Update Password
                </Button>
              </form>

              <Box sx={{ textAlign: 'center', mt: 3 }}>
                <Typography variant="body2" sx={{ color: '#94a3b8' }}>
                  Remember your password?{' '}
                  <Link onClick={() => navigate('/login')} sx={{ cursor: 'pointer', fontWeight: 600, textDecoration: 'none', color: '#818cf8' }}>
                    Sign in
                  </Link>
                </Typography>
              </Box>
            </CardContent>
          </Card>
        </Fade>
      </Container>
    </Box>
  );
};

export default ForgotPassword;

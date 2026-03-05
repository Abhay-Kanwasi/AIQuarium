import React from 'react';
import { GoogleOAuthProvider, GoogleLogin } from '@react-oauth/google';

interface GoogleLoginButtonProps {
  onSuccess: (token: string) => void;
  onError: (error: any) => void;
}

const GoogleLoginButton: React.FC<GoogleLoginButtonProps> = ({ onSuccess, onError }) => {
  const handleGoogleSuccess = (credentialResponse: any) => {
    if (credentialResponse?.credential) {
      onSuccess(credentialResponse.credential);
    } else {
      onError('No credential received');
    }
  };

  return (
    <GoogleLogin
      onSuccess={handleGoogleSuccess}
      onError={() => onError('Google login failed')}
      useOneTap
      theme="outline"
      size="large"
      text="continue_with"
      shape="rectangular"
    />
  );
};

interface GoogleLoginWrapperProps {
  onSuccess: (token: string) => void;
  onError: (error: any) => void;
}

const GoogleLoginWrapper: React.FC<GoogleLoginWrapperProps> = ({ onSuccess, onError }) => {
  const clientId = import.meta.env.VITE_GOOGLE_CLIENT_ID;
  const isPlaceholderClientId = !clientId || clientId === 'your-google-client-id';
  if (isPlaceholderClientId) {
    return null;
  }

  return (
    <GoogleOAuthProvider clientId={clientId}>
      <GoogleLoginButton onSuccess={onSuccess} onError={onError} />
    </GoogleOAuthProvider>
  );
};

export default GoogleLoginWrapper;

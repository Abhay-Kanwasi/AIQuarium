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

  const handleGoogleError = () => {
    onError('Google login failed');
  };

  return (
    <GoogleLogin
      onSuccess={handleGoogleSuccess}
      onError={handleGoogleError}
      useOneTap
      theme="outline"
      size="large"
      text="continue_with"
      shape="rectangular"
    />
  );
};

// Wrapper component with provider
interface GoogleLoginWrapperProps {
  onSuccess: (token: string) => void;
  onError: (error: any) => void;
}

const GoogleLoginWrapper: React.FC<GoogleLoginWrapperProps> = ({ onSuccess, onError }) => {
  return (
    <GoogleOAuthProvider clientId="your-google-client-id.apps.googleusercontent.com">
      <GoogleLoginButton onSuccess={onSuccess} onError={onError} />
    </GoogleOAuthProvider>
  );
};

export default GoogleLoginWrapper;
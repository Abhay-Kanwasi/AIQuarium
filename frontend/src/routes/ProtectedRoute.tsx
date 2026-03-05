import type { ReactNode } from 'react';
import { Navigate } from 'react-router-dom';

interface ProtectedRouteProps {
  children: ReactNode;
}

function ProtectedRoute({ children }: ProtectedRouteProps) {
  try {
    const auth = JSON.parse(localStorage.getItem('auth') || 'null');
    return auth?.access ? <>{children}</> : <Navigate to="/login" />;
  } catch {
    return <Navigate to="/login" />;
  }
}

export default ProtectedRoute;

import type { ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router-dom';

interface ProtectedRouteProps {
  children: ReactNode;
}

function ProtectedRoute({ children }: ProtectedRouteProps) {
  const location = useLocation();
  try {
    const auth = JSON.parse(localStorage.getItem('auth') || 'null');
    if (auth?.access) return <>{children}</>;
    return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  } catch {
    return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  }
}

export default ProtectedRoute;

// components/ProtectedRoute.jsx
import { Navigate, Outlet } from 'react-router-dom';
import { AuthProvider, useAuth } from '../context/auth-context';

function ProtectedRoute() {
  const { isAuthenticated } = useAuth();

  // 未登录则跳转到登录页
  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  // 已登录则渲染子路由（Dashboard）
  return <Outlet />;
}

export default ProtectedRoute;
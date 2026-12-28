import { useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { ToastProvider } from './context/ToastContext';
import { AuthProvider, useAuth } from './context/AuthContext';
import { DataProvider, useData } from './context/DataContext';
import RequireAuth from './components/auth/RequireAuth';
import Layout from './components/layout/Layout';
import Dashboard from './pages/Dashboard';
import Applications from './pages/Applications';
import People from './pages/People';
import DailyActivity from './pages/DailyActivity';
import Settings from './pages/Settings';
import Login from './pages/Login';
import Register from './pages/Register';

function ThemeLoader({ children }) {
  const { preferences } = useData();
  useEffect(() => {
    document.documentElement.setAttribute('data-bs-theme', preferences.theme || 'light');
  }, [preferences.theme]);
  return children;
}

function AuthedApp() {
  const { user } = useAuth();
  // Mount DataProvider only when authed (so it doesn't fetch while logged out)
  if (!user) return null;
  return (
    <DataProvider>
      <ThemeLoader>
        <Routes>
          <Route path="/" element={<Layout />}>
            <Route index element={<Dashboard />} />
            <Route path="applications" element={<Applications />} />
            <Route path="people" element={<People />} />
            <Route path="daily-activity" element={<DailyActivity />} />
            <Route path="settings" element={<Settings />} />
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </ThemeLoader>
    </DataProvider>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <ToastProvider>
        <AuthProvider>
          <Routes>
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            <Route
              path="/*"
              element={
                <RequireAuth>
                  <AuthedApp />
                </RequireAuth>
              }
            />
          </Routes>
        </AuthProvider>
      </ToastProvider>
    </BrowserRouter>
  );
}
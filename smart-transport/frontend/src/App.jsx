import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import DashboardLayout from './layouts/DashboardLayout';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Orders from './pages/Orders';
import Fleet from './pages/Fleet';
import Drivers from './pages/Drivers';
import RoutesPage from './pages/Routes';
import Tracking from './pages/Tracking';
import Analytics from './pages/Analytics';
import Sustainability from './pages/Sustainability';
import Settings from './pages/Settings';
import CSVUpload from './pages/CSVUpload';

function ProtectedRoute({ children }) {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-teal-600"></div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  return children;
}

function AppRoutes() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/" element={
        <ProtectedRoute>
          <DashboardLayout />
        </ProtectedRoute>
      }>
        <Route index element={<Dashboard />} />
        <Route path="orders" element={<Orders />} />
        <Route path="fleet" element={<Fleet />} />
        <Route path="drivers" element={<Drivers />} />
        <Route path="routes" element={<RoutesPage />} />
        <Route path="tracking" element={<Tracking />} />
        <Route path="analytics" element={<Analytics />} />
        <Route path="sustainability" element={<Sustainability />} />
        <Route path="settings" element={<Settings />} />
        <Route path="csv" element={<CSVUpload />} />
      </Route>
    </Routes>
  );
}

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
import { NavLink, Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
  LayoutDashboard,
  Package,
  Truck,
  Users,
  Route,
  MapPin,
  BarChart3,
  Leaf,
  Settings,
  LogOut,
  Bell,
  FileSpreadsheet
} from 'lucide-react';
import { useState, useEffect } from 'react';
import { alertsAPI } from '../services';

const navItems = [
  { path: '/', label: 'Dashboard', icon: LayoutDashboard },
  { path: '/orders', label: 'Orders', icon: Package },
  { path: '/fleet', label: 'Fleet', icon: Truck },
  { path: '/drivers', label: 'Drivers', icon: Users },
  { path: '/routes', label: 'Routes', icon: Route },
  { path: '/tracking', label: 'Tracking', icon: MapPin },
  { path: '/csv', label: 'CSV Import', icon: FileSpreadsheet },
  { path: '/analytics', label: 'Analytics', icon: BarChart3 },
  { path: '/sustainability', label: 'Sustainability', icon: Leaf },
  { path: '/settings', label: 'Settings', icon: Settings },
];

const roleLabels = {
  admin: 'Administrator',
  dispatcher: 'Dispatcher',
  driver: 'Driver',
  warehouse: 'Warehouse',
  analyst: 'Analyst',
  management: 'Management'
};

export default function DashboardLayout() {
  const { user, logout } = useAuth();
  const [unreadAlerts, setUnreadAlerts] = useState(0);

  useEffect(() => {
    const fetchUnread = async () => {
      try {
        const response = await alertsAPI.getUnreadCount();
        setUnreadAlerts(response.data.unread_count);
      } catch (error) {
        console.error('Failed to fetch unread alerts:', error);
      }
    };
    fetchUnread();
    const interval = setInterval(fetchUnread, 60000); // Poll every minute
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="flex h-screen bg-gray-50">
      {/* Sidebar */}
      <aside className="sidebar w-64 bg-navy-900 text-white flex flex-col">
        <div className="p-4 border-b border-navy-700">
          <h1 className="text-xl font-bold text-teal-400">Siam Logistics</h1>
          <p className="text-sm text-navy-300">Smart Transport System</p>
        </div>

        <nav className="flex-1 p-4">
          <ul className="space-y-1">
            {navItems.map((item) => (
              <li key={item.path}>
                <NavLink
                  to={item.path}
                  end={item.path === '/'}
                  className={({ isActive }) =>
                    `flex items-center gap-3 px-4 py-2.5 rounded-md transition-colors ${
                      isActive
                        ? 'bg-teal-600 text-white'
                        : 'text-navy-200 hover:bg-navy-800 hover:text-white'
                    }`
                  }
                >
                  <item.icon size={20} />
                  <span>{item.label}</span>
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>

        <div className="p-4 border-t border-navy-700">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-10 h-10 rounded-full bg-teal-600 flex items-center justify-center">
              <span className="text-white font-medium">
                {user?.first_name?.[0]}{user?.last_name?.[0]}
              </span>
            </div>
            <div>
              <p className="font-medium text-sm">{user?.first_name} {user?.last_name}</p>
              <p className="text-xs text-navy-400">{roleLabels[user?.role] || user?.role}</p>
            </div>
          </div>
          <button
            onClick={logout}
            className="flex items-center gap-2 w-full px-4 py-2 text-sm text-navy-300 hover:text-white hover:bg-navy-800 rounded-md transition-colors"
          >
            <LogOut size={16} />
            <span>Logout</span>
          </button>
        </div>
      </aside>

      {/* Main content */}
      <main className="flex-1 flex flex-col overflow-hidden">
        {/* Header */}
        <header className="bg-white border-b border-gray-200 px-6 py-4 flex items-center justify-between">
          <h2 className="text-lg font-semibold text-navy-900">
            Welcome back, {user?.first_name}
          </h2>
          <div className="flex items-center gap-4">
            <button className="relative p-2 text-gray-600 hover:text-navy-900">
              <Bell size={20} />
              {unreadAlerts > 0 && (
                <span className="absolute -top-1 -right-1 w-5 h-5 bg-red-500 text-white text-xs rounded-full flex items-center justify-center">
                  {unreadAlerts > 9 ? '9+' : unreadAlerts}
                </span>
              )}
            </button>
          </div>
        </header>

        {/* Page content */}
        <div className="flex-1 overflow-auto p-6">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
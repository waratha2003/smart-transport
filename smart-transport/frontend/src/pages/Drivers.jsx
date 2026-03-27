import { useState, useEffect } from 'react';
import { driversAPI } from '../services';
import { Plus, Search, User, Star } from 'lucide-react';

const statusColors = {
  available: 'badge-success',
  driving: 'badge-info',
  off_duty: 'badge-warning',
  inactive: 'badge-error'
};

export default function Drivers() {
  const [drivers, setDrivers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({ status: '' });
  const [stats, setStats] = useState(null);

  useEffect(() => {
    fetchDrivers();
    fetchStats();
  }, [filters]);

  const fetchDrivers = async () => {
    try {
      setLoading(true);
      const response = await driversAPI.getAll(filters);
      setDrivers(response.data.data || []);
    } catch (error) {
      console.error('Failed to fetch drivers:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchStats = async () => {
    try {
      const response = await driversAPI.getStats();
      setStats(response.data);
    } catch (error) {
      console.error('Failed to fetch stats:', error);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-navy-900">Drivers</h1>
          <p className="text-gray-600">Manage driver performance and assignments</p>
        </div>
        <button className="btn-primary flex items-center gap-2">
          <Plus size={18} />
          Add Driver
        </button>
      </div>

      {/* Stats Cards */}
      {stats && (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="card flex items-center gap-4">
            <div className="p-3 bg-teal-50 rounded-lg">
              <User className="text-teal-600" size={24} />
            </div>
            <div>
              <p className="text-sm text-gray-600">Total Drivers</p>
              <p className="text-2xl font-bold text-navy-900">{stats.total_drivers}</p>
            </div>
          </div>
          <div className="card flex items-center gap-4">
            <div className="p-3 bg-green-50 rounded-lg">
              <User className="text-green-600" size={24} />
            </div>
            <div>
              <p className="text-sm text-gray-600">Available</p>
              <p className="text-2xl font-bold text-navy-900">{stats.available}</p>
            </div>
          </div>
          <div className="card flex items-center gap-4">
            <div className="p-3 bg-yellow-50 rounded-lg">
              <Star className="text-yellow-600" size={24} />
            </div>
            <div>
              <p className="text-sm text-gray-600">Avg Safety Score</p>
              <p className="text-2xl font-bold text-navy-900">{Math.round(stats.avg_safety_score)}</p>
            </div>
          </div>
          <div className="card flex items-center gap-4">
            <div className="p-3 bg-blue-50 rounded-lg">
              <Star className="text-blue-600" size={24} />
            </div>
            <div>
              <p className="text-sm text-gray-600">Avg On-Time Rate</p>
              <p className="text-2xl font-bold text-navy-900">{Math.round(stats.avg_on_time_rate)}%</p>
            </div>
          </div>
        </div>
      )}

      {/* Filters */}
      <div className="card">
        <div className="flex flex-wrap gap-4">
          <select
            className="input-field w-48"
            value={filters.status}
            onChange={(e) => setFilters({ ...filters, status: e.target.value })}
          >
            <option value="">All Status</option>
            <option value="available">Available</option>
            <option value="driving">Driving</option>
            <option value="off_duty">Off Duty</option>
            <option value="inactive">Inactive</option>
          </select>
        </div>
      </div>

      {/* Drivers Table */}
      <div className="card">
        {loading ? (
          <div className="flex items-center justify-center h-64">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-teal-600"></div>
          </div>
        ) : (
          <div className="table-container">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Employee ID</th>
                  <th>Name</th>
                  <th>Vehicle</th>
                  <th>Status</th>
                  <th>Safety Score</th>
                  <th>On-Time Rate</th>
                  <th>Total Deliveries</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {drivers.map((driver) => (
                  <tr key={driver.id}>
                    <td className="font-medium">{driver.employee_id}</td>
                    <td>{driver.first_name} {driver.last_name}</td>
                    <td>{driver.vehicle_code || 'Unassigned'}</td>
                    <td>
                      <span className={`badge ${statusColors[driver.status]}`}>
                        {driver.status.replace('_', ' ')}
                      </span>
                    </td>
                    <td>
                      <div className="flex items-center gap-2">
                        <div className="w-16 h-2 bg-gray-200 rounded-full">
                          <div
                            className={`h-full rounded-full ${driver.safety_score >= 80 ? 'bg-green-500' : 'bg-yellow-500'}`}
                            style={{ width: `${driver.safety_score}%` }}
                          ></div>
                        </div>
                        <span>{driver.safety_score}</span>
                      </div>
                    </td>
                    <td>{Math.round(driver.on_time_delivery_rate)}%</td>
                    <td>{driver.total_deliveries}</td>
                    <td>
                      <div className="flex gap-2">
                        <button className="text-teal-600 hover:text-teal-700 text-sm">View</button>
                        <button className="text-blue-600 hover:text-blue-700 text-sm">Edit</button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
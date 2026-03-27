import { useState, useEffect } from 'react';
import { vehiclesAPI } from '../services';
import { Plus, Search, Truck, Wrench } from 'lucide-react';

const statusColors = {
  available: 'badge-success',
  in_use: 'badge-info',
  maintenance: 'badge-warning',
  inactive: 'badge-error'
};

export default function Fleet() {
  const [vehicles, setVehicles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({ status: '', type: '' });
  const [stats, setStats] = useState(null);

  useEffect(() => {
    fetchVehicles();
    fetchStats();
  }, [filters]);

  const fetchVehicles = async () => {
    try {
      setLoading(true);
      const response = await vehiclesAPI.getAll(filters);
      setVehicles(response.data.data || []);
    } catch (error) {
      console.error('Failed to fetch vehicles:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchStats = async () => {
    try {
      const response = await vehiclesAPI.getStats();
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
          <h1 className="text-2xl font-bold text-navy-900">Fleet Management</h1>
          <p className="text-gray-600">Manage vehicles and maintenance</p>
        </div>
        <button className="btn-primary flex items-center gap-2">
          <Plus size={18} />
          Add Vehicle
        </button>
      </div>

      {/* Stats Cards */}
      {stats && (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="card flex items-center gap-4">
            <div className="p-3 bg-teal-50 rounded-lg">
              <Truck className="text-teal-600" size={24} />
            </div>
            <div>
              <p className="text-sm text-gray-600">Total Vehicles</p>
              <p className="text-2xl font-bold text-navy-900">{stats.total_vehicles}</p>
            </div>
          </div>
          <div className="card flex items-center gap-4">
            <div className="p-3 bg-green-50 rounded-lg">
              <Truck className="text-green-600" size={24} />
            </div>
            <div>
              <p className="text-sm text-gray-600">Available</p>
              <p className="text-2xl font-bold text-navy-900">{stats.available}</p>
            </div>
          </div>
          <div className="card flex items-center gap-4">
            <div className="p-3 bg-blue-50 rounded-lg">
              <Truck className="text-blue-600" size={24} />
            </div>
            <div>
              <p className="text-sm text-gray-600">In Use</p>
              <p className="text-2xl font-bold text-navy-900">{stats.in_use}</p>
            </div>
          </div>
          <div className="card flex items-center gap-4">
            <div className="p-3 bg-yellow-50 rounded-lg">
              <Wrench className="text-yellow-600" size={24} />
            </div>
            <div>
              <p className="text-sm text-gray-600">Maintenance</p>
              <p className="text-2xl font-bold text-navy-900">{stats.maintenance}</p>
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
            <option value="in_use">In Use</option>
            <option value="maintenance">Maintenance</option>
            <option value="inactive">Inactive</option>
          </select>
          <select
            className="input-field w-48"
            value={filters.type}
            onChange={(e) => setFilters({ ...filters, type: e.target.value })}
          >
            <option value="">All Types</option>
            <option value="truck">Truck</option>
            <option value="van">Van</option>
            <option value="motorcycle">Motorcycle</option>
            <option value="container">Container</option>
          </select>
        </div>
      </div>

      {/* Vehicles Table */}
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
                  <th>Vehicle Code</th>
                  <th>Plate Number</th>
                  <th>Type</th>
                  <th>Capacity</th>
                  <th>Fuel Type</th>
                  <th>Efficiency</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {vehicles.map((vehicle) => (
                  <tr key={vehicle.id}>
                    <td className="font-medium">{vehicle.vehicle_code}</td>
                    <td>{vehicle.plate_number}</td>
                    <td className="capitalize">{vehicle.vehicle_type}</td>
                    <td>{vehicle.capacity_weight} kg / {vehicle.capacity_volume} m³</td>
                    <td className="capitalize">{vehicle.fuel_type}</td>
                    <td>{vehicle.fuel_efficiency_km_per_l} km/L</td>
                    <td>
                      <span className={`badge ${statusColors[vehicle.status]}`}>
                        {vehicle.status.replace('_', ' ')}
                      </span>
                    </td>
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
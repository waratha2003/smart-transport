import { useState, useEffect } from 'react';
import { routesAPI } from '../services';
import { Plus, MapPin, Route as RouteIcon } from 'lucide-react';

export default function Routes() {
  const [routes, setRoutes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [optimizeStops, setOptimizeStops] = useState([]);
  const [optimizedResult, setOptimizedResult] = useState(null);

  useEffect(() => {
    fetchRoutes();
  }, []);

  const fetchRoutes = async () => {
    try {
      setLoading(true);
      const response = await routesAPI.getAll();
      setRoutes(response.data.data || []);
    } catch (error) {
      console.error('Failed to fetch routes:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleOptimizeRoute = async () => {
    if (optimizeStops.length < 2) {
      alert('Add at least 2 stops to optimize');
      return;
    }
    try {
      const response = await routesAPI.optimize(optimizeStops);
      setOptimizedResult(response.data);
    } catch (error) {
      console.error('Failed to optimize route:', error);
    }
  };

  const addStop = () => {
    setOptimizeStops([
      ...optimizeStops,
      { lat: 13.7563 + Math.random() * 0.1, lng: 100.5018 + Math.random() * 0.1, name: `Stop ${optimizeStops.length + 1}` }
    ]);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-navy-900">Routes</h1>
          <p className="text-gray-600">Manage and optimize delivery routes</p>
        </div>
        <button className="btn-primary flex items-center gap-2">
          <Plus size={18} />
          New Route
        </button>
      </div>

      {/* Route Optimizer */}
      <div className="card">
        <h3 className="text-lg font-semibold text-navy-900 mb-4">Route Optimizer</h3>
        <p className="text-sm text-gray-600 mb-4">
          Add stops to optimize the delivery sequence using nearest neighbor algorithm.
        </p>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div>
            <h4 className="font-medium mb-2">Stops ({optimizeStops.length})</h4>
            <div className="space-y-2 max-h-64 overflow-y-auto">
              {optimizeStops.map((stop, index) => (
                <div key={index} className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg">
                  <div className="w-8 h-8 bg-teal-600 text-white rounded-full flex items-center justify-center font-medium">
                    {index + 1}
                  </div>
                  <div className="flex-1">
                    <p className="font-medium">{stop.name}</p>
                    <p className="text-sm text-gray-500">{stop.lat.toFixed(4)}, {stop.lng.toFixed(4)}</p>
                  </div>
                  <button
                    className="text-red-600 hover:text-red-700"
                    onClick={() => setOptimizeStops(optimizeStops.filter((_, i) => i !== index))}
                  >
                    Remove
                  </button>
                </div>
              ))}
            </div>
            <div className="flex gap-2 mt-4">
              <button className="btn-secondary" onClick={addStop}>
                Add Stop
              </button>
              <button
                className="btn-primary"
                onClick={handleOptimizeRoute}
                disabled={optimizeStops.length < 2}
              >
                Optimize Route
              </button>
            </div>
          </div>

          {optimizedResult && (
            <div>
              <h4 className="font-medium mb-2">Optimized Result</h4>
              <div className="bg-green-50 p-4 rounded-lg">
                <div className="grid grid-cols-2 gap-4 mb-4">
                  <div>
                    <p className="text-sm text-gray-600">Total Distance</p>
                    <p className="text-xl font-bold text-navy-900">
                      {optimizedResult.total_distance_km} km
                    </p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-600">Est. Time</p>
                    <p className="text-xl font-bold text-navy-900">
                      {optimizedResult.estimated_time_minutes} min
                    </p>
                  </div>
                </div>
                <h5 className="font-medium mb-2">Optimized Sequence:</h5>
                <div className="space-y-2">
                  {optimizedResult.optimized_route.map((stop, index) => (
                    <div key={index} className="flex items-center gap-2">
                      <span className="w-6 h-6 bg-teal-600 text-white rounded-full flex items-center justify-center text-sm">
                        {index + 1}
                      </span>
                      <span>{stop.name}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Routes List */}
      <div className="card">
        <h3 className="text-lg font-semibold text-navy-900 mb-4">Defined Routes</h3>
        {loading ? (
          <div className="flex items-center justify-center h-64">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-teal-600"></div>
          </div>
        ) : (
          <div className="table-container">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Route Code</th>
                  <th>Name</th>
                  <th>Origin</th>
                  <th>Destination</th>
                  <th>Distance</th>
                  <th>Est. Duration</th>
                  <th>Difficulty</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {routes.map((route) => (
                  <tr key={route.id}>
                    <td className="font-medium">{route.route_code}</td>
                    <td>{route.name}</td>
                    <td>{route.origin_name}</td>
                    <td>{route.destination_name || 'N/A'}</td>
                    <td>{route.total_distance_km} km</td>
                    <td>{route.estimated_duration_minutes} min</td>
                    <td>
                      <div className="flex items-center gap-2">
                        <div className="w-16 h-2 bg-gray-200 rounded-full">
                          <div
                            className={`h-full rounded-full ${route.difficulty_score <= 2 ? 'bg-green-500' : route.difficulty_score <= 4 ? 'bg-yellow-500' : 'bg-red-500'}`}
                            style={{ width: `${(route.difficulty_score / 5) * 100}%` }}
                          ></div>
                        </div>
                        <span>{route.difficulty_score}/5</span>
                      </div>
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
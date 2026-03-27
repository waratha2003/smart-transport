import { useState, useEffect } from 'react';
import { analyticsAPI } from '../services';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  BarChart,
  Bar,
  Legend
} from 'recharts';
import { TrendingUp, TrendingDown, BarChart3 } from 'lucide-react';

export default function Analytics() {
  const [loading, setLoading] = useState(true);
  const [period, setPeriod] = useState('month');
  const [metric, setMetric] = useState('deliveries');
  const [trendData, setTrendData] = useState([]);
  const [topPerformers, setTopPerformers] = useState({ drivers: [], vehicles: [], routes: [] });

  useEffect(() => {
    fetchData();
  }, [period, metric]);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [trendsRes, driversRes, vehiclesRes] = await Promise.all([
        analyticsAPI.getTrends({ metric, period }),
        analyticsAPI.getTopPerformers({ type: 'drivers' }),
        analyticsAPI.getTopPerformers({ type: 'vehicles' })
      ]);
      setTrendData(trendsRes.data.data || []);
      setTopPerformers({
        drivers: driversRes.data.data || [],
        vehicles: vehiclesRes.data.data || []
      });
    } catch (error) {
      console.error('Failed to fetch analytics:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-navy-900">Analytics</h1>
          <p className="text-gray-600">Performance insights and trends</p>
        </div>
        <div className="flex gap-2">
          {['week', 'month', 'quarter', 'year'].map((p) => (
            <button
              key={p}
              onClick={() => setPeriod(p)}
              className={`px-4 py-2 rounded-md text-sm font-medium ${
                period === p
                  ? 'bg-teal-600 text-white'
                  : 'bg-white text-gray-700 hover:bg-gray-50'
              }`}
            >
              {p.charAt(0).toUpperCase() + p.slice(1)}
            </button>
          ))}
        </div>
      </div>

      {/* Metric Selector */}
      <div className="card">
        <div className="flex gap-4 mb-4">
          {['deliveries', 'orders', 'carbon', 'fuel'].map((m) => (
            <button
              key={m}
              onClick={() => setMetric(m)}
              className={`px-4 py-2 rounded-md text-sm font-medium ${
                metric === m
                  ? 'bg-teal-600 text-white'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              {m.charAt(0).toUpperCase() + m.slice(1)}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="flex items-center justify-center h-64">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-teal-600"></div>
          </div>
        ) : (
          <div className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={trendData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="date" tick={{ fontSize: 10 }} />
                <YAxis />
                <Tooltip />
                <Legend />
                <Line
                  type="monotone"
                  dataKey="count"
                  stroke="#14b8a6"
                  strokeWidth={2}
                  name={metric}
                />
                {trendData[0]?.completed && (
                  <Line
                    type="monotone"
                    dataKey="completed"
                    stroke="#0d9488"
                    strokeWidth={2}
                    name="Completed"
                  />
                )}
                {trendData[0]?.avg_time && (
                  <Line
                    type="monotone"
                    dataKey="avg_time"
                    stroke="#102a43"
                    strokeWidth={2}
                    name="Avg Time"
                  />
                )}
              </LineChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>

      {/* Top Performers */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Top Drivers */}
        <div className="card">
          <h3 className="text-lg font-semibold text-navy-900 mb-4">Top Drivers</h3>
          <div className="space-y-3">
            {topPerformers.drivers.slice(0, 5).map((driver, index) => (
              <div key={driver.id} className="flex items-center gap-4 p-3 bg-gray-50 rounded-lg">
                <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold ${
                  index === 0 ? 'bg-yellow-500 text-white' :
                  index === 1 ? 'bg-gray-400 text-white' :
                  index === 2 ? 'bg-amber-600 text-white' :
                  'bg-gray-200 text-gray-700'
                }`}>
                  {index + 1}
                </div>
                <div className="flex-1">
                  <p className="font-medium">{driver.first_name} {driver.last_name}</p>
                  <p className="text-sm text-gray-500">
                    {driver.total_deliveries} deliveries
                  </p>
                </div>
                <div className="text-right">
                  <p className="font-bold text-teal-600">{Math.round(driver.on_time_delivery_rate)}%</p>
                  <p className="text-xs text-gray-500">On-Time Rate</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Top Vehicles */}
        <div className="card">
          <h3 className="text-lg font-semibold text-navy-900 mb-4">Top Vehicles</h3>
          <div className="space-y-3">
            {topPerformers.vehicles.slice(0, 5).map((vehicle, index) => (
              <div key={vehicle.id} className="flex items-center gap-4 p-3 bg-gray-50 rounded-lg">
                <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold ${
                  index === 0 ? 'bg-yellow-500 text-white' :
                  index === 1 ? 'bg-gray-400 text-white' :
                  index === 2 ? 'bg-amber-600 text-white' :
                  'bg-gray-200 text-gray-700'
                }`}>
                  {index + 1}
                </div>
                <div className="flex-1">
                  <p className="font-medium">{vehicle.vehicle_code}</p>
                  <p className="text-sm text-gray-500 capitalize">{vehicle.vehicle_type}</p>
                </div>
                <div className="text-right">
                  <p className="font-bold text-teal-600">{vehicle.delivery_count}</p>
                  <p className="text-xs text-gray-500">Deliveries</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Performance Insights */}
      <div className="card">
        <h3 className="text-lg font-semibold text-navy-900 mb-4">Performance Insights</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="p-4 bg-green-50 rounded-lg">
            <div className="flex items-center gap-2 mb-2">
              <TrendingUp className="text-green-600" size={20} />
              <span className="font-medium text-green-800">Strengths</span>
            </div>
            <ul className="text-sm text-green-700 space-y-1">
              <li>• High on-time delivery rate on Route A</li>
              <li>• Fuel efficiency above target by 8%</li>
              <li>• Driver safety scores improved 12%</li>
            </ul>
          </div>
          <div className="p-4 bg-yellow-50 rounded-lg">
            <div className="flex items-center gap-2 mb-2">
              <TrendingDown className="text-yellow-600" size={20} />
              <span className="font-medium text-yellow-800">Areas to Improve</span>
            </div>
            <ul className="text-sm text-yellow-700 space-y-1">
              <li>• Delay rate increased on urban routes</li>
              <li>• Vehicle utilization below target</li>
              <li>• Maintenance costs up 5%</li>
            </ul>
          </div>
          <div className="p-4 bg-blue-50 rounded-lg">
            <div className="flex items-center gap-2 mb-2">
              <BarChart3 className="text-blue-600" size={20} />
              <span className="font-medium text-blue-800">Recommendations</span>
            </div>
            <ul className="text-sm text-blue-700 space-y-1">
              <li>• Optimize Route B scheduling</li>
              <li>• Add buffer time for peak hours</li>
              <li>• Schedule preventive maintenance</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
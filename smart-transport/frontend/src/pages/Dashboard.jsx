import { useState, useEffect } from 'react';
import { analyticsAPI, deliveriesAPI, ordersAPI, vehiclesAPI, driversAPI, carbonAPI } from '../services';
import {
  TrendingUp,
  TrendingDown,
  Package,
  Truck,
  Users,
  Clock,
  Fuel,
  Leaf,
  DollarSign,
  AlertTriangle
} from 'lucide-react';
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
  PieChart,
  Pie,
  Cell
} from 'recharts';

const COLORS = ['#14b8a6', '#0d9488', '#0f766e', '#115e59', '#134e4a', '#102a43'];

function KPICard({ title, value, subtitle, icon: Icon, trend, color = 'teal' }) {
  const colorClasses = {
    teal: 'bg-teal-50 text-teal-600',
    navy: 'bg-navy-50 text-navy-600',
    green: 'bg-green-50 text-green-600',
    red: 'bg-red-50 text-red-600',
    yellow: 'bg-yellow-50 text-yellow-600'
  };

  return (
    <div className="kpi-card">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm text-gray-600">{title}</p>
          <p className="text-2xl font-bold text-navy-900 mt-1">{value}</p>
          {subtitle && <p className="text-xs text-gray-500 mt-1">{subtitle}</p>}
        </div>
        <div className={`p-3 rounded-lg ${colorClasses[color]}`}>
          <Icon size={24} />
        </div>
      </div>
      {trend !== undefined && (
        <div className={`flex items-center mt-2 ${trend >= 0 ? 'text-green-600' : 'text-red-600'}`}>
          {trend >= 0 ? <TrendingUp size={16} /> : <TrendingDown size={16} />}
          <span className="text-sm ml-1">{Math.abs(trend)}% vs last period</span>
        </div>
      )}
    </div>
  );
}

export default function Dashboard() {
  const [loading, setLoading] = useState(true);
  const [dashboardData, setDashboardData] = useState(null);
  const [deliveryTrends, setDeliveryTrends] = useState([]);
  const [period, setPeriod] = useState('month');

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [dashboardRes, trendsRes] = await Promise.all([
          analyticsAPI.getDashboard({ period }),
          analyticsAPI.getTrends({ metric: 'deliveries', period })
        ]);
        setDashboardData(dashboardRes.data);
        setDeliveryTrends(trendsRes.data.data);
      } catch (error) {
        console.error('Failed to fetch dashboard data:', error);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [period]);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-teal-600"></div>
      </div>
    );
  }

  const data = dashboardData || {};

  const statusData = [
    { name: 'Completed', value: data.deliveries?.completed || 0, color: '#14b8a6' },
    { name: 'In Progress', value: data.deliveries?.in_progress || 0, color: '#0d9488' },
    { name: 'Scheduled', value: data.orders?.total - data.deliveries?.completed || 0, color: '#102a43' }
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-navy-900">Dashboard</h1>
          <p className="text-gray-600">Overview of your logistics operations</p>
        </div>
        <div className="flex gap-2">
          {['week', 'month', 'quarter'].map((p) => (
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

      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <KPICard
          title="On-Time Delivery Rate"
          value={`${data.deliveries?.on_time_rate || 0}%`}
          subtitle="Target: 95%"
          icon={Clock}
          trend={data.deliveries?.on_time_rate > 90 ? 5 : -5}
          color="green"
        />
        <KPICard
          title="Total Deliveries"
          value={data.deliveries?.total || 0}
          subtitle={`${data.deliveries?.completed || 0} completed`}
          icon={Package}
          color="teal"
        />
        <KPICard
          title="Active Vehicles"
          value={`${data.vehicles?.in_use || 0}/${data.vehicles?.total || 0}`}
          subtitle={`${data.vehicles?.utilization_rate || 0}% utilization`}
          icon={Truck}
          color="navy"
        />
        <KPICard
          title="Available Drivers"
          value={`${data.drivers?.available || 0}/${data.drivers?.total || 0}`}
          subtitle={`Avg safety score: ${data.drivers?.avg_safety_score || 100}`}
          icon={Users}
          color="teal"
        />
      </div>

      {/* Second row KPIs */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <KPICard
          title="Total Distance"
          value={`${data.deliveries?.total_distance_km || 0} km`}
          subtitle="This period"
          icon={Truck}
          color="navy"
        />
        <KPICard
          title="Fuel Consumed"
          value={`${data.deliveries?.total_fuel_liters || 0} L`}
          subtitle={`Efficiency: ${data.vehicles?.avg_fuel_efficiency || 0} km/L`}
          icon={Fuel}
          color="teal"
        />
        <KPICard
          title="Carbon Emissions"
          value={`${data.carbon?.total_emissions_kg || 0} kg`}
          subtitle={`${data.carbon?.avg_reduction_pct || 0}% reduction`}
          icon={Leaf}
          color="green"
        />
        <KPICard
          title="Total Cost"
          value={`฿${data.costs?.total || 0}`}
          subtitle={`Avg: ฿${data.costs?.avg_per_delivery || 0}/delivery`}
          icon={DollarSign}
          color="navy"
        />
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Delivery Trends */}
        <div className="card">
          <h3 className="text-lg font-semibold text-navy-900 mb-4">Delivery Trends</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={deliveryTrends}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="date" tick={{ fontSize: 10 }} />
                <YAxis />
                <Tooltip />
                <Line type="monotone" dataKey="count" stroke="#14b8a6" strokeWidth={2} />
                <Line type="monotone" dataKey="completed" stroke="#0d9488" strokeWidth={2} />
              </LineChart>
            </ResponsiveContainer>
          </div>
          <div className="flex justify-center gap-4 mt-2">
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 bg-teal-500 rounded-full"></div>
              <span className="text-sm text-gray-600">Total</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 bg-teal-700 rounded-full"></div>
              <span className="text-sm text-gray-600">Completed</span>
            </div>
          </div>
        </div>

        {/* Status Distribution */}
        <div className="card">
          <h3 className="text-lg font-semibold text-navy-900 mb-4">Delivery Status</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={statusData}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={80}
                  paddingAngle={5}
                  dataKey="value"
                >
                  {statusData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="flex justify-center gap-4">
            {statusData.map((item) => (
              <div key={item.name} className="flex items-center gap-2">
                <div className="w-3 h-3 rounded-full" style={{ backgroundColor: item.color }}></div>
                <span className="text-sm text-gray-600">{item.name}: {item.value}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Business Goals */}
      <div className="card">
        <h3 className="text-lg font-semibold text-navy-900 mb-4">Business Goals Progress</h3>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="p-4 bg-gray-50 rounded-lg">
            <p className="text-sm text-gray-600">On-Time Delivery</p>
            <div className="flex items-end gap-2 mt-1">
              <span className="text-2xl font-bold text-navy-900">{data.deliveries?.on_time_rate || 0}%</span>
              <span className="text-sm text-gray-500">→ 95%</span>
            </div>
            <div className="mt-2 h-2 bg-gray-200 rounded-full">
              <div
                className="h-full bg-teal-500 rounded-full"
                style={{ width: `${Math.min((data.deliveries?.on_time_rate / 95) * 100, 100)}%` }}
              ></div>
            </div>
          </div>
          <div className="p-4 bg-gray-50 rounded-lg">
            <p className="text-sm text-gray-600">Cost Reduction</p>
            <div className="flex items-end gap-2 mt-1">
              <span className="text-2xl font-bold text-navy-900">15%</span>
              <span className="text-sm text-gray-500">target</span>
            </div>
            <div className="mt-2 h-2 bg-gray-200 rounded-full">
              <div className="h-full bg-green-500 rounded-full" style={{ width: '60%' }}></div>
            </div>
          </div>
          <div className="p-4 bg-gray-50 rounded-lg">
            <p className="text-sm text-gray-600">Carbon Reduction</p>
            <div className="flex items-end gap-2 mt-1">
              <span className="text-2xl font-bold text-navy-900">{data.carbon?.avg_reduction_pct || 0}%</span>
              <span className="text-sm text-gray-500">→ 20%</span>
            </div>
            <div className="mt-2 h-2 bg-gray-200 rounded-full">
              <div
                className="h-full bg-teal-500 rounded-full"
                style={{ width: `${Math.min((data.carbon?.avg_reduction_pct / 20) * 100, 100)}%` }}
              ></div>
            </div>
          </div>
          <div className="p-4 bg-gray-50 rounded-lg">
            <p className="text-sm text-gray-600">Automated Processes</p>
            <div className="flex items-end gap-2 mt-1">
              <span className="text-2xl font-bold text-navy-900">3+</span>
              <span className="text-sm text-gray-500">target</span>
            </div>
            <div className="mt-2 h-2 bg-gray-200 rounded-full">
              <div className="h-full bg-navy-500 rounded-full" style={{ width: '75%' }}></div>
            </div>
          </div>
        </div>
      </div>

      {/* Recent Alerts */}
      <div className="card">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold text-navy-900">Recent Alerts</h3>
          <button className="text-teal-600 hover:text-teal-700 text-sm">View all</button>
        </div>
        <div className="space-y-3">
          <div className="flex items-center gap-3 p-3 bg-yellow-50 rounded-lg">
            <AlertTriangle className="text-yellow-600" size={20} />
            <div className="flex-1">
              <p className="text-sm font-medium text-navy-900">Vehicle maintenance due</p>
              <p className="text-xs text-gray-600">Truck TH-1234 needs oil change</p>
            </div>
            <span className="text-xs text-gray-500">2h ago</span>
          </div>
          <div className="flex items-center gap-3 p-3 bg-red-50 rounded-lg">
            <AlertTriangle className="text-red-600" size={20} />
            <div className="flex-1">
              <p className="text-sm font-medium text-navy-900">Delivery delay detected</p>
              <p className="text-xs text-gray-600">Order ORD-20240115-1234 delayed by 45 min</p>
            </div>
            <span className="text-xs text-gray-500">5h ago</span>
          </div>
        </div>
      </div>
    </div>
  );
}
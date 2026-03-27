import { useState, useEffect } from 'react';
import { carbonAPI } from '../services';
import {
  Leaf,
  TrendingDown,
  DollarSign,
  Truck,
  Target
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

const COLORS = ['#14b8a6', '#0d9488', '#0f766e', '#115e59'];

export default function Sustainability() {
  const [loading, setLoading] = useState(true);
  const [summary, setSummary] = useState(null);
  const [byVehicle, setByVehicle] = useState([]);
  const [roi, setRoi] = useState(null);
  const [period, setPeriod] = useState('month');

  useEffect(() => {
    fetchData();
  }, [period]);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [summaryRes, vehicleRes, roiRes] = await Promise.all([
        carbonAPI.getSummary({ period }),
        carbonAPI.getByVehicle({ period }),
        carbonAPI.getROI({ period })
      ]);
      setSummary(summaryRes.data.totals || {});
      setByVehicle(vehicleRes.data || []);
      setRoi(roiRes.data || {});
    } catch (error) {
      console.error('Failed to fetch sustainability data:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-navy-900">Sustainability Dashboard</h1>
          <p className="text-gray-600">Carbon footprint and environmental impact</p>
        </div>
        <div className="flex gap-2">
          {['month', 'quarter', 'year'].map((p) => (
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
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="card">
          <div className="flex items-center gap-3 mb-2">
            <div className="p-2 bg-green-100 rounded-lg">
              <Leaf className="text-green-600" size={24} />
            </div>
            <div>
              <p className="text-sm text-gray-600">Total CO2 Emissions</p>
              <p className="text-2xl font-bold text-navy-900">
                {summary?.total_co2_emissions_kg?.toLocaleString() || 0} kg
              </p>
            </div>
          </div>
        </div>

        <div className="card">
          <div className="flex items-center gap-3 mb-2">
            <div className="p-2 bg-teal-100 rounded-lg">
              <TrendingDown className="text-teal-600" size={24} />
            </div>
            <div>
              <p className="text-sm text-gray-600">Reduction Achieved</p>
              <p className="text-2xl font-bold text-navy-900">
                {summary?.avg_reduction_percentage?.toFixed(1) || 0}%
              </p>
            </div>
          </div>
        </div>

        <div className="card">
          <div className="flex items-center gap-3 mb-2">
            <div className="p-2 bg-blue-100 rounded-lg">
              <Target className="text-blue-600" size={24} />
            </div>
            <div>
              <p className="text-sm text-gray-600">Target Progress</p>
              <p className="text-2xl font-bold text-navy-900">
                {summary?.progress_to_target_pct?.toFixed(0) || 0}%
              </p>
              <p className="text-xs text-gray-500">of 20% target</p>
            </div>
          </div>
        </div>

        <div className="card">
          <div className="flex items-center gap-3 mb-2">
            <div className="p-2 bg-yellow-100 rounded-lg">
              <DollarSign className="text-yellow-600" size={24} />
            </div>
            <div>
              <p className="text-sm text-gray-600">Carbon Credits</p>
              <p className="text-2xl font-bold text-navy-900">
                €{roi?.potential_savings?.carbon_credit_value_eur?.toLocaleString() || 0}
              </p>
              <p className="text-xs text-gray-500">potential value</p>
            </div>
          </div>
        </div>
      </div>

      {/* ROI Calculator */}
      {roi && (
        <div className="card">
          <h3 className="text-lg font-semibold text-navy-900 mb-4">Carbon Reduction ROI</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="bg-gray-50 p-4 rounded-lg">
              <h4 className="font-medium text-gray-700 mb-3">Investment</h4>
              <div className="space-y-2">
                <div className="flex justify-between">
                  <span className="text-sm text-gray-600">Setup Cost</span>
                  <span className="font-medium">฿{roi.investment?.setup_cost_thb?.toLocaleString()}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-sm text-gray-600">Operational Cost</span>
                  <span className="font-medium">฿{roi.investment?.operational_cost_thb?.toLocaleString()}</span>
                </div>
                <div className="flex justify-between border-t pt-2">
                  <span className="font-medium">Total Investment</span>
                  <span className="font-bold text-teal-600">฿{roi.investment?.total_investment_thb?.toLocaleString()}</span>
                </div>
              </div>
            </div>

            <div className="bg-gray-50 p-4 rounded-lg">
              <h4 className="font-medium text-gray-700 mb-3">Potential Savings</h4>
              <div className="space-y-2">
                <div className="flex justify-between">
                  <span className="text-sm text-gray-600">Fuel Saved</span>
                  <span className="font-medium">{roi.potential_savings?.fuel_saved_liters?.toLocaleString()} L</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-sm text-gray-600">Cost Saved</span>
                  <span className="font-medium">฿{roi.potential_savings?.fuel_saved_cost_thb?.toLocaleString()}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-sm text-gray-600">CO2 Saved</span>
                  <span className="font-medium">{roi.potential_savings?.co2_saved_kg?.toLocaleString()} kg</span>
                </div>
              </div>
            </div>

            <div className="bg-green-50 p-4 rounded-lg">
              <h4 className="font-medium text-green-800 mb-3">Return on Investment</h4>
              <div className="space-y-2">
                <div className="flex justify-between">
                  <span className="text-sm text-green-700">Annual Savings</span>
                  <span className="font-medium text-green-800">฿{roi.roi?.annual_savings_thb?.toLocaleString()}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-sm text-green-700">Payback Period</span>
                  <span className="font-medium text-green-800">{roi.roi?.payback_months} months</span>
                </div>
                <div className="flex justify-between border-t border-green-200 pt-2">
                  <span className="font-medium text-green-800">Annual ROI</span>
                  <span className="font-bold text-green-900">{roi.roi?.annual_roi_pct}%</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Emissions by Vehicle */}
      <div className="card">
        <h3 className="text-lg font-semibold text-navy-900 mb-4">Emissions by Vehicle Type</h3>
        {loading ? (
          <div className="flex items-center justify-center h-64">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-teal-600"></div>
          </div>
        ) : byVehicle.length > 0 ? (
          <div className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={byVehicle}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="vehicle_type" />
                <YAxis />
                <Tooltip />
                <Bar dataKey="total_co2_kg" fill="#14b8a6" name="CO2 (kg)" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        ) : (
          <div className="text-center py-12">
            <Truck className="mx-auto text-gray-400 mb-4" size={48} />
            <p className="text-gray-500">No emissions data available</p>
          </div>
        )}
      </div>

      {/* Recommendations */}
      <div className="card">
        <h3 className="text-lg font-semibold text-navy-900 mb-4">Sustainability Recommendations</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="p-4 bg-green-50 rounded-lg">
            <h4 className="font-medium text-green-800 mb-2">Quick Wins</h4>
            <ul className="text-sm text-green-700 space-y-1">
              <li>• Optimize routes to reduce total distance by 15%</li>
              <li>• Regular vehicle maintenance improves fuel efficiency by 5-10%</li>
              <li>• Driver training on eco-driving techniques</li>
              <li>• Consolidate shipments for better load utilization</li>
            </ul>
          </div>
          <div className="p-4 bg-blue-50 rounded-lg">
            <h4 className="font-medium text-blue-800 mb-2">Long-term Strategy</h4>
            <ul className="text-sm text-blue-700 space-y-1">
              <li>• Transition to hybrid/electric vehicles for urban routes</li>
              <li>• Invest in renewable energy for distribution centers</li>
              <li>• Partner with carbon offset programs</li>
              <li>• Implement renewable packaging materials</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
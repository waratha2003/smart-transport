import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { User, Shield, Bell, Database, Upload } from 'lucide-react';
import { csvAPI } from '../services';

export default function Settings() {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState('profile');
  const [uploading, setUploading] = useState(false);
  const [uploadType, setUploadType] = useState('orders');
  const [uploadResult, setUploadResult] = useState(null);

  const handleFileUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    setUploading(true);
    setUploadResult(null);

    try {
      const response = await csvAPI.upload(file, uploadType);
      setUploadResult({
        success: true,
        message: `Preview: ${response.data.total_rows} rows found`,
        preview: response.data.preview
      });
    } catch (error) {
      setUploadResult({
        success: false,
        message: error.response?.data?.error || 'Upload failed'
      });
    } finally {
      setUploading(false);
    }
  };

  const tabs = [
    { id: 'profile', label: 'Profile', icon: User },
    { id: 'security', label: 'Security', icon: Shield },
    { id: 'notifications', label: 'Notifications', icon: Bell },
    { id: 'data', label: 'Data Import', icon: Database }
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-navy-900">Settings</h1>
        <p className="text-gray-600">Manage your account and application settings</p>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 border-b border-gray-200">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`flex items-center gap-2 px-4 py-2 border-b-2 transition-colors ${
              activeTab === tab.id
                ? 'border-teal-600 text-teal-600'
                : 'border-transparent text-gray-600 hover:text-gray-900'
            }`}
          >
            <tab.icon size={18} />
            {tab.label}
          </button>
        ))}
      </div>

      {/* Profile Tab */}
      {activeTab === 'profile' && (
        <div className="card max-w-2xl">
          <h3 className="text-lg font-semibold text-navy-900 mb-4">Profile Information</h3>
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  First Name
                </label>
                <input
                  type="text"
                  className="input-field"
                  defaultValue={user?.first_name}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Last Name
                </label>
                <input
                  type="text"
                  className="input-field"
                  defaultValue={user?.last_name}
                />
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Email
              </label>
              <input
                type="email"
                className="input-field"
                defaultValue={user?.email}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Phone
              </label>
              <input
                type="tel"
                className="input-field"
                defaultValue={user?.phone}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Role
              </label>
              <input
                type="text"
                className="input-field bg-gray-50"
                value={user?.role}
                disabled
              />
            </div>
            <button className="btn-primary">Save Changes</button>
          </div>
        </div>
      )}

      {/* Security Tab */}
      {activeTab === 'security' && (
        <div className="card max-w-2xl">
          <h3 className="text-lg font-semibold text-navy-900 mb-4">Security Settings</h3>
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Current Password
              </label>
              <input type="password" className="input-field" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                New Password
              </label>
              <input type="password" className="input-field" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Confirm New Password
              </label>
              <input type="password" className="input-field" />
            </div>
            <button className="btn-primary">Update Password</button>
          </div>
        </div>
      )}

      {/* Notifications Tab */}
      {activeTab === 'notifications' && (
        <div className="card max-w-2xl">
          <h3 className="text-lg font-semibold text-navy-900 mb-4">Notification Preferences</h3>
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="font-medium">Delivery Alerts</p>
                <p className="text-sm text-gray-500">Get notified about delivery status changes</p>
              </div>
              <input type="checkbox" className="w-5 h-5" defaultChecked />
            </div>
            <div className="flex items-center justify-between">
              <div>
                <p className="font-medium">Delay Notifications</p>
                <p className="text-sm text-gray-500">Receive alerts for delayed deliveries</p>
              </div>
              <input type="checkbox" className="w-5 h-5" defaultChecked />
            </div>
            <div className="flex items-center justify-between">
              <div>
                <p className="font-medium">Maintenance Reminders</p>
                <p className="text-sm text-gray-500">Vehicle maintenance due notifications</p>
              </div>
              <input type="checkbox" className="w-5 h-5" defaultChecked />
            </div>
            <div className="flex items-center justify-between">
              <div>
                <p className="font-medium">Daily Reports</p>
                <p className="text-sm text-gray-500">Receive daily performance reports</p>
              </div>
              <input type="checkbox" className="w-5 h-5" />
            </div>
            <button className="btn-primary">Save Preferences</button>
          </div>
        </div>
      )}

      {/* Data Import Tab */}
      {activeTab === 'data' && (
        <div className="card max-w-2xl">
          <h3 className="text-lg font-semibold text-navy-900 mb-4">Import CSV Data</h3>
          <p className="text-sm text-gray-600 mb-4">
            Upload CSV files to import data into the system. Supported types: orders, vehicles, drivers, deliveries.
          </p>

          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Data Type
              </label>
              <select
                className="input-field"
                value={uploadType}
                onChange={(e) => setUploadType(e.target.value)}
              >
                <option value="orders">Orders</option>
                <option value="vehicles">Vehicles</option>
                <option value="drivers">Drivers</option>
                <option value="deliveries">Deliveries</option>
                <option value="fuel_logs">Fuel Logs</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                CSV File
              </label>
              <input
                type="file"
                accept=".csv"
                className="input-field"
                onChange={handleFileUpload}
                disabled={uploading}
              />
            </div>

            {uploading && (
              <div className="flex items-center gap-2 text-teal-600">
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-teal-600"></div>
                <span>Uploading...</span>
              </div>
            )}

            {uploadResult && (
              <div className={`p-4 rounded-lg ${uploadResult.success ? 'bg-green-50' : 'bg-red-50'}`}>
                <p className={uploadResult.success ? 'text-green-700' : 'text-red-700'}>
                  {uploadResult.message}
                </p>
                {uploadResult.preview && (
                  <div className="mt-4 overflow-x-auto">
                    <table className="min-w-full text-sm">
                      <thead>
                        <tr>
                          {Object.keys(uploadResult.preview[0] || {}).map((key) => (
                            <th key={key} className="px-2 py-1 bg-gray-100 text-left">{key}</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {uploadResult.preview.slice(0, 5).map((row, i) => (
                          <tr key={i}>
                            {Object.values(row).map((val, j) => (
                              <td key={j} className="px-2 py-1 border-t">{val}</td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}
          </div>

          <div className="mt-6 pt-6 border-t">
            <h4 className="font-medium text-navy-900 mb-2">CSV Format Requirements</h4>
            <div className="text-sm text-gray-600 space-y-2">
              <p><strong>Orders:</strong> destination_address, destination_city, order_type, priority, total_weight, total_volume, requested_delivery_date</p>
              <p><strong>Vehicles:</strong> vehicle_code, plate_number, vehicle_type, brand, model, capacity_weight, capacity_volume, fuel_type, fuel_efficiency_km_per_l</p>
              <p><strong>Drivers:</strong> employee_id, first_name, last_name, phone, email, license_number, license_expiry</p>
              <p><strong>Deliveries:</strong> order_id, vehicle_id, driver_id, scheduled_date, scheduled_time, distance_km</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
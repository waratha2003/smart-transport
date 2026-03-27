import { useState, useEffect } from 'react';
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';
import { deliveriesAPI } from '../services';
import { RefreshCw, MapPin } from 'lucide-react';

export default function Tracking() {
  const [deliveries, setDeliveries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedDelivery, setSelectedDelivery] = useState(null);

  const defaultCenter = [13.7563, 100.5018]; // Bangkok

  useEffect(() => {
    fetchDeliveries();
    // Set up polling for real-time updates
    const interval = setInterval(fetchDeliveries, 30000);
    return () => clearInterval(interval);
  }, []);

  const fetchDeliveries = async () => {
    try {
      const response = await deliveriesAPI.getAll({ status: 'in_progress' });
      setDeliveries(response.data.data || []);
    } catch (error) {
      console.error('Failed to fetch deliveries:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-navy-900">Real-Time Tracking</h1>
          <p className="text-gray-600">Monitor active deliveries</p>
        </div>
        <button
          className="btn-secondary flex items-center gap-2"
          onClick={fetchDeliveries}
        >
          <RefreshCw size={18} />
          Refresh
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Map */}
        <div className="lg:col-span-2 card" style={{ minHeight: '500px' }}>
          <MapContainer
            center={defaultCenter}
            zoom={12}
            style={{ height: '100%', width: '100%', minHeight: '450px' }}
          >
            <TileLayer
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
              attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
            />
            {deliveries.map((delivery) => (
              delivery.destination_latitude && delivery.destination_longitude && (
                <Marker
                  key={delivery.id}
                  position={[delivery.destination_latitude, delivery.destination_longitude]}
                  eventHandlers={{
                    click: () => setSelectedDelivery(delivery)
                  }}
                >
                  <Popup>
                    <div>
                      <strong>{delivery.delivery_code}</strong>
                      <br />
                      Driver: {delivery.driver_name}
                      <br />
                      Status: {delivery.status}
                                    </div>
                  </Popup>
                </Marker>
              )
            ))}
          </MapContainer>
        </div>

        {/* Delivery List */}
        <div className="card">
          <h3 className="text-lg font-semibold text-navy-900 mb-4">Active Deliveries</h3>
          {loading ? (
            <div className="flex items-center justify-center h-64">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-teal-600"></div>
            </div>
          ) : deliveries.length === 0 ? (
            <div className="text-center py-12">
              <MapPin className="mx-auto text-gray-400 mb-4" size={48} />
              <p className="text-gray-500">No active deliveries</p>
            </div>
          ) : (
            <div className="space-y-3 max-h-96 overflow-y-auto">
              {deliveries.map((delivery) => (
                <div
                  key={delivery.id}
                  className={`p-4 rounded-lg border cursor-pointer transition-colors ${
                    selectedDelivery?.id === delivery.id
                      ? 'border-teal-500 bg-teal-50'
                      : 'border-gray-200 hover:border-teal-300'
                  }`}
                  onClick={() => setSelectedDelivery(delivery)}
                >
                  <div className="flex items-center justify-between mb-2">
                    <span className="font-medium">{delivery.delivery_code}</span>
                    <span className="badge badge-info">{delivery.status}</span>
                  </div>
                  <div className="text-sm text-gray-600">
                    <p>Driver: {delivery.driver_name}</p>
                    <p>Vehicle: {delivery.vehicle_code}</p>
                    <p>To: {delivery.destination_city}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Delivery Details */}
      {selectedDelivery && (
        <div className="card">
          <h3 className="text-lg font-semibold text-navy-900 mb-4">
            Delivery Details - {selectedDelivery.delivery_code}
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div>
              <p className="text-sm text-gray-600">Order Number</p>
              <p className="font-medium">{selectedDelivery.order_number}</p>
            </div>
            <div>
              <p className="text-sm text-gray-600">Driver</p>
              <p className="font-medium">{selectedDelivery.driver_name}</p>
            </div>
            <div>
              <p className="text-sm text-gray-600">Vehicle</p>
              <p className="font-medium">{selectedDelivery.vehicle_code} ({selectedDelivery.plate_number})</p>
            </div>
            <div>
              <p className="text-sm text-gray-600">Scheduled</p>
              <p className="font-medium">{selectedDelivery.scheduled_date} {selectedDelivery.scheduled_time}</p>
            </div>
            <div>
              <p className="text-sm text-gray-600">Distance</p>
              <p className="font-medium">{selectedDelivery.distance_km || 'N/A'} km</p>
            </div>
            <div>
              <p className="text-sm text-gray-600">Est. Duration</p>
              <p className="font-medium">{selectedDelivery.estimated_duration_minutes} min</p>
            </div>
            <div>
              <p className="text-sm text-gray-600">Status</p>
              <span className="badge badge-info">{selectedDelivery.status}</span>
            </div>
            <div>
              <p className="text-sm text-gray-600">Destination</p>
              <p className="font-medium">{selectedDelivery.destination_city}</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
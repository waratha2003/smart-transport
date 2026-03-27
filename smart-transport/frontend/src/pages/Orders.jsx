import { useState, useEffect } from 'react';
import { ordersAPI } from '../services';
import { Plus, Search, Filter, Download } from 'lucide-react';

const statusColors = {
  pending: 'badge-warning',
  validated: 'badge-info',
  grouped: 'badge-info',
  dispatched: 'badge-info',
  in_transit: 'badge-info',
  delivered: 'badge-success',
  cancelled: 'badge-error',
  returned: 'badge-error'
};

export default function Orders() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({ status: '', search: '' });
  const [selectedOrder, setSelectedOrder] = useState(null);

  useEffect(() => {
    fetchOrders();
  }, [filters]);

  const fetchOrders = async () => {
    try {
      setLoading(true);
      const response = await ordersAPI.getAll(filters);
      setOrders(response.data.data || []);
    } catch (error) {
      console.error('Failed to fetch orders:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleStatusChange = async (orderId, newStatus) => {
    try {
      await ordersAPI.updateStatus(orderId, newStatus);
      fetchOrders();
    } catch (error) {
      console.error('Failed to update status:', error);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-navy-900">Orders</h1>
          <p className="text-gray-600">Manage and track all orders</p>
        </div>
        <button className="btn-primary flex items-center gap-2">
          <Plus size={18} />
          New Order
        </button>
      </div>

      {/* Filters */}
      <div className="card">
        <div className="flex flex-wrap gap-4">
          <div className="flex-1 min-w-[200px]">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={18} />
              <input
                type="text"
                placeholder="Search orders..."
                className="input-field pl-10"
                value={filters.search}
                onChange={(e) => setFilters({ ...filters, search: e.target.value })}
              />
            </div>
          </div>
          <select
            className="input-field w-48"
            value={filters.status}
            onChange={(e) => setFilters({ ...filters, status: e.target.value })}
          >
            <option value="">All Status</option>
            <option value="pending">Pending</option>
            <option value="validated">Validated</option>
            <option value="dispatched">Dispatched</option>
            <option value="in_transit">In Transit</option>
            <option value="delivered">Delivered</option>
            <option value="cancelled">Cancelled</option>
          </select>
          <button className="btn-secondary flex items-center gap-2">
            <Download size={18} />
            Export
          </button>
        </div>
      </div>

      {/* Orders Table */}
      <div className="card">
        {loading ? (
          <div className="flex items-center justify-center h-64">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-teal-600"></div>
          </div>
        ) : orders.length === 0 ? (
          <div className="text-center py-12">
            <p className="text-gray-500">No orders found</p>
          </div>
        ) : (
          <div className="table-container">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Order Number</th>
                  <th>Destination</th>
                  <th>Type</th>
                  <th>Priority</th>
                  <th>Status</th>
                  <th>Delivery Date</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {orders.map((order) => (
                  <tr key={order.id}>
                    <td className="font-medium">{order.order_number}</td>
                    <td>{order.destination_city || order.destination_address?.slice(0, 30)}...</td>
                    <td>{order.order_type}</td>
                    <td>
                      <span className={`badge ${order.priority >= 3 ? 'badge-error' : 'badge-info'}`}>
                        P{order.priority}
                      </span>
                    </td>
                    <td>
                      <span className={`badge ${statusColors[order.status]}`}>
                        {order.status.replace('_', ' ')}
                      </span>
                    </td>
                    <td>{order.requested_delivery_date || 'Not scheduled'}</td>
                    <td>
                      <div className="flex gap-2">
                        <button
                          className="text-teal-600 hover:text-teal-700 text-sm"
                          onClick={() => setSelectedOrder(order)}
                        >
                          View
                        </button>
                        {order.status === 'pending' && (
                          <button
                            className="text-blue-600 hover:text-blue-700 text-sm"
                            onClick={() => handleStatusChange(order.id, 'validated')}
                          >
                            Validate
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Order Detail Modal */}
      {selectedOrder && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 max-w-2xl w-full mx-4 max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-start mb-4">
              <h2 className="text-xl font-bold text-navy-900">Order {selectedOrder.order_number}</h2>
              <button
                className="text-gray-500 hover:text-gray-700"
                onClick={() => setSelectedOrder(null)}
              >
                ×
              </button>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="text-sm text-gray-600">Status</p>
                <p className="font-medium">{selectedOrder.status}</p>
              </div>
              <div>
                <p className="text-sm text-gray-600">Type</p>
                <p className="font-medium">{selectedOrder.order_type}</p>
              </div>
              <div>
                <p className="text-sm text-gray-600">Destination</p>
                <p className="font-medium">{selectedOrder.destination_address}</p>
              </div>
              <div>
                <p className="text-sm text-gray-600">Delivery Date</p>
                <p className="font-medium">{selectedOrder.requested_delivery_date}</p>
              </div>
              <div>
                <p className="text-sm text-gray-600">Total Weight</p>
                <p className="font-medium">{selectedOrder.total_weight} kg</p>
              </div>
              <div>
                <p className="text-sm text-gray-600">Total Volume</p>
                <p className="font-medium">{selectedOrder.total_volume} m³</p>
              </div>
            </div>
            {selectedOrder.special_instructions && (
              <div className="mt-4">
                <p className="text-sm text-gray-600">Special Instructions</p>
                <p className="bg-gray-50 p-3 rounded">{selectedOrder.special_instructions}</p>
              </div>
            )}
            <div className="flex gap-3 mt-6">
              <button
                className="btn-primary"
                onClick={() => handleStatusChange(selectedOrder.id, 'dispatched')}
              >
                Dispatch Order
              </button>
              <button
                className="btn-secondary"
                onClick={() => setSelectedOrder(null)}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
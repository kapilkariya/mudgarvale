import React, { useEffect, useMemo, useState } from 'react';
import { adminAPI } from '../config/api';

// ✅ Array of referral IDs you want to show (only these referred orders will appear)
const REFERRAL_IDS = ['1', '2', '3'];

// ✅ Helper: does this order have a referral that is in our list?
const getReferralLabel = (order) => {
  const ref = order?.referredBy;
  if (ref === null || ref === undefined || ref === '' || ref === 0 || ref === '0') return null;
  return `REF ${String(ref).trim()}`;
};

const isInReferralList = (order) => {
  const ref = order?.referredBy;
  if (ref === null || ref === undefined || ref === '' || ref === 0 || ref === '0') return false;
  return REFERRAL_IDS.includes(String(ref).trim());
};

const Refers = () => {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedRef, setSelectedRef] = useState('all'); // 'all' | '1' | '2' | '3'
  const [sortBy, setSortBy] = useState('newest'); // 'newest' | 'oldest' | 'amount_high' | 'amount_low' | 'order_no'
  const [expandedOrder, setExpandedOrder] = useState(null);

  // ---------- Load all orders once ----------
  const loadOrders = async () => {
    try {
      setLoading(true);
      setError('');
      const response = await adminAPI.getAllOrders();
      if (response.success) {
        // keep only referred orders that are in our list
        const referred = (response.data || []).filter(isInReferralList);
        setOrders(referred);
      } else {
        setError(response.message || 'Failed to fetch orders');
      }
    } catch (err) {
      setError(err.message || 'Failed to fetch orders');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadOrders();
  }, []);

  // ---------- Filter by selected referral ----------
  const filteredOrders = useMemo(() => {
    if (selectedRef === 'all') return orders;
    return orders.filter((o) => String(o.referredBy).trim() === selectedRef);
  }, [orders, selectedRef]);

  // ---------- Sorting ----------
  const sortedOrders = useMemo(() => {
    const arr = [...filteredOrders];
    switch (sortBy) {
      case 'oldest':
        return arr.sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
      case 'amount_high':
        return arr.sort((a, b) => Number(b.totalAmount || 0) - Number(a.totalAmount || 0));
      case 'amount_low':
        return arr.sort((a, b) => Number(a.totalAmount || 0) - Number(b.totalAmount || 0));
      case 'order_no':
        return arr.sort((a, b) => String(a.orderNumber || '').localeCompare(String(b.orderNumber || '')));
      case 'newest':
      default:
        return arr.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    }
  }, [filteredOrders, sortBy]);

  // ---------- Counts per ref (for the filter pills) ----------
  const countsByRef = useMemo(() => {
    const map = { all: orders.length };
    REFERRAL_IDS.forEach((id) => { map[id] = 0; });
    orders.forEach((o) => {
      const key = String(o.referredBy).trim();
      if (map[key] !== undefined) map[key] += 1;
    });
    return map;
  }, [orders]);

  // ---------- Formatting ----------
  const formatPrice = (price) =>
    new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' }).format(price || 0);
  const formatDate = (date) =>
    new Date(date).toLocaleString('en-IN', {
      day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit',
    });

  const getStatusColor = (status) => {
    switch (status) {
      case 'pending': return 'bg-yellow-100 text-yellow-800';
      case 'confirmed': return 'bg-blue-100 text-blue-800';
      case 'processing': return 'bg-purple-100 text-purple-800';
      case 'shipped': return 'bg-indigo-100 text-indigo-800';
      case 'delivered': return 'bg-green-100 text-green-800';
      case 'cancelled': return 'bg-red-100 text-red-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  // ---------- Loading ----------
  if (loading)
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#5C3A21]" />
      </div>
    );

  return (
    <div className="px-4 pb-8">
      <div className="h-20" />

      {/* Header */}
      <div className="mb-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Referral Orders</h1>
          <p className="text-gray-600 text-sm mt-1">
            Orders placed using referral codes {REFERRAL_IDS.map((id) => `REF ${id}`).join(', ')}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={loadOrders}
            disabled={loading}
            className="px-4 py-2 rounded-lg transition font-medium text-sm bg-white border border-gray-300 text-gray-700 hover:bg-gray-50 disabled:opacity-50"
          >
            Refresh
          </button>
        </div>
      </div>

      {error && (
        <div className="mb-4 p-3 bg-red-100 text-red-800 rounded-lg text-sm">
          {error}
          <button onClick={() => setError('')} className="ml-4 underline">Dismiss</button>
        </div>
      )}

      {/* Filters + Sorting */}
      <div className="mb-6 p-4 bg-white rounded-xl shadow-sm border border-gray-200">
        <div className="flex flex-wrap items-end gap-4">
          <div className="flex-1 min-w-[240px]">
            <label className="block text-sm font-medium text-gray-700 mb-1">Referral</label>
            <div className="flex flex-wrap gap-2">
              <button
                onClick={() => setSelectedRef('all')}
                className={`px-4 py-2 rounded-full text-sm font-medium transition ${
                  selectedRef === 'all'
                    ? 'bg-[#5C3A21] text-white'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
              >
                All ({countsByRef.all})
              </button>
              {REFERRAL_IDS.map((id) => (
                <button
                  key={id}
                  onClick={() => setSelectedRef(id)}
                  className={`px-4 py-2 rounded-full text-sm font-medium transition ${
                    selectedRef === id
                      ? 'bg-red-600 text-white'
                      : 'bg-red-50 text-red-700 hover:bg-red-100'
                  }`}
                >
                  REF {id} ({countsByRef[id] ?? 0})
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Sort by</label>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#5C3A21] focus:border-transparent outline-none bg-white"
            >
              <option value="newest">Newest first</option>
              <option value="oldest">Oldest first</option>
              <option value="amount_high">Amount: high to low</option>
              <option value="amount_low">Amount: low to high</option>
              <option value="order_no">Order number (A–Z)</option>
            </select>
          </div>
        </div>

        <p className="text-sm text-gray-600 mt-4">
          Showing <span className="font-bold text-[#5C3A21]">{sortedOrders.length}</span> referred order(s)
          {selectedRef !== 'all' && <> for <span className="font-semibold text-red-600">REF {selectedRef}</span></>}
        </p>
      </div>

      {/* Orders list */}
      <div className="space-y-4">
        {sortedOrders.map((order) => (
          <ReferralOrderCard
            key={order._id}
            order={order}
            expanded={expandedOrder === order._id}
            toggle={() =>
              setExpandedOrder(expandedOrder === order._id ? null : order._id)
            }
            formatDate={formatDate}
            formatPrice={formatPrice}
            getStatusColor={getStatusColor}
          />
        ))}
        {!sortedOrders.length && (
          <div className="text-center py-12 bg-white rounded-xl text-gray-500">
            No referred orders found{selectedRef !== 'all' && ` for REF ${selectedRef}`}.
          </div>
        )}
      </div>
    </div>
  );
};

// ✅ Read-only Referral Order Card (design mirrors the Orders page)
const ReferralOrderCard = ({ order, expanded, toggle, formatDate, formatPrice, getStatusColor }) => {
  const subtotal = order.totalAmount - (order.deliveryCharge || 0);
  const deliveryCharge = order.deliveryCharge || 0;
  const referralLabel = getReferralLabel(order);

  const amountPaid = Number(order.paidAmount || 0);
  const amountPending = Number(order.remainingAmount || 0);

  let paymentStatusLabel = '';
  let paymentStatusColor = '';
  if (amountPending === 0 && amountPaid > 0) {
    paymentStatusLabel = 'Fully Paid';
    paymentStatusColor = 'text-green-600';
  } else if (amountPaid > 0 && amountPending > 0) {
    paymentStatusLabel = 'Partially Paid';
    paymentStatusColor = 'text-blue-600';
  } else {
    paymentStatusLabel = 'Unpaid';
    paymentStatusColor = 'text-orange-600';
  }

  const isCod = order.paymentMethod === 'cod';
  const paymentMethodLabel = isCod ? '💰 Cash on Delivery' : '💳 Online Payment';

  return (
    <div className="bg-white rounded-xl shadow-sm border border-red-300 overflow-hidden">
      <div className="p-4 cursor-pointer active:bg-gray-50" onClick={toggle}>
        <div className="flex justify-between items-start mb-2">
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <span className="font-semibold text-sm text-red-600">
                #{order.orderNumber}
              </span>
              {referralLabel && (
                <span className="text-xs bg-red-600 text-white px-2 py-0.5 rounded-full font-bold">
                  {referralLabel}
                </span>
              )}
              {order.freeGift === 1 && (
                <span className="text-xs bg-green-100 text-green-800 px-2 py-0.5 rounded-full font-medium">
                  🎁 Free 1 KG Gada
                </span>
              )}
              {order.freeGift === 2 && (
                <span className="text-xs bg-green-100 text-green-800 px-2 py-0.5 rounded-full font-medium">
                  🎁 Free Sena Board
                </span>
              )}
            </div>
            <div className="flex items-center gap-2 mt-1">
              <span
                className={`inline-flex px-2 py-0.5 rounded-full text-xs font-medium ${getStatusColor(
                  order.orderStatus
                )}`}
              >
                {order.orderStatus}
              </span>
              <span className="text-xs text-gray-500">{formatDate(order.createdAt)}</span>
            </div>
          </div>
          <span className="text-gray-400">{expanded ? '⌃' : '⌄'}</span>
        </div>
        <div className="flex justify-between">
          <div>
            <p className="text-sm text-gray-600">
              {order.address?.name || order.user?.name || 'N/A'}
            </p>
            <p className="text-xs text-gray-500">
              {order.address?.email || order.user?.email}
            </p>
          </div>
          <p className="font-bold text-red-600">{formatPrice(order.totalAmount)}</p>
        </div>
      </div>

      {expanded && (
        <div className="border-t border-gray-100 p-4 bg-gray-50 space-y-4">
          {/* Customer */}
          <section className="text-sm space-y-1">
            <h4 className="text-xs font-semibold text-gray-500 uppercase mb-2">
              Customer & Shipping
            </h4>
            <p><span className="text-gray-600">Phone:</span> {order.address?.phone}</p>
            {order.address?.phone2 && (
              <p><span className="text-gray-600">Alt Phone:</span> {order.address?.phone2}</p>
            )}
            <p>
              <span className="text-gray-600">Address:</span>{' '}
              {[order.address?.buildingFlatNo, order.address?.address, order.address?.city, order.address?.state, order.address?.pincode]
                .filter(Boolean)
                .join(', ')}
            </p>
          </section>

          {/* Items */}
          <section>
            <h4 className="text-xs font-semibold text-gray-500 uppercase mb-2">Items</h4>
            {order.items?.map((item) => (
              <div key={item._id || item.productId} className="bg-white rounded-lg p-2 text-sm mb-2">
                <p className="font-medium">{item.name}</p>
                <p className="text-gray-600 text-xs">
                  {item.selectedWeight} {item.category === 'sticks' || item.category === 'decor' ? 'in' : 'kg'} × {item.quantity} · {formatPrice(item.price)} each
                </p>
              </div>
            ))}
          </section>

          {/* Totals */}
          <section className="text-sm border-t pt-2">
            <p className="flex justify-between">
              <span className="text-gray-600">Subtotal</span>
              <span>{formatPrice(subtotal)}</span>
            </p>
            <p className="flex justify-between">
              <span className="text-gray-600">Delivery Charge</span>
              <span>{formatPrice(deliveryCharge)}</span>
            </p>
            <p className="flex justify-between font-bold text-base border-t pt-1 mt-1">
              <span className="text-gray-600">Total</span>
              <span>{formatPrice(order.totalAmount)}</span>
            </p>
          </section>

          {/* Payment */}
          <section className="border-t pt-2">
            <h4 className="text-xs font-semibold text-gray-500 uppercase mb-2">Payment Details</h4>
            <div className="bg-white rounded-lg p-3 space-y-1 text-sm">
              <p className="flex justify-between">
                <span className="text-gray-600">Payment Method</span>
                <span className="font-medium">{paymentMethodLabel}</span>
              </p>
              <p className="flex justify-between">
                <span className="text-gray-600">Payment Status</span>
                <span className={`font-medium ${paymentStatusColor}`}>{paymentStatusLabel}</span>
              </p>
              {amountPaid > 0 && (
                <p className="flex justify-between">
                  <span className="text-gray-600">Amount Paid</span>
                  <span className="font-medium text-green-600">{formatPrice(amountPaid)}</span>
                </p>
              )}
              {amountPending > 0 && (
                <p className="flex justify-between">
                  <span className="text-gray-600">Amount Pending</span>
                  <span className="font-medium text-orange-600">{formatPrice(amountPending)}</span>
                </p>
              )}
            </div>
          </section>
        </div>
      )}
    </div>
  );
};

export default Refers;
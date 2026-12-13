import React, { useEffect, useState } from 'react';
import { partnerAPI } from '../config/api';

const formatPrice = (value) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(value || 0);
const formatDate = (date) => new Date(date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
const statusClass = (status) => ({ pending: 'bg-yellow-100 text-yellow-800', confirmed: 'bg-blue-100 text-blue-800', processing: 'bg-purple-100 text-purple-800', shipped: 'bg-indigo-100 text-indigo-800', delivered: 'bg-green-100 text-green-800', cancelled: 'bg-red-100 text-red-800' }[status] || 'bg-gray-100 text-gray-800');

const PartnerDashboard = () => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const loadDashboard = async () => {
    try { setLoading(true); setError(''); const response = await partnerAPI.getDashboard(); setData(response.data); }
    catch (err) { setError(err.message || 'Unable to load your dashboard.'); }
    finally { setLoading(false); }
  };
  // Loading authenticated dashboard data on mount is intentional.
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { loadDashboard(); }, []);
  if (loading) return <div className="min-h-screen bg-[#fdf6ec] pt-20 flex items-center justify-center"><div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#5C3A21]" /></div>;
  const summary = data?.summary || {};
  const cards = [['Total REF 1 Orders', summary.totalOrders, 'text-[#5C3A21]'], ['Total Sales', formatPrice(summary.totalSales), 'text-[#5C3A21]'], ['Pending', summary.pendingOrders, 'text-yellow-700'], ['Confirmed', summary.confirmedOrders, 'text-blue-700'], ['Delivered', summary.deliveredOrders, 'text-green-700'], ['Cancelled', summary.cancelledOrders, 'text-red-700']];
  return <div className="min-h-screen bg-[#fdf6ec] pt-24 pb-10"><div className="max-w-6xl mx-auto px-4">
    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-6"><div><h1 className="text-3xl font-bold text-[#5C3A21]" style={{ fontFamily: 'Georgia, serif' }}>Middleman Dashboard</h1><p className="text-sm text-gray-600 mt-1">REF 1 order overview</p></div><button onClick={loadDashboard} className="px-4 py-2 bg-white border border-gray-300 text-gray-700 rounded-lg text-sm font-medium hover:bg-gray-50">Refresh</button></div>
    {error && <div className="mb-5 p-3 bg-red-100 text-red-800 rounded-lg text-sm">{error}</div>}
    <div className="grid grid-cols-2 lg:grid-cols-3 gap-4 mb-8">{cards.map(([label, value, color]) => <div key={label} className="bg-white rounded-xl border border-gray-100 shadow-sm p-4"><p className="text-xs uppercase tracking-wide text-gray-500">{label}</p><p className={`mt-2 text-2xl font-bold ${color}`}>{value ?? 0}</p></div>)}</div>
    <section className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden"><div className="p-5 border-b border-gray-100"><h2 className="text-xl font-bold text-gray-800" style={{ fontFamily: 'Georgia, serif' }}>My Orders</h2></div><div className="overflow-x-auto"><table className="w-full text-sm"><thead className="bg-[#fdf6ec] text-left text-gray-600"><tr><th className="px-5 py-3 font-semibold">Order ID</th><th className="px-5 py-3 font-semibold">Date</th><th className="px-5 py-3 font-semibold">Products</th><th className="px-5 py-3 font-semibold">Amount</th><th className="px-5 py-3 font-semibold">Payment</th><th className="px-5 py-3 font-semibold">Status</th></tr></thead><tbody>{(data?.orders || []).map((order) => <tr key={order._id} className="border-t border-gray-100 text-gray-700"><td className="px-5 py-4 font-medium">#{order.orderNumber}</td><td className="px-5 py-4 whitespace-nowrap">{formatDate(order.createdAt)}</td><td className="px-5 py-4">{order.items?.map((item) => `${item.name} × ${item.quantity}`).join(', ') || '—'}</td><td className="px-5 py-4 font-semibold">{formatPrice(order.totalAmount)}</td><td className="px-5 py-4 capitalize">{String(order.paymentStatus || '—').replace(/_/g, ' ')}</td><td className="px-5 py-4"><span className={`inline-flex px-2 py-1 rounded-full text-xs font-medium capitalize ${statusClass(order.orderStatus)}`}>{order.orderStatus || '—'}</span></td></tr>)}{!data?.orders?.length && <tr><td colSpan="6" className="px-5 py-12 text-center text-gray-500">No REF 1 orders found.</td></tr>}</tbody></table></div></section>
  </div></div>;
};

export default PartnerDashboard;

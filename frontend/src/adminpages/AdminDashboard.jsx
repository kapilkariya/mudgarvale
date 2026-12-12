import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { adminAPI, orderAPI, fetchWithAuth, API_URL } from '../config/api';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts';

const AdminDashboard = () => {
  const [stats, setStats] = useState({
    totalProducts: 0,
    totalOrders: 0,
    pendingOrders: 0,
  });
  const [periodStats, setPeriodStats] = useState({
    today: {
      orders: 0,
      sales: 0,
      onlineRevenue: 0,
      codRevenue: 0,
      deliveryCharges: 0
    },
    monthly: {
      orders: 0,
      sales: 0,
      onlineRevenue: 0,
      codRevenue: 0,
      deliveryCharges: 0
    },
    annual: {
      orders: 0,
      sales: 0,
      onlineRevenue: 0,
      codRevenue: 0,
      deliveryCharges: 0
    },
    lifetime: {
      orders: 0,
      sales: 0,
      onlineRevenue: 0,
      codRevenue: 0,
      deliveryCharges: 0
    },
  });
  const [monthlyData, setMonthlyData] = useState([]);
  const [yearlyData, setYearlyData] = useState([]);
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());
  const [availableYears, setAvailableYears] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [graphView, setGraphView] = useState('monthly');
  const [checkoutSessionCount, setCheckoutSessionCount] = useState(0);
  // Date Range States
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [dateRangeData, setDateRangeData] = useState(null);
  const [loadingDateRange, setLoadingDateRange] = useState(false);
  const [devBusy, setDevBusy] = useState(false);
  const [devMsg, setDevMsg] = useState('');

  useEffect(() => {
    fetchStats();
    fetchAllData();
    fetchCheckoutSessionCount();
  }, []);
  const fetchCheckoutSessionCount = async () => {
    try {
      const res = await fetchWithAuth(`${API_URL}/admin/checkout-sessions?page=1&limit=1`);
      if (res.success) setCheckoutSessionCount(res.total || 0);
    } catch (err) {
      console.error('Failed to fetch checkout session count:', err);
    }
  };
  const fetchStats = async () => {
    try {
      setLoading(true);
      setError('');

      const productsRes = await adminAPI.getAllProducts();
      const totalProducts = productsRes.success ? productsRes.count || productsRes.data?.length || 0 : 0;

      const ordersRes = await adminAPI.getOrderStats();
      const orderStats = ordersRes.success ? ordersRes.data : {};

      setStats({
        totalProducts,
        totalOrders: orderStats.totalOrders || 0,
        pendingOrders: orderStats.pendingOrders || 0,
      });
    } catch (err) {
      console.error('Error fetching stats:', err);
      setError(err.message || 'Failed to load dashboard data');
    } finally {
      setLoading(false);
    }
  };

  const fetchAllData = async () => {
    try {
      const response = await adminAPI.getAllOrders();
      if (response.success) {
        const orders = response.data || [];
        calculatePeriodStats(orders);
        processMonthlyData(orders);
        processYearlyData(orders);
      }
    } catch (err) {
      console.error('Error fetching data:', err);
    }
  };

  const fetchDateRangeData = async () => {
    if (!dateFrom || !dateTo) {
      setError('Please select both "From" and "To" dates');
      return;
    }

    try {
      setLoadingDateRange(true);
      setError('');
      const response = await adminAPI.getOrdersByDateRange(dateFrom, dateTo);
      if (response.success) {
        setDateRangeData(response.data);
      } else {
        setError(response.message || 'Failed to fetch date range data');
      }
    } catch (err) {
      console.error('Error fetching date range:', err);
      setError(err.message || 'Failed to fetch date range data');
    } finally {
      setLoadingDateRange(false);
    }
  };

  const calculatePeriodStats = (orders) => {
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());

    const todayStart = new Date(today);
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
    const yearStart = new Date(now.getFullYear(), 0, 1);

    const todayOrders = orders.filter(order => {
      const orderDate = new Date(order.createdAt);
      return orderDate >= todayStart && orderDate <= now && order.orderStatus !== 'cancelled';
    });

    const monthlyOrders = orders.filter(order => {
      const orderDate = new Date(order.createdAt);
      return orderDate >= monthStart && orderDate <= now && order.orderStatus !== 'cancelled';
    });

    const annualOrders = orders.filter(order => {
      const orderDate = new Date(order.createdAt);
      return orderDate >= yearStart && orderDate <= now && order.orderStatus !== 'cancelled';
    });

    const lifetimeOrders = orders.filter(order => order.orderStatus !== 'cancelled');

    const calculateMetrics = (ordersList) => {
      const totalSales = ordersList.reduce((sum, order) => sum + (order.totalAmount || 0), 0);

      // Calculate online revenue: online payments + delivery charges from COD orders
      const onlineRevenue = ordersList
        .filter(order => order.paymentMethod === 'online')
        .reduce((sum, order) => sum + (order.totalAmount || 0), 0) +
        ordersList
          .filter(order => order.paymentMethod === 'cod')
          .reduce((sum, order) => sum + (order.deliveryCharge || 0), 0);

      // Calculate COD revenue: COD payments without delivery charges
      const codRevenue = ordersList
        .filter(order => order.paymentMethod === 'cod')
        .reduce((sum, order) => sum + ((order.totalAmount || 0) - (order.deliveryCharge || 0)), 0);

      // Total delivery charges from COD orders
      const deliveryCharges = ordersList
        .filter(order => order.paymentMethod === 'cod')
        .reduce((sum, order) => sum + (order.deliveryCharge || 0), 0);

      return {
        orders: ordersList.length,
        sales: totalSales,
        onlineRevenue: onlineRevenue,
        codRevenue: codRevenue,
        deliveryCharges: deliveryCharges,
      };
    };

    setPeriodStats({
      today: calculateMetrics(todayOrders),
      monthly: calculateMetrics(monthlyOrders),
      annual: calculateMetrics(annualOrders),
      lifetime: calculateMetrics(lifetimeOrders),
    });
  };

  const processMonthlyData = (orders) => {
    const monthMap = {};
    const years = new Set();

    orders.forEach(order => {
      if (order.orderStatus === 'cancelled') return;

      const date = new Date(order.createdAt);
      const year = date.getFullYear();
      const month = date.getMonth();
      const amount = order.totalAmount || 0;
      const paymentMethod = order.paymentMethod || 'cod';
      const deliveryCharge = order.deliveryCharge || 0;

      years.add(year);
      const key = `${year}-${month}`;

      if (!monthMap[key]) {
        monthMap[key] = {
          year,
          month,
          monthName: new Date(year, month).toLocaleString('default', { month: 'short' }),
          displayName: `${new Date(year, month).toLocaleString('default', { month: 'short' })} ${year}`,
          total: 0,
          count: 0,
          onlineRevenue: 0,
          codRevenue: 0,
          deliveryCharges: 0,
        };
      }

      monthMap[key].total += amount;
      monthMap[key].count += 1;

      if (paymentMethod === 'online') {
        monthMap[key].onlineRevenue += amount;
      } else {
        // For COD: onlineRevenue gets delivery charge, codRevenue gets amount minus delivery charge
        monthMap[key].onlineRevenue += deliveryCharge;
        monthMap[key].codRevenue += (amount - deliveryCharge);
        monthMap[key].deliveryCharges += deliveryCharge;
      }
    });

    const sortedData = Object.values(monthMap).sort((a, b) => a.year - b.year || a.month - b.month);
    setMonthlyData(sortedData);
    setAvailableYears(Array.from(years).sort());

    if (years.size > 0) {
      setSelectedYear(Math.max(...years));
    }
  };

  const processYearlyData = (orders) => {
    const yearMap = {};

    orders.forEach(order => {
      if (order.orderStatus === 'cancelled') return;

      const date = new Date(order.createdAt);
      const year = date.getFullYear();
      const amount = order.totalAmount || 0;
      const paymentMethod = order.paymentMethod || 'cod';
      const deliveryCharge = order.deliveryCharge || 0;

      if (!yearMap[year]) {
        yearMap[year] = {
          year,
          total: 0,
          count: 0,
          onlineRevenue: 0,
          codRevenue: 0,
          deliveryCharges: 0,
        };
      }

      yearMap[year].total += amount;
      yearMap[year].count += 1;

      if (paymentMethod === 'online') {
        yearMap[year].onlineRevenue += amount;
      } else {
        // For COD: onlineRevenue gets delivery charge, codRevenue gets amount minus delivery charge
        yearMap[year].onlineRevenue += deliveryCharge;
        yearMap[year].codRevenue += (amount - deliveryCharge);
        yearMap[year].deliveryCharges += deliveryCharge;
      }
    });

    const sortedData = Object.values(yearMap).sort((a, b) => a.year - b.year);
    setYearlyData(sortedData);
  };

  const formatPrice = (price) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
    }).format(price || 0);
  };

  const statCards = [
    {
      title: 'Total Products',
      value: stats.totalProducts,
      icon: '📦',
      color: 'bg-blue-500',
      link: '/admin/products',
    },
    {
      title: 'Total Orders',
      value: stats.totalOrders,
      icon: '🛒',
      color: 'bg-green-500',
      link: '/admin/orders',
    },
    {
      title: 'Pending Orders',
      value: stats.pendingOrders,
      icon: '⏳',
      color: 'bg-yellow-500',
      link: '/admin/orders',
    },
  ];

  // Calculate totals
  const totalEarnings = yearlyData.reduce((sum, y) => sum + y.total, 0);
  const totalOrders = yearlyData.reduce((sum, y) => sum + y.count, 0);

  // Get current month data
  const currentMonth = new Date().getMonth();
  const currentYear = new Date().getFullYear();
  const currentMonthData = monthlyData.find(d => d.year === currentYear && d.month === currentMonth);
  const currentMonthEarnings = currentMonthData?.total || 0;
  const currentMonthOrders = currentMonthData?.count || 0;

  // Get current year data
  const currentYearData = yearlyData.find(d => d.year === currentYear);
  const currentYearEarnings = currentYearData?.total || 0;
  const currentYearOrders = currentYearData?.count || 0;

  // Get selected year monthly data for the table
  const selectedYearMonthlyData = monthlyData.filter(d => d.year === selectedYear);
  const selectedYearTotal = selectedYearMonthlyData.reduce((sum, d) => sum + d.total, 0);
  const selectedYearOrders = selectedYearMonthlyData.reduce((sum, d) => sum + d.count, 0);

  const periodCards = [
    {
      title: 'Today',
      icon: '📅',
      color: 'bg-purple-500',
      orders: periodStats.today.orders,
      sales: periodStats.today.sales,
      onlineRevenue: periodStats.today.onlineRevenue,
      codRevenue: periodStats.today.codRevenue,
      deliveryCharges: periodStats.today.deliveryCharges,
    },
    {
      title: 'This Month',
      icon: '📊',
      color: 'bg-indigo-500',
      orders: currentMonthOrders,
      sales: currentMonthEarnings,
      onlineRevenue: periodStats.monthly.onlineRevenue,
      codRevenue: periodStats.monthly.codRevenue,
      deliveryCharges: periodStats.monthly.deliveryCharges,
    },
    {
      title: 'This Year',
      icon: '📈',
      color: 'bg-red-500',
      orders: currentYearOrders,
      sales: currentYearEarnings,
      onlineRevenue: periodStats.annual.onlineRevenue,
      codRevenue: periodStats.annual.codRevenue,
      deliveryCharges: periodStats.annual.deliveryCharges,
    },
    {
      title: 'Lifetime',
      icon: '🏆',
      color: 'bg-[#5C3A21]',
      orders: periodStats.lifetime.orders,
      sales: periodStats.lifetime.sales,
      onlineRevenue: periodStats.lifetime.onlineRevenue,
      codRevenue: periodStats.lifetime.codRevenue,
      deliveryCharges: periodStats.lifetime.deliveryCharges,
    },
  ];

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#5C3A21]"></div>
      </div>
    );
  }

  return (
    <div className="px-4 pb-8">
      <div className='h-20'></div>
      {/* Developer-only button */}
      {/* <div className="bg-white rounded-xl shadow-sm p-6 mb-8 border-2 border-red-200">
        <h2 className="text-lg font-bold text-red-700 mb-3">🛠 Developer Tools</h2>
        <button
          onClick={async () => {
            if (!window.confirm('Run the product rename script?')) return;
            setDevBusy(true);
            setDevMsg('');
            try {
              const res = await fetchWithAuth(`${API_URL}/admin/dev/rename-product`, {
                method: 'POST',
              });
              if (!res.success) throw new Error(res.message || 'Failed');
              setDevMsg(`✅ ${res.message}`);
            } catch (err) {
              setDevMsg(`❌ ${err.message || 'Failed'}`);
            } finally {
              setDevBusy(false);
            }
          }}
          disabled={devBusy}
          className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition disabled:opacity-50"
        >
          {devBusy ? 'Working…' : 'Run Rename Script'}
        </button>
        {devMsg && <p className="mt-3 text-sm text-gray-700">{devMsg}</p>}
      </div> */}


      <div className="mb-6">
        <Link
          to="/admin/refers"
          className="flex items-center justify-between p-5 rounded-xl shadow-sm hover:shadow-md transition border-l-4 border-red-600 bg-gradient-to-r from-red-50 to-white"
        >
          <div className="flex items-center">
            <span className="text-3xl mr-4">🔗</span>
            <div>
              <p className="text-xs uppercase tracking-wide text-red-600 font-semibold">
                Referrals
              </p>
              <p className="text-lg font-bold text-gray-900">View Referral Orders</p>
              <p className="text-xs text-gray-500 mt-0.5">
                Orders placed using referral links
              </p>
            </div>
          </div>
          <span className="text-red-600 text-2xl">→</span>
        </Link>
      </div>
      <h1 className="text-2xl font-bold text-gray-900 mb-2">Dashboard</h1>
      <p className="text-gray-600 mb-8">Welcome to your admin panel</p>

      {error && (
        <div className="mb-6 p-4 bg-red-100 text-red-800 rounded-lg">
          {error}
        </div>
      )}

      {/* Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
        {statCards.map((card) => (
          <Link
            key={card.title}
            to={card.link}
            className="bg-white rounded-xl shadow-sm p-6 hover:shadow-md transition"
          >
            <div className="flex items-center">
              <div className={`${card.color} text-white rounded-lg p-3 text-2xl mr-4`}>
                {card.icon}
              </div>
              <div>
                <p className="text-sm text-gray-600">{card.title}</p>
                <p className="text-2xl font-bold text-gray-900">{card.value}</p>
              </div>
            </div>
          </Link>
        ))}
      </div>
      {/* Checkout Sessions Shortcut */}
      <div className="mb-8">
        <Link
          to="/admin/checkout-sessions"
          className="flex items-center justify-between p-5 bg-white rounded-xl shadow-sm hover:shadow-md border-l-4 border-[#5C3A21] transition"
        >
          <div className="flex items-center">
            <span className="text-3xl mr-4">🧾</span>
            <div>
              <p className="text-sm text-gray-600">Active Checkout Sessions</p>
              <p className="text-2xl font-bold text-[#5C3A21]">{checkoutSessionCount}</p>
              <p className="text-xs text-gray-500 mt-0.5">
                Users on checkout with a saved address
              </p>
            </div>
          </div>
          <span className="text-[#5C3A21] text-2xl">→</span>
        </Link>
      </div>

      {/* Date Range Filter - NEW SECTION */}
      <div className="mb-8">
        <h2 className="text-lg font-bold text-gray-900 mb-4">📅 Date Range Report</h2>
        <div className="bg-white rounded-xl shadow-sm p-6">
          <div className="flex flex-wrap items-end gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">From Date</label>
              <input
                type="date"
                value={dateFrom}
                onChange={(e) => setDateFrom(e.target.value)}
                className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#5C3A21] focus:border-transparent outline-none"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">To Date</label>
              <input
                type="date"
                value={dateTo}
                onChange={(e) => setDateTo(e.target.value)}
                className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#5C3A21] focus:border-transparent outline-none"
              />
            </div>
            <button
              onClick={fetchDateRangeData}
              disabled={loadingDateRange}
              className="px-6 py-2 bg-[#5C3A21] text-white rounded-lg hover:bg-[#4a2e1a] transition disabled:opacity-50"
            >
              {loadingDateRange ? 'Loading...' : 'Get Report'}
            </button>
            {(dateFrom || dateTo) && (
              <button
                onClick={() => {
                  setDateFrom('');
                  setDateTo('');
                  setDateRangeData(null);
                }}
                className="px-4 py-2 text-gray-600 hover:text-gray-800 transition"
              >
                Clear
              </button>
            )}
          </div>

          {/* Date Range Results */}
          {dateRangeData && (
            <div className="mt-6 border-t pt-4">
              <div className="flex items-center justify-between mb-4">
                <p className="text-sm text-gray-600">
                  Showing orders from <span className="font-semibold">{new Date(dateRangeData.dateRange.from).toLocaleDateString('en-IN')}</span>
                  to <span className="font-semibold">{new Date(dateRangeData.dateRange.to).toLocaleDateString('en-IN')}</span>
                </p>
                <p className="text-sm text-gray-600">
                  Total Orders: <span className="font-semibold">{dateRangeData.summary.totalOrders}</span>
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                <div className="bg-green-50 rounded-lg p-4 border border-green-200">
                  <div className="flex items-center gap-2 mb-2">
                    <span className="text-2xl">💳</span>
                    <h4 className="font-semibold text-gray-700">Online Revenue</h4>
                  </div>
                  <div className="space-y-1">
                    <p className="flex justify-between">
                      <span className="text-sm text-gray-600">Online Orders</span>
                      <span className="font-bold text-gray-900">{dateRangeData.summary.onlineOrders}</span>
                    </p>
                    <p className="flex justify-between border-t pt-1">
                      <span className="text-sm text-gray-600">COD Delivery Charges</span>
                      <span className="font-bold text-gray-900">{formatPrice(dateRangeData.summary.deliveryCharges || 0)}</span>
                    </p>
                    <p className="flex justify-between border-t pt-1">
                      <span className="text-sm text-gray-600">Total Online Revenue</span>
                      <span className="font-bold text-green-600">{formatPrice(dateRangeData.summary.onlineRevenue || 0)}</span>
                    </p>
                  </div>
                </div>

                <div className="bg-orange-50 rounded-lg p-4 border border-orange-200">
                  <div className="flex items-center gap-2 mb-2">
                    <span className="text-2xl">💰</span>
                    <h4 className="font-semibold text-gray-700">COD Revenue</h4>
                  </div>
                  <div className="space-y-1">
                    <p className="flex justify-between">
                      <span className="text-sm text-gray-600">COD Orders</span>
                      <span className="font-bold text-gray-900">{dateRangeData.summary.codOrders}</span>
                    </p>
                    <p className="flex justify-between border-t pt-1">
                      <span className="text-sm text-gray-600">COD Amount (excl. delivery)</span>
                      <span className="font-bold text-orange-600">{formatPrice(dateRangeData.summary.codRevenue || 0)}</span>
                    </p>
                  </div>
                </div>

                <div className="bg-[#5C3A21]/5 rounded-lg p-4 border border-[#5C3A21]/20">
                  <div className="flex items-center gap-2 mb-2">
                    <span className="text-2xl">📊</span>
                    <h4 className="font-semibold text-gray-700">Total Sales</h4>
                  </div>
                  <div className="space-y-1">
                    <p className="flex justify-between">
                      <span className="text-sm text-gray-600">Orders</span>
                      <span className="font-bold text-gray-900">{dateRangeData.summary.totalOrders}</span>
                    </p>
                    <p className="flex justify-between border-t pt-1">
                      <span className="text-sm text-gray-600">Amount</span>
                      <span className="font-bold text-[#5C3A21]">{formatPrice(dateRangeData.summary.totalSales)}</span>
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Quick Overview with Lifetime */}
      <div className="mb-8">
        <h2 className="text-lg font-bold text-gray-900 mb-4">📊 Quick Overview</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {periodCards.map((period) => (
            <div
              key={period.title}
              className="bg-white rounded-xl shadow-sm p-6 hover:shadow-md transition"
            >
              <div className="flex items-center mb-4">
                <div className={`${period.color} text-white rounded-lg p-3 text-2xl mr-4`}>
                  {period.icon}
                </div>
                <h3 className="text-lg font-semibold text-gray-900">{period.title}</h3>
              </div>
              <div className="space-y-2">
                <div className="flex justify-between items-center">
                  <span className="text-sm text-gray-600">Orders</span>
                  <span className="text-xl font-bold text-gray-900">{period.orders}</span>
                </div>
                <div className="flex justify-between items-center border-t pt-2">
                  <span className="text-sm text-gray-600">💳 Online Revenue</span>
                  <span className="text-lg font-semibold text-green-600">
                    {formatPrice(period.onlineRevenue)}
                  </span>
                </div>
                {period.deliveryCharges > 0 && (
                  <div className="flex justify-between items-center text-xs text-gray-500 pl-4">
                    <span className="text-sm">(incl. delivery charges)</span>
                    <span>{formatPrice(period.deliveryCharges)}</span>
                  </div>
                )}
                <div className="flex justify-between items-center">
                  <span className="text-sm text-gray-600">💰 COD Revenue</span>
                  <span className="text-lg font-semibold text-orange-600">
                    {formatPrice(period.codRevenue)}
                  </span>
                </div>
                <div className="flex justify-between items-center border-t pt-2">
                  <span className="text-sm text-gray-600">Total Sales</span>
                  <span className="text-xl font-bold text-[#5C3A21]">
                    {formatPrice(period.sales)}
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Graph Section */}
      <div className="mb-8">
        <div className="flex justify-between items-center mb-4 flex-wrap gap-2">
          <h2 className="text-lg font-bold text-gray-900">📈 Revenue Overview</h2>
          <div className="flex gap-2">
            <button
              onClick={() => setGraphView('monthly')}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition ${graphView === 'monthly'
                ? 'bg-[#5C3A21] text-white'
                : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                }`}
            >
              Monthly
            </button>
            <button
              onClick={() => setGraphView('yearly')}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition ${graphView === 'yearly'
                ? 'bg-[#5C3A21] text-white'
                : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                }`}
            >
              Yearly
            </button>
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-sm p-6">
          {/* Year Selector for Monthly View */}
          {graphView === 'monthly' && availableYears.length > 0 && (
            <div className="flex justify-between items-center mb-4 flex-wrap gap-2">
              <div className="flex items-center gap-2">
                <span className="text-sm text-gray-600">Select Year:</span>
                <select
                  value={selectedYear}
                  onChange={(e) => setSelectedYear(parseInt(e.target.value))}
                  className="px-3 py-1 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-[#5C3A21] focus:border-transparent outline-none bg-white"
                >
                  {availableYears.map(year => (
                    <option key={year} value={year}>{year}</option>
                  ))}
                </select>
              </div>
              <div className="flex items-center gap-4 bg-gray-50 px-4 py-2 rounded-lg">
                <div>
                  <span className="text-xs text-gray-500">Total {selectedYear} Earnings</span>
                  <p className="text-lg font-bold text-[#5C3A21]">{formatPrice(selectedYearTotal)}</p>
                </div>
                <div className="border-l pl-4">
                  <span className="text-xs text-gray-500">Total Orders</span>
                  <p className="text-lg font-bold text-gray-900">{selectedYearOrders}</p>
                </div>
              </div>
            </div>
          )}

          <div className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              {graphView === 'monthly' ? (
                <LineChart data={monthlyData.filter(d => d.year === selectedYear)}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                  <XAxis
                    dataKey="monthName"
                    stroke="#6b7280"
                    fontSize={12}
                  />
                  <YAxis
                    tickFormatter={(value) => `₹${value / 1000}k`}
                    stroke="#6b7280"
                    fontSize={12}
                  />
                  <Tooltip
                    formatter={(value) => formatPrice(value)}
                    labelFormatter={(label) => `${label} ${selectedYear}`}
                    contentStyle={{
                      backgroundColor: 'white',
                      border: '1px solid #e5e7eb',
                      borderRadius: '8px',
                      padding: '8px 12px'
                    }}
                  />
                  <Legend />
                  <Line
                    type="linear"
                    dataKey="onlineRevenue"
                    stroke="#22c55e"
                    strokeWidth={3}
                    dot={{ stroke: '#22c55e', strokeWidth: 2, r: 4, fill: 'white' }}
                    activeDot={{ r: 6, fill: '#22c55e' }}
                    name="Online Revenue"
                  />
                  <Line
                    type="linear"
                    dataKey="codRevenue"
                    stroke="#f97316"
                    strokeWidth={3}
                    dot={{ stroke: '#f97316', strokeWidth: 2, r: 4, fill: 'white' }}
                    activeDot={{ r: 6, fill: '#f97316' }}
                    name="COD Revenue"
                  />
                </LineChart>
              ) : (
                <LineChart data={yearlyData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                  <XAxis
                    dataKey="year"
                    stroke="#6b7280"
                    fontSize={12}
                  />
                  <YAxis
                    tickFormatter={(value) => `₹${value / 1000}k`}
                    stroke="#6b7280"
                    fontSize={12}
                  />
                  <Tooltip
                    formatter={(value) => formatPrice(value)}
                    contentStyle={{
                      backgroundColor: 'white',
                      border: '1px solid #e5e7eb',
                      borderRadius: '8px',
                      padding: '8px 12px'
                    }}
                  />
                  <Legend />
                  <Line
                    type="linear"
                    dataKey="onlineRevenue"
                    stroke="#22c55e"
                    strokeWidth={3}
                    dot={{ stroke: '#22c55e', strokeWidth: 2, r: 5, fill: 'white' }}
                    activeDot={{ r: 7, fill: '#22c55e' }}
                    name="Online Revenue"
                  />
                  <Line
                    type="linear"
                    dataKey="codRevenue"
                    stroke="#f97316"
                    strokeWidth={3}
                    dot={{ stroke: '#f97316', strokeWidth: 2, r: 5, fill: 'white' }}
                    activeDot={{ r: 7, fill: '#f97316' }}
                    name="COD Revenue"
                  />
                </LineChart>
              )}
            </ResponsiveContainer>
          </div>

          {/* Monthly Sales Table - Only for Monthly View */}
          {graphView === 'monthly' && selectedYearMonthlyData.length > 0 && (
            <div className="mt-6 border-t pt-4">
              <h3 className="text-sm font-semibold text-gray-700 mb-3">
                📋 Monthly Revenue Breakdown for {selectedYear}
              </h3>
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Month</th>
                      <th className="px-4 py-2 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Orders</th>
                      <th className="px-4 py-2 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Online Revenue</th>
                      <th className="px-4 py-2 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">COD Revenue</th>
                      <th className="px-4 py-2 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Delivery Charges</th>
                      <th className="px-4 py-2 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Total Sales</th>
                      <th className="px-4 py-2 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Avg Order</th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {selectedYearMonthlyData.map((month, index) => (
                      <tr key={index} className={index % 2 === 0 ? 'bg-white' : 'bg-gray-50'}>
                        <td className="px-4 py-2 whitespace-nowrap text-sm font-medium text-gray-900">
                          {month.monthName}
                        </td>
                        <td className="px-4 py-2 whitespace-nowrap text-sm text-gray-900 text-right">
                          {month.count}
                        </td>
                        <td className="px-4 py-2 whitespace-nowrap text-sm text-green-600 font-semibold text-right">
                          {formatPrice(month.onlineRevenue)}
                        </td>
                        <td className="px-4 py-2 whitespace-nowrap text-sm text-orange-600 font-semibold text-right">
                          {formatPrice(month.codRevenue)}
                        </td>
                        <td className="px-4 py-2 whitespace-nowrap text-sm text-blue-600 font-semibold text-right">
                          {formatPrice(month.deliveryCharges || 0)}
                        </td>
                        <td className="px-4 py-2 whitespace-nowrap text-sm font-semibold text-[#5C3A21] text-right">
                          {formatPrice(month.total)}
                        </td>
                        <td className="px-4 py-2 whitespace-nowrap text-sm text-gray-600 text-right">
                          {month.count > 0 ? formatPrice(month.total / month.count) : '-'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot className="bg-gray-100 font-bold">
                    <tr>
                      <td className="px-4 py-2 whitespace-nowrap text-sm text-gray-900">Total</td>
                      <td className="px-4 py-2 whitespace-nowrap text-sm text-gray-900 text-right">
                        {selectedYearMonthlyData.reduce((sum, m) => sum + m.count, 0)}
                      </td>
                      <td className="px-4 py-2 whitespace-nowrap text-sm text-green-600 text-right">
                        {formatPrice(selectedYearMonthlyData.reduce((sum, m) => sum + m.onlineRevenue, 0))}
                      </td>
                      <td className="px-4 py-2 whitespace-nowrap text-sm text-orange-600 text-right">
                        {formatPrice(selectedYearMonthlyData.reduce((sum, m) => sum + m.codRevenue, 0))}
                      </td>
                      <td className="px-4 py-2 whitespace-nowrap text-sm text-blue-600 text-right">
                        {formatPrice(selectedYearMonthlyData.reduce((sum, m) => sum + (m.deliveryCharges || 0), 0))}
                      </td>
                      <td className="px-4 py-2 whitespace-nowrap text-sm text-[#5C3A21] text-right">
                        {formatPrice(selectedYearMonthlyData.reduce((sum, m) => sum + m.total, 0))}
                      </td>
                      <td className="px-4 py-2 whitespace-nowrap text-sm text-gray-900 text-right">
                        {formatPrice(
                          selectedYearMonthlyData.reduce((sum, m) => sum + m.total, 0) /
                          selectedYearMonthlyData.reduce((sum, m) => sum + m.count, 0) || 0
                        )}
                      </td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Yearly Data Cards (for reference) */}
      {yearlyData.length > 1 && graphView === 'yearly' && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
          {yearlyData.map((year) => (
            <div
              key={year.year}
              className={`bg-white rounded-xl shadow-sm p-4 text-center cursor-pointer hover:shadow-md transition ${year.year === selectedYear ? 'border-2 border-[#5C3A21]' : ''
                }`}
              onClick={() => {
                setSelectedYear(year.year);
                setGraphView('monthly');
              }}
            >
              <p className="text-sm font-semibold text-gray-600">{year.year}</p>
              <p className="text-lg font-bold text-[#5C3A21]">{formatPrice(year.total)}</p>
              <p className="text-xs text-gray-500">{year.count} orders</p>
              <p className="text-xs text-green-600">Online: {formatPrice(year.onlineRevenue)}</p>
              <p className="text-xs text-orange-600">COD: {formatPrice(year.codRevenue)}</p>
            </div>
          ))}
        </div>
      )}

      {/* Quick Links */}
      <div className="bg-white rounded-xl shadow-sm p-6">
        <h2 className="text-lg font-bold text-gray-900 mb-4">Quick Actions</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Link
            to="/admin/products"
            className="flex items-center p-4 border border-gray-200 rounded-lg hover:border-[#5C3A21] hover:bg-[#5C3A21]/5 transition"
          >
            <span className="text-2xl mr-3">📦</span>
            <div>
              <p className="font-medium text-gray-900">Manage Products</p>
              <p className="text-sm text-gray-500">View, edit, and delete products</p>
            </div>
          </Link>

          <Link
            to="/admin/products/add"
            className="flex items-center p-4 border border-gray-200 rounded-lg hover:border-[#5C3A21] hover:bg-[#5C3A21]/5 transition"
          >
            <span className="text-2xl mr-3">➕</span>
            <div>
              <p className="font-medium text-gray-900">Add New Product</p>
              <p className="text-sm text-gray-500">Create a new product listing</p>
            </div>
          </Link>

          <Link
            to="/admin/orders"
            className="flex items-center p-4 border border-gray-200 rounded-lg hover:border-[#5C3A21] hover:bg-[#5C3A21]/5 transition"
          >
            <span className="text-2xl mr-3">🛒</span>
            <div>
              <p className="font-medium text-gray-900">View Orders</p>
              <p className="text-sm text-gray-500">Manage customer orders</p>
            </div>
          </Link>

          <Link
            to="/admin/checkout-sessions"
            className="flex items-center p-4 border border-gray-200 rounded-lg hover:border-[#5C3A21] hover:bg-[#5C3A21]/5 transition"
          >
            <span className="text-2xl mr-3">🧾</span>
            <div>
              <p className="font-medium text-gray-900">Checkout Sessions</p>
              <p className="text-sm text-gray-500">Users on checkout with saved address</p>
            </div>
          </Link>

          <a
            href="/"
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center p-4 border border-gray-200 rounded-lg hover:border-[#5C3A21] hover:bg-[#5C3A21]/5 transition"
          >
            <span className="text-2xl mr-3">🏪</span>
            <div>
              <p className="font-medium text-gray-900">View Store</p>
              <p className="text-sm text-gray-500">Open store in new tab</p>
            </div>
          </a>
        </div>
      </div>
    </div>
  );
};

export default AdminDashboard;
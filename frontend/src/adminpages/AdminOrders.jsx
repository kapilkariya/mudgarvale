import React, { useEffect, useMemo, useState } from 'react';
import { adminAPI } from '../config/api';
import * as XLSX from 'xlsx';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

// List of special product names (exact match)
const SPECIAL_PRODUCT_NAMES = [
  'Traditional Mudgar Model: 201',
  'Special Traditional Mudgar : 1',
  'Traditional Indian Club Mudgar Model: 13',
  'Indian Bheem Gada Model: 13',
  'Indian Ram Gada Model: 10',
  'Angad Gada',
  'Sena PushupBoard Model :6(3 feet)',
  'Sapate Board Model :7 (3 feet)',
  'Carving Hamuman Gada Model: 14',
  'Carving Hamuman Gada Model: 15',
  'Carving Hamuman Gada Model: 16',
  'Indian Club Mudgar Model:14',
  'Special Grip Mudgar Model:15'
];

// Free gift code → label mapping (0 = none)
const FREE_GIFT_LABELS = {
  0: null,
  1: 'Free 1 KG Gada',
  2: 'Free Sena Board',
};
const getFreeGiftLabel = (code) => FREE_GIFT_LABELS[code] || null;

// Helper: does this order contain any product in the "decor" category?
const hasDecorItems = (order) => {
  if (!order.items || !order.items.length) return false;
  return order.items.some((item) => item.category === 'decor');
};

// ✅ Only highlight when referredBy is one of the tracked referral IDs

const REFERRAL_IDS = ['1', '2', '3'];
const getReferralLabel = (order) => {
  const ref = order?.referredBy;
  if (ref === null || ref === undefined || ref === '' || ref === 0 || ref === '0') return null;
  const refStr = String(ref).trim();
  if (!REFERRAL_IDS.includes(refStr)) return null;   // ← only 1, 2, 3 get highlighted
  return `REF ${refStr}`;
};

// ✅ Categories for the Add Product dropdown
const PRODUCT_CATEGORIES = ['mudgar', 'gada', 'samtola', 'senaboard', 'sticks', 'decor'];

const emptyForm = (order) => ({
  customer: {
    name: order.user?.name || order.address?.name || '',
    email: order.user?.email || order.address?.email || '',
    phone: order.user?.phone || order.address?.phone || '',
    phone2: order.address?.phone2 || '',
  },
  address: {
    buildingFlatNo: order.address?.buildingFlatNo || '',
    address: order.address?.address || '',
    city: order.address?.city || '',
    state: order.address?.state || '',
    pincode: order.address?.pincode || '',
  },
  items: (order.items || []).map((item) => ({ ...item, selectedWeight: item.selectedWeight || '', quantity: item.quantity || 1, price: item.price || 0 })),
  subtotal: String(order.totalAmount - (order.deliveryCharge || 0)),
  totalAmount: String(order.totalAmount || 0),
  deliveryCharge: String(order.deliveryCharge || 0),
  markPartialPaid: false,
});

const inactivePaymentStatuses = ['cancelled_by_user', 'expired', 'failed'];

const filterOrdersByStatus = (orders, filter) => {
  if (filter === 'active') return orders.filter((order) => !inactivePaymentStatuses.includes(order.paymentStatus) && order.paymentStatus !== 'pending');
  if (filter === 'cancelled_failed') return orders.filter((order) => inactivePaymentStatuses.includes(order.paymentStatus));
  if (filter === 'pending_delivery') return orders.filter((order) =>
    !['delivered', 'cancelled', 'pending'].includes(order.orderStatus) &&
    order.paymentStatus !== 'pending'
  );
  if (filter === 'delivered' || filter === 'cancelled') return orders.filter((order) => order.orderStatus === filter);
  if (filter === 'all') return orders.filter((order) => order.paymentStatus !== 'pending');
  return orders;
};

const AdminOrders = () => {
  const [orders, setOrders] = useState([]);
  const [filteredDateOrders, setFilteredDateOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [loadingExport, setLoadingExport] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [updatingId, setUpdatingId] = useState(null);
  const [activeFilter, setActiveFilter] = useState('active');
  const [expandedOrder, setExpandedOrder] = useState(null);
  const [editingOrder, setEditingOrder] = useState(null);
  const [form, setForm] = useState(null);
  const [formError, setFormError] = useState('');
  const [showDownloadMenu, setShowDownloadMenu] = useState(false);


  // Export status filter — all checked by default (except cancelled)
  const [exportStatuses, setExportStatuses] = useState({
    confirmed: true,
    processing: true,
    shipped: true,
    delivered: true,
    cancelled: false,
  });

  const toggleExportStatus = (key) =>
    setExportStatuses((prev) => ({ ...prev, [key]: !prev[key] }));

  const selectedExportStatuses = Object.entries(exportStatuses)
    .filter(([, checked]) => checked)
    .map(([key]) => key);

  const noExportStatusSelected = selectedExportStatuses.length === 0;
  // Filter orders by the selected export statuses
  const filterForExport = (ordersToFilter) =>
    ordersToFilter.filter((order) =>
      selectedExportStatuses.includes(order.orderStatus)
    );

  // ✅ Products for the Add Product panel in Edit modal
  const [products, setProducts] = useState([]);

  const [currentPage, setCurrentPage] = useState(1);
  const [hasMoreOrders, setHasMoreOrders] = useState(false);
  const [totalOrdersCount, setTotalOrdersCount] = useState(0);
  const [allOrdersLoaded, setAllOrdersLoaded] = useState(false);

  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [isDateFilterActive, setIsDateFilterActive] = useState(false);
  const [dateFilteredOrders, setDateFilteredOrders] = useState([]);

  const [bulkStatus, setBulkStatus] = useState('');
  const [bulkUpdating, setBulkUpdating] = useState(false);
  const [bulkPreviewCount, setBulkPreviewCount] = useState(null);
  const [bulkSkippedCount, setBulkSkippedCount] = useState(0);

  const statusOptions = [
    { value: 'pending', label: 'Pending', color: 'bg-yellow-100 text-yellow-800' },
    { value: 'confirmed', label: 'Confirmed', color: 'bg-blue-100 text-blue-800' },
    { value: 'processing', label: 'Processing', color: 'bg-purple-100 text-purple-800' },
    { value: 'shipped', label: 'Shipped', color: 'bg-indigo-100 text-indigo-800' },
    { value: 'delivered', label: 'Delivered', color: 'bg-green-100 text-green-800' },
    { value: 'cancelled', label: 'Cancelled', color: 'bg-red-100 text-red-800' },
  ];
  const filterOptions = [
    { value: 'active', label: 'Active Orders' },
    { value: 'pending_delivery', label: 'Not Delivered' },
    { value: 'delivered', label: 'Delivered' },
    { value: 'cancelled', label: 'Cancelled' },
    { value: 'cancelled_failed', label: 'Cancelled / Failed' },
    { value: 'all', label: 'All Orders' },
  ];

  const loadOrders = async (page = 1, append = false) => {
    try {
      if (append) setLoadingMore(true); else setLoading(true);
      setError('');
      const response = await adminAPI.getOrdersPaginated(page, 20);
      if (response.success) {
        if (append) setOrders(prev => [...prev, ...response.data]);
        else setOrders(response.data);
        setCurrentPage(response.page);
        setHasMoreOrders(response.hasMore);
        setTotalOrdersCount(response.total);
        setAllOrdersLoaded(!response.hasMore);
      }
    } catch (err) { setError(err.message || 'Failed to fetch orders'); }
    finally { setLoading(false); setLoadingMore(false); }
  };

  const fetchAllOrdersForExport = async () => {
    try {
      setLoadingExport(true);
      setError('');
      const response = await adminAPI.getAllOrders();
      if (response.success) return response.data.filter(order => order.paymentStatus !== 'pending');
      return [];
    } catch (err) { setError(err.message || 'Failed to fetch orders for export'); return []; }
    finally { setLoadingExport(false); }
  };

  const loadMoreOrders = () => {
    if (hasMoreOrders && !loadingMore && !isDateFilterActive) loadOrders(currentPage + 1, true);
  };

  useEffect(() => {
    loadOrders(1, false);
    // ✅ Preload products once for the Add Product panel
    (async () => {
      try {
        const res = await adminAPI.getAllProducts();
        if (res.success) setProducts(res.data || []);
      } catch (err) {
        console.error('Failed to load products for admin orders:', err);
      }
    })();
  }, []);

  useEffect(() => {
    if (dateFrom && dateTo) filterOrdersByDate();
    else if (!dateFrom && !dateTo) {
      setIsDateFilterActive(false);
      setDateFilteredOrders([]);
      setFilteredDateOrders([]);
    }
  }, [dateFrom, dateTo]);

  const filterOrdersByDate = async () => {
    if (!dateFrom || !dateTo) {
      setIsDateFilterActive(false); setDateFilteredOrders([]); setFilteredDateOrders([]); return;
    }
    const fromDate = new Date(dateFrom);
    const toDate = new Date(dateTo);
    toDate.setHours(23, 59, 59, 999);
    fromDate.setHours(0, 0, 0, 0);
    const allOrders = await fetchAllOrdersForExport();
    const filtered = allOrders.filter(order => {
      const orderDate = new Date(order.createdAt);
      const orderDateOnly = new Date(orderDate.getFullYear(), orderDate.getMonth(), orderDate.getDate());
      const fromDateOnly = new Date(fromDate.getFullYear(), fromDate.getMonth(), fromDate.getDate());
      const toDateOnly = new Date(toDate.getFullYear(), toDate.getMonth(), toDate.getDate());
      return orderDateOnly >= fromDateOnly && orderDateOnly <= toDateOnly;
    });
    setDateFilteredOrders(filtered); setFilteredDateOrders(filtered); setIsDateFilterActive(true);
    if (filtered.length > 0) setSuccess(`Found ${filtered.length} orders between ${new Date(dateFrom).toLocaleDateString('en-IN')} and ${new Date(dateTo).toLocaleDateString('en-IN')}`);
    else setSuccess(`No orders found between ${new Date(dateFrom).toLocaleDateString('en-IN')} and ${new Date(dateTo).toLocaleDateString('en-IN')}`);
  };

  const clearDateFilter = () => {
    setDateFrom(''); setDateTo(''); setIsDateFilterActive(false);
    setDateFilteredOrders([]); setFilteredDateOrders([]); setSuccess('');
  };

  const refreshOrders = async () => {
    setExpandedOrder(null); setSuccess('');
    if (isDateFilterActive) await filterOrdersByDate();
    else await loadOrders(1, false);
  };

  const displayOrders = isDateFilterActive ? filteredDateOrders : orders;
  const filteredOrders = useMemo(() => filterOrdersByStatus(displayOrders, activeFilter), [activeFilter, displayOrders]);

  const updateOrderInList = (updated) => {
    setOrders((current) => current.map((order) => order._id === updated._id ? { ...updated, user: updated.user || updated.userId || order.user } : order));
    setFilteredDateOrders((current) => current.map((order) => order._id === updated._id ? { ...updated, user: updated.user || updated.userId || order.user } : order));
    setDateFilteredOrders((current) => current.map((order) => order._id === updated._id ? { ...updated, user: updated.user || updated.userId || order.user } : order));
  };

  const handleStatusChange = async (orderId, orderStatus) => {
    try {
      setUpdatingId(orderId);
      const response = await adminAPI.updateOrderStatus(orderId, orderStatus);
      if (response.success) updateOrderInList(response.data);
    } catch (err) { setError(err.message || 'Failed to update order status'); }
    finally { setUpdatingId(null); }
  };

  const previewBulkUpdate = async () => {
    if (!dateFrom || !dateTo) { setBulkPreviewCount(null); setBulkSkippedCount(0); return; }
    try {
      const response = await adminAPI.previewBulkUpdateOrderStatus(dateFrom, dateTo);
      if (response.success) {
        setBulkPreviewCount(response.data.affectedCount);
        setBulkSkippedCount(response.data.skippedCount);
      }
    } catch (err) { setBulkPreviewCount(null); setBulkSkippedCount(0); }
  };

  useEffect(() => {
    if (isDateFilterActive) previewBulkUpdate();
    else { setBulkPreviewCount(null); setBulkSkippedCount(0); setBulkStatus(''); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isDateFilterActive, dateFrom, dateTo]);

  const handleBulkStatusUpdate = async () => {
    if (!dateFrom || !dateTo) { setError('Please select both From and To dates.'); return; }
    if (!bulkStatus) { setError('Please choose a status to apply.'); return; }
    const statusLabel = statusOptions.find((o) => o.value === bulkStatus)?.label || bulkStatus;
    const fromLabel = new Date(dateFrom).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
    const toLabel = new Date(dateTo).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
    const confirmed = window.confirm(
      `⚠️ BULK STATUS UPDATE\n━━━━━━━━━━━━━━━━━━━━━━━━━━━\n\nYou are about to change the status of multiple orders.\n\n📅 Date Range:  ${fromLabel}  →  ${toLabel}\n🔄 New Status:  ${statusLabel}\n📦 Orders Affected:  ${bulkPreviewCount ?? '?'}\n${bulkSkippedCount > 0 ? `⏭️  Orders Skipped:  ${bulkSkippedCount}\n` : ''}\n━━━━━━━━━━━━━━━━━━━━━━━━━━━\n⚠️  This action cannot be undone.\n\n✅ Eligible orders will be updated.\n🚫 Pending-payment orders will NOT be changed.\n🚫 Cancelled orders will NOT be changed.\n\nDo you want to proceed?`
    );
    if (!confirmed) return;
    try {
      setBulkUpdating(true); setError(''); setSuccess('');
      const response = await adminAPI.bulkUpdateOrderStatus({ from: dateFrom, to: dateTo, orderStatus: bulkStatus });
      if (response.success) {
        setSuccess(response.message || 'Bulk status updated');
        setBulkStatus('');
        await refreshOrders();
        await previewBulkUpdate();
      } else throw new Error(response.message || 'Bulk update failed');
    } catch (err) { setError(err.message || 'Bulk update failed'); }
    finally { setBulkUpdating(false); }
  };

  const openEdit = (order) => {
    setEditingOrder(order);
    setForm(emptyForm(order));
    setFormError('');
    setSuccess('');
  };

  const updateField = (group, field, value) => setForm((current) => group === 'totals'
    ? { ...current, [field]: value }
    : { ...current, [group]: { ...current[group], [field]: value } });
  const updateItem = (index, field, value) => setForm((current) => ({ ...current, items: current.items.map((item, itemIndex) => itemIndex === index ? { ...item, [field]: value } : item) }));

  // ✅ Add a new product (from the Add Product panel) into form.items
  const addProductToForm = (newItem) => {
    setForm((current) => {
      if (!current) return current;
      const newItems = [...current.items, newItem];
      const newSubtotal = newItems.reduce(
        (sum, it) => sum + (Number(it.price) * Number(it.quantity)),
        0
      );
      const newTotal = newSubtotal + Number(current.deliveryCharge || 0);
      return {
        ...current,
        items: newItems,
        subtotal: String(newSubtotal),
        totalAmount: String(newTotal),
        markPartialPaid: true,
      };
    });
  };

  // ✅ Remove an item from form.items (useful when admin added wrong product)
  const removeItemFromForm = (index) => {
    setForm((current) => {
      if (!current) return current;
      const newItems = current.items.filter((_, i) => i !== index);
      const newSubtotal = newItems.reduce(
        (sum, it) => sum + (Number(it.price) * Number(it.quantity)),
        0
      );
      const newTotal = newSubtotal + Number(current.deliveryCharge || 0);
      return {
        ...current,
        items: newItems,
        subtotal: String(newSubtotal),
        totalAmount: String(newTotal),
        markPartialPaid: true,
      };
    });
  };

  const submitEdit = async (event) => {
    event.preventDefault();
    if (!form.items.length) {
      setFormError('An order must have at least one product.');
      return;
    }
    const subtotal = Number(form.subtotal);
    const totalAmount = Number(form.totalAmount);
    const itemsValid = form.items.every((item) => Number(item.selectedWeight) >= 0 && Number.isInteger(Number(item.quantity)) && Number(item.quantity) > 0 && Number(item.price) >= 0);
    if (!form.customer.name.trim() || !form.customer.phone.trim() || !itemsValid || !Number.isFinite(subtotal) || subtotal < 0 || !Number.isFinite(totalAmount) || totalAmount < subtotal) {
      setFormError('Enter a name and phone, complete valid product values, and a total that is not below subtotal.');
      return;
    }
    try {
      setUpdatingId(editingOrder._id);
      setFormError('');
      const response = await adminAPI.updateOrder(editingOrder._id, {
        ...form,
        subtotal,
        totalAmount,
        items: form.items.map((item) => ({ ...item, selectedWeight: String(item.selectedWeight), quantity: Number(item.quantity), price: Number(item.price) })),
        customer: { ...form.customer, phone2: form.customer.phone2 || '' },
        markPartialPaid: !!form.markPartialPaid,
      });
      if (response.success) {
        updateOrderInList(response.data);
        setEditingOrder(null);
        setForm(null);
        setSuccess(response.message || 'Order updated successfully.');
      }
    } catch (err) { setFormError(err.message || 'Failed to update order'); }
    finally { setUpdatingId(null); }
  };

  const formatPrice = (price) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' }).format(price || 0);
  const getStatus = (status) => statusOptions.find((option) => option.value === status) || { label: status, color: 'bg-gray-100 text-gray-800' };
  const formatDate = (date) => new Date(date).toLocaleString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });

  const prepareExportData = (ordersToExport) => {
  const rows = [];

  ordersToExport.forEach((order) => {
    const freeGiftLabel = getFreeGiftLabel(order.freeGift);

    // ---------- Common helpers ----------
    // Builds the items string (no star here anymore)
    const buildItemsList = (items) =>
      items?.map(item => {
        const weightPart = item.category !== 'senaboard'
          ? ` (${item.selectedWeight}${item.category === 'sticks' || item.category === 'decor' ? 'in' : 'kg'})`
          : '';
        return `${item.name}${weightPart} × ${item.quantity}`;
      }).join('; ') || '';

    const computeItemsWeight = (items) =>
      items?.reduce((sum, item) => {
        if (item.category === 'senaboard') return sum + 2 * item.quantity;
        if (item.category === 'sticks') return sum + 2 * item.quantity;
        if (item.category === 'decor') return sum + 4 * item.quantity;
        const w = parseFloat(item.selectedWeight);
        return sum + (Number.isFinite(w) ? w : 0) * item.quantity;
      }, 0) || 0;

    const computeItemsSubtotal = (items) =>
      items?.reduce((sum, item) => sum + (Number(item.price) || 0) * (Number(item.quantity) || 0), 0) || 0;

    const freeGiftWeight = order.freeGift === 1 ? 1 : order.freeGift === 2 ? 2 : 0;

    // ---------- Common order-level values ----------
    const amountPaid = Number(order.paidAmount || 0);
    const amountPending = Number(order.remainingAmount || 0);

    let paymentStatusDisplay = '';
    if (amountPending === 0 && amountPaid > 0) paymentStatusDisplay = 'Fully Paid';
    else if (amountPaid > 0 && amountPending > 0) paymentStatusDisplay = 'Partially Paid';
    else paymentStatusDisplay = 'Unpaid';

    const amountPendingDisplay =
      order.paymentMethod === 'online' && amountPending === 0 ? 'Paid' : amountPending;

    const buildingFlat = order.address?.buildingFlatNo || '';
    const addressLine = order.address?.address || '';
    const fullAddress = buildingFlat && addressLine ? `${buildingFlat}, ${addressLine}` : buildingFlat || addressLine;

    const specialItems = order.items?.filter(item => SPECIAL_PRODUCT_NAMES.includes(item.name)).map(() => `⭐⭐⭐ `).join('; ') || '';
    const decorItems = order.items?.filter(item => item.category === 'decor').map(() => `🌙🌙
🌙
 `).join('; ') || '';

    // ✅ Referral label for export — only REFERRAL_IDS get a label, others stay empty
    const refStr = String(order?.referredBy ?? '').trim();
    const referralLabel = REFERRAL_IDS.includes(refStr) ? refStr : '';

    const baseRow = {
      'Row Type': 'Full Order',
      'Order Number': order.orderNumber || '',
      'Customer Name': order.user?.name || order.address?.name || '',
      'Customer Email': order.user?.email || order.address?.email || '',
      'Address': fullAddress,
      'City': order.address?.city || '',
      'State': order.address?.state || '',
      'Pincode': order.address?.pincode || '',
      'Items': '',
      'Phone': order.address?.phone || '',
      'Phone 2': order.address?.phone2 || '',
      'Total Weight (kg)': '',
      'Total Amount': '',
      'Amount Paid': amountPaid,
      'Amount Pending': amountPendingDisplay,
      'Payment Method': order.paymentMethod === 'online' ? 'Online Payment' : 'Cash on Delivery',
      'Payment Status': paymentStatusDisplay,
      'Order Status': order.orderStatus || '',
      'Created Date': order.createdAt ? new Date(order.createdAt).toLocaleDateString('en-IN') : '',
      'Special Items': specialItems,
      'Decor Items': decorItems,
      'Free Gift': getFreeGiftLabel(order.freeGift) || '',
      'Referral': referralLabel, // ✅ New column
    };

    // ---------- Split items ----------
    const allItems = order.items || [];
    const sticksItems = allItems.filter(item => item.category === 'sticks');
    const nonSticksItems = allItems.filter(item => item.category !== 'sticks');

    const hasSticks = sticksItems.length > 0;
    const hasNonSticks = nonSticksItems.length > 0;

    const fullSubtotal = computeItemsSubtotal(allItems) || 1;

    // Prepaid → show 'Paid' for every row
    const isPrepaid = order.paymentMethod === 'online' && amountPending === 0;

    // ---------- Row 1: non-sticks only ----------
    if (hasNonSticks) {
      const nonSticksHasSpecial = nonSticksItems.some(item => SPECIAL_PRODUCT_NAMES.includes(item.name));

      const nonSticksList = buildItemsList(nonSticksItems);

      // Append free gift first, THEN star (if special)
      let nonSticksItemsList = nonSticksList;
      if (freeGiftLabel) {
        nonSticksItemsList = `${nonSticksItemsList}${nonSticksItemsList ? '; ' : ''}${freeGiftLabel} (free)`;
      }
      if (nonSticksHasSpecial && nonSticksItemsList) {
        nonSticksItemsList = `${nonSticksItemsList} ⭐⭐⭐`;
      }

      const nonSticksWeight = computeItemsWeight(nonSticksItems);
      const nonSticksTotalWeight = nonSticksWeight + freeGiftWeight;

      const nonSticksSubtotal = computeItemsSubtotal(nonSticksItems);
      const nonSticksPending = hasSticks
        ? Math.round(amountPending * (nonSticksSubtotal / fullSubtotal))
        : amountPending;
      const nonSticksPendingDisplay = isPrepaid ? 'Paid' : nonSticksPending;

      rows.push({
        ...baseRow,
        'Row Type': hasSticks ? 'Non-Sticks Only' : 'Full Order',
        'Items': nonSticksItemsList,
        'Total Weight (kg)': nonSticksTotalWeight.toFixed(2),
        'Total Amount': order.totalAmount || 0,
        'Amount Pending': nonSticksPendingDisplay,
      });
    }

    // ---------- Row 2: sticks only ----------
    if (hasSticks) {
      const sticksList = buildItemsList(sticksItems);
      // No special products in sticks, so no star here
      const sticksItemsList = sticksList;

      const sticksWeight = computeItemsWeight(sticksItems);
      const sticksSubtotal = computeItemsSubtotal(sticksItems);
      const sticksPending = hasNonSticks
        ? Math.round(amountPending * (sticksSubtotal / fullSubtotal))
        : amountPending;
      const sticksPendingDisplay = isPrepaid ? 'Paid' : sticksPending;

      rows.push({
        ...baseRow,
        'Row Type': hasNonSticks ? 'Sticks Only' : 'Sticks Only',
        'Items': sticksItemsList,
        'Total Weight (kg)': sticksWeight.toFixed(2),
        'Total Amount': order.totalAmount || 0,
        'Amount Pending': sticksPendingDisplay,
      });
    }
  });

  return rows;
};

  const exportToExcel = async () => {
    try {
      let ordersToExport;
      if (isDateFilterActive) ordersToExport = filteredDateOrders;
      else ordersToExport = await fetchAllOrdersForExport();

      if (!ordersToExport || !ordersToExport.length) {
        setError("No orders to export");
        return;
      }

      ordersToExport = filterForExport(ordersToExport);
      if (!ordersToExport.length) {
        setError("No orders match the selected statuses");
        return;
      }

      const rows = prepareExportData(ordersToExport);
      const workbook = XLSX.utils.book_new();
      const ws = XLSX.utils.json_to_sheet(rows);
      ws["!cols"] = [
        { wch: 15 }, { wch: 20 }, { wch: 25 }, { wch: 30 }, { wch: 15 },
        { wch: 15 }, { wch: 12 }, { wch: 40 }, { wch: 15 }, { wch: 15 },
        { wch: 16 }, { wch: 15 }, { wch: 15 }, { wch: 15 }, { wch: 20 },
        { wch: 18 }, { wch: 18 }, { wch: 15 }, { wch: 35 }, { wch: 20 },
        { wch: 20 }, { wch: 12 }, // ✅ width for Referral column
      ];
      XLSX.utils.book_append_sheet(workbook, ws, "Orders");

      // Manual Blob download (more reliable than XLSX.writeFile)
      const wbout = XLSX.write(workbook, { bookType: "xlsx", type: "array" });
      const blob = new Blob([wbout], {
        type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      const dateSuffix = isDateFilterActive ? `_${dateFrom}_to_${dateTo}` : "";
      link.href = url;
      link.download = `Orders_Export${dateSuffix}_${new Date()
        .toISOString()
        .slice(0, 10)}.xlsx`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);

      setSuccess(`Exported ${ordersToExport.length} orders to Excel`);
      setShowDownloadMenu(false);
    } catch (err) {
      setError(err.message || "Failed to export to Excel");
    }
  };

  const exportToCSV = async () => {
    try {
      let ordersToExport;
      if (isDateFilterActive) ordersToExport = filteredDateOrders;
      else ordersToExport = await fetchAllOrdersForExport();
      if (!ordersToExport || !ordersToExport.length) { setError('No orders to export'); return; }

      ordersToExport = filterForExport(ordersToExport);
      if (!ordersToExport.length) {
        setError('No orders match the selected statuses');
        return;
      }

      const rows = prepareExportData(ordersToExport);
      const headers = Object.keys(rows[0]);
      const csvRows = [headers.join(',')];
      for (const row of rows) {
        const values = headers.map(header => {
          let val = row[header] || '';
          val = String(val).replace(/×/g, 'x');
          return `"${val.replace(/"/g, '""')}"`;
        });
        csvRows.push(values.join(','));
      }
      const csvString = '\uFEFF' + csvRows.join('\n');
      const blob = new Blob([csvString], { type: 'text/csv;charset=utf-8;' });
      const link = document.createElement('a');
      link.href = URL.createObjectURL(blob);
      const dateSuffix = isDateFilterActive ? `_${dateFrom}_to_${dateTo}` : '';
      link.download = `Orders_Export${dateSuffix}_${new Date().toISOString().slice(0, 10)}.csv`;
      link.click();
      URL.revokeObjectURL(link.href);
      setSuccess(`Exported ${ordersToExport.length} orders to CSV`);
      setShowDownloadMenu(false);
    } catch (err) { setError(err.message || 'Failed to export to CSV'); }
  };

  const exportToPDF = async () => {
    try {
      let ordersToExport;
      if (isDateFilterActive) ordersToExport = filteredDateOrders;
      else ordersToExport = await fetchAllOrdersForExport();
      if (!ordersToExport || !ordersToExport.length) { setError('No orders to export'); return; }

      ordersToExport = filterForExport(ordersToExport);
      if (!ordersToExport.length) {
        setError('No orders match the selected statuses');
        return;
      }

      const doc = new jsPDF('landscape', 'mm', 'a4');
      const rows = prepareExportData(ordersToExport);
      const tableHeaders = Object.keys(rows[0]);
      const tableRows = rows.map(row => tableHeaders.map(header => row[header] || ''));
      doc.setFontSize(16); doc.text('Orders Report', 14, 15);
      doc.setFontSize(10); doc.text(`Generated: ${new Date().toLocaleString('en-IN')}`, 14, 22);
      doc.text(`Total Orders: ${ordersToExport.length}`, 14, 28);
      if (isDateFilterActive) doc.text(`Date Range: ${new Date(dateFrom).toLocaleDateString('en-IN')} to ${new Date(dateTo).toLocaleDateString('en-IN')}`, 14, 34);
      autoTable(doc, {
        head: [tableHeaders], body: tableRows,
        startY: isDateFilterActive ? 40 : 35,
        theme: 'grid',
        styles: { fontSize: 6, cellPadding: 1.5 },
        headStyles: { fillColor: [92, 58, 33], textColor: [255, 255, 255], fontSize: 6, fontStyle: 'bold' },
        columnStyles: { 0: { cellWidth: 18 }, 1: { cellWidth: 22 }, 2: { cellWidth: 28 }, 7: { cellWidth: 38 }, 19: { cellWidth: 45 } },
        didDrawPage: function (data) {
          doc.setFontSize(8);
          doc.text('MudgarVale - Orders Report', 14, data.settings.margin.bottom + 10);
        }
      });
      const dateSuffix = isDateFilterActive ? `_${dateFrom}_to_${dateTo}` : '';
      doc.save(`Orders_Export${dateSuffix}_${new Date().toISOString().slice(0, 10)}.pdf`);
      setSuccess(`Exported ${ordersToExport.length} orders to PDF`);
      setShowDownloadMenu(false);
    } catch (err) { setError(err.message || 'Failed to export to PDF'); }
  };

  if (loading) return <div className="flex items-center justify-center h-64"><div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#5C3A21]" /></div>;

  return <div className="px-4 pb-8">
    <div className="h-20" />
    <div className="mb-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
      <div><h1 className="text-2xl font-bold text-gray-900">Orders</h1><p className="text-gray-600 text-sm mt-1">Manage customer orders and update their status</p></div>
      <div className="flex items-center gap-2">
        <button onClick={refreshOrders} disabled={loading || loadingExport} className="px-4 py-2 rounded-lg transition font-medium text-sm bg-white border border-gray-300 text-gray-700 hover:bg-gray-50 disabled:opacity-50">Refresh</button>
        <div className="relative">
          <button
            onClick={() => setShowDownloadMenu(!showDownloadMenu)}
            disabled={loadingExport}
            className={`px-4 py-2 rounded-lg transition font-medium text-sm flex items-center gap-2 ${!loadingExport
              ? "bg-green-600 text-white hover:bg-green-700"
              : "bg-gray-400 text-white cursor-not-allowed"
              }`}
          >
            <span>⬇ Download</span>
            <span className="text-xs">▾</span>
            {loadingExport && <span className="ml-2">Loading...</span>}
            {isDateFilterActive && (
              <span className="bg-white/20 px-2 py-0.5 rounded text-xs">
                ({filteredDateOrders.length})
              </span>
            )}
            {!isDateFilterActive && (
              <span className="bg-white/20 px-2 py-0.5 rounded text-xs">(All)</span>
            )}
          </button>

          {showDownloadMenu && !loadingExport && (
            <div className="absolute right-0 mt-2 w-64 bg-white rounded-lg shadow-lg border border-gray-200 z-10">
              {/* Status filter checkboxes */}
              <div className="p-3 border-b border-gray-100">
                <p className="text-xs font-semibold text-gray-500 uppercase mb-2">
                  Include statuses
                </p>
                <div className="space-y-2">
                  {["confirmed", "processing", "shipped", "delivered", "cancelled"].map((status) => (
                    <label
                      key={status}
                      className="flex items-center gap-2 text-sm text-gray-700 cursor-pointer"
                    >
                      <input
                        type="checkbox"
                        checked={exportStatuses[status]}
                        onChange={() => toggleExportStatus(status)}
                        className="accent-[#5C3A21]"
                      />
                      <span className="capitalize">{status}</span>
                    </label>
                  ))}
                </div>

                {noExportStatusSelected && (
                  <p className="text-xs text-red-600 mt-2">
                    Select at least one status
                  </p>
                )}
              </div>

              {/* Format buttons */}
              <button
                onClick={exportToExcel}
                disabled={noExportStatusSelected}
                className="block w-full text-left px-4 py-3 hover:bg-gray-100 text-sm border-b border-gray-100 disabled:opacity-40 disabled:cursor-not-allowed"
              >
                <span className="text-lg mr-2">📊</span> Excel (.xlsx)
              </button>
              <button
                onClick={exportToCSV}
                disabled={noExportStatusSelected}
                className="block w-full text-left px-4 py-3 hover:bg-gray-100 text-sm border-b border-gray-100 disabled:opacity-40 disabled:cursor-not-allowed"
              >
                <span className="text-lg mr-2">📄</span> CSV (.csv)
              </button>
              <button
                onClick={exportToPDF}
                disabled={noExportStatusSelected}
                className="block w-full text-left px-4 py-3 hover:bg-gray-100 text-sm disabled:opacity-40 disabled:cursor-not-allowed"
              >
                <span className="text-lg mr-2">📕</span> PDF (.pdf)
              </button>
            </div>
          )}
        </div>
      </div>
    </div>

    {/* Date Range Filter + Bulk Status */}
    <div className="mb-6 p-4 bg-white rounded-xl shadow-sm border border-gray-200">
      <div className="flex flex-wrap items-end gap-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">From Date</label>
          <input type="date" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#5C3A21] focus:border-transparent outline-none" />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">To Date</label>
          <input type="date" value={dateTo} onChange={(e) => setDateTo(e.target.value)} className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#5C3A21] focus:border-transparent outline-none" />
        </div>
        {(dateFrom || dateTo) && (<button onClick={clearDateFilter} className="px-4 py-2 text-red-600 hover:text-red-800 transition font-medium">✕ Clear Dates</button>)}
        {isDateFilterActive && (
          <div className="flex items-end gap-2 ml-auto border-l border-gray-200 pl-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Bulk change status</label>
              <select value={bulkStatus} onChange={(e) => setBulkStatus(e.target.value)} disabled={bulkUpdating} className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#5C3A21] focus:border-transparent outline-none bg-white disabled:opacity-50">
                <option value="">— Choose status —</option>
                {statusOptions.filter((opt) => opt.value !== 'pending').map((opt) => (<option key={opt.value} value={opt.value}>{opt.label}</option>))}
              </select>
              {bulkPreviewCount !== null && (
                <p className="text-xs text-gray-500 mt-1">Will affect <span className="font-semibold text-[#5C3A21]">{bulkPreviewCount}</span> order(s)
                  {bulkSkippedCount > 0 && (<> · <span className="text-orange-600">{bulkSkippedCount} skipped</span></>)}
                </p>
              )}
            </div>
            <button onClick={handleBulkStatusUpdate} disabled={bulkUpdating || !bulkStatus || bulkPreviewCount === 0} className="px-4 py-2 bg-[#5C3A21] text-white rounded-lg hover:bg-[#4a2e1a] transition disabled:opacity-50 font-medium">{bulkUpdating ? 'Updating…' : 'Apply to all'}</button>
          </div>
        )}
        {isDateFilterActive && (<span className="text-sm text-gray-600 ml-2">Showing <span className="font-bold text-[#5C3A21]">{filteredDateOrders.length}</span> orders{dateFrom && dateTo && ` from ${new Date(dateFrom).toLocaleDateString('en-IN')} to ${new Date(dateTo).toLocaleDateString('en-IN')}`}</span>)}
        {!isDateFilterActive && totalOrdersCount > 0 && (<span className="text-sm text-gray-600 ml-2">Showing <span className="font-bold text-[#5C3A21]">{filteredOrders.length}</span> matching orders from <span className="font-bold">{orders.length}</span> loaded</span>)}
      </div>
    </div>

    {error && <Notice tone="red" message={error} dismiss={() => setError('')} />}
    {success && <Notice tone="green" message={success} dismiss={() => setSuccess('')} />}

    <div className="mb-6 overflow-x-auto pb-2">
      <div className="flex gap-2 min-w-max">
        {filterOptions.map((filter) => {
          const count = filterOrdersByStatus(displayOrders, filter.value).length;
          return (
            <button key={filter.value} onClick={() => setActiveFilter(filter.value)} className={`px-4 py-2 rounded-full text-sm font-medium transition ${activeFilter === filter.value ? 'bg-[#5C3A21] text-white' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'}`}>{filter.label} ({count})</button>
          );
        })}
      </div>
    </div>

    <div className="space-y-4">
      {filteredOrders.map((order) => <OrderCard key={order._id} order={order} expanded={expandedOrder === order._id} toggle={() => setExpandedOrder(expandedOrder === order._id ? null : order._id)} openEdit={() => openEdit(order)} status={getStatus(order.orderStatus)} statusOptions={statusOptions} updating={updatingId === order._id} onStatusChange={handleStatusChange} formatDate={formatDate} formatPrice={formatPrice} />)}
      {!filteredOrders.length && <div className="text-center py-12 bg-white rounded-xl text-gray-500">
        {isDateFilterActive ? 'No orders found in this date range.' : allOrdersLoaded ? 'No orders found.' : 'Loading orders...'}
      </div>}
    </div>

    {!isDateFilterActive && hasMoreOrders && (
      <div className="mt-6 text-center">
        <button onClick={loadMoreOrders} disabled={loadingMore} className="px-6 py-3 bg-[#5C3A21] text-white rounded-lg hover:bg-[#4a2e1a] transition disabled:opacity-50">{loadingMore ? 'Loading...' : 'Load More Orders'}</button>
      </div>
    )}

    {!isDateFilterActive && allOrdersLoaded && orders.length > 0 && (<p className="mt-6 text-center text-sm text-gray-500">All {totalOrdersCount} orders loaded</p>)}

    {editingOrder && form && <EditOrderModal
      form={form}
      products={products}
      onClose={() => { if (!updatingId) { setEditingOrder(null); setForm(null); } }}
      onSubmit={submitEdit}
      updateField={updateField}
      updateItem={updateItem}
      addProductToForm={addProductToForm}
      removeItemFromForm={removeItemFromForm}
      error={formError}
      saving={updatingId === editingOrder._id}
    />}
  </div>;
};

const Notice = ({ tone, message, dismiss }) => <div className={`mb-4 p-3 bg-${tone}-100 text-${tone}-800 rounded-lg text-sm`}>{message}<button onClick={dismiss} className="ml-4 underline">Dismiss</button></div>;

const OrderCard = ({ order, expanded, toggle, openEdit, status, statusOptions, updating, onStatusChange, formatDate, formatPrice }) => {
  const subtotal = order.totalAmount - (order.deliveryCharge || 0);
  const deliveryCharge = order.deliveryCharge || 0;

  // ✅ Referral info
  const referralLabel = getReferralLabel(order);
  const isReferred = !!referralLabel;

  const hasSpecialProducts = (order) => {
    if (!order.items || !order.items.length) return false;
    return order.items.some(item => SPECIAL_PRODUCT_NAMES.includes(item.name));
  };

  // ✅ Use backend-computed values — no local guessing
  const amountPaid = Number(order.paidAmount || 0);
  const amountPending = Number(order.remainingAmount || 0);

  const isCod = order.paymentMethod === 'cod';
  const paymentMethodLabel = isCod ? '💰 Cash on Delivery' : '💳 Online Payment';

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

  return <div className={`bg-white rounded-xl shadow-sm border overflow-hidden ${isReferred ? 'border-red-400' : 'border-gray-100'}`}>
    <div className="p-4 cursor-pointer active:bg-gray-50" onClick={toggle}>
      <div className="flex justify-between items-start mb-2">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <span className={`font-semibold text-sm ${isReferred ? 'text-red-600' : 'text-[#5C3A21]'}`}>#{order.orderNumber}</span>
            {isReferred && (
              <span className="text-xs bg-red-600 text-white px-2 py-0.5 rounded-full font-bold">
                {referralLabel}
              </span>
            )}
            {hasSpecialProducts(order) && (<span className="text-red-500 text-lg" title="Contains special products">⭐⭐⭐</span>)}
            {hasDecorItems(order) && (<span className="text-indigo-500 text-lg" title="Contains decor items">🌙🌙
              🌙
            </span>)}
            {getFreeGiftLabel(order.freeGift) && (<span className="text-xs bg-green-100 text-green-800 px-2 py-0.5 rounded-full font-medium">🎁 {getFreeGiftLabel(order.freeGift)}</span>)}
          </div>
          <div className="flex items-center gap-2 mt-1">
            <span className={`inline-flex px-2 py-0.5 rounded-full text-xs font-medium ${status.color}`}>{status.label}</span>
            <span className="text-xs text-gray-500">{formatDate(order.createdAt)}</span>
          </div>
        </div>
        <span className="text-gray-400">{expanded ? '⌃' : '⌄'}</span>
      </div>
      <div className="flex justify-between">
        <div>
          <p className="text-sm text-gray-600">{order.user?.name || order.address?.name || 'N/A'}</p>
          <p className="text-xs text-gray-500">{order.user?.email || order.address?.email}</p>
        </div>
        <p className={`font-bold ${isReferred ? 'text-red-600' : 'text-gray-900'}`}>{formatPrice(order.totalAmount)}</p>
      </div>
    </div>
    {expanded && <div className="border-t border-gray-100 p-4 bg-gray-50 space-y-4">
      <section className="text-sm space-y-1">
        <h4 className="text-xs font-semibold text-gray-500 uppercase mb-2">Customer & Shipping</h4>
        <p><span className="text-gray-600">Phone:</span> {order.address?.phone}</p>
        {order.address?.phone2 && (<p><span className="text-gray-600">Alt Phone:</span> {order.address?.phone2}</p>)}
        <p><span className="text-gray-600">Address:</span> {[order.address?.buildingFlatNo, order.address?.address, order.address?.city, order.address?.state, order.address?.pincode].filter(Boolean).join(', ')}</p>
      </section>
      <section>
        <h4 className="text-xs font-semibold text-gray-500 uppercase mb-2">Items</h4>
        {order.items?.map((item) => <div key={item._id || item.productId} className="bg-white rounded-lg p-2 text-sm mb-2">
          <div className="flex items-center gap-2">
            <p className="font-medium">{item.name}</p>
            {SPECIAL_PRODUCT_NAMES.includes(item.name) && (<span className="text-red-500 text-xs font-bold">★★★</span>)}
            {item.category === 'decor' && (<span className="text-indigo-500 text-xs font-bold">🌙🌙
              🌙
            </span>)}
          </div>
          <p className="text-gray-600 text-xs">{item.selectedWeight} {item.category === 'sticks' || item.category === 'decor' ? 'in' : 'kg'} × {item.quantity} · {formatPrice(item.price)} each</p>
        </div>)}
        {getFreeGiftLabel(order.freeGift) && (
          <div className="bg-green-50 border border-green-200 rounded-lg p-2 text-sm">
            <span className="font-medium text-green-800">🎁 {getFreeGiftLabel(order.freeGift)}</span>
          </div>
        )}
      </section>
      <section className="text-sm border-t pt-2">
        <p className="flex justify-between"><span className="text-gray-600">Subtotal</span><span>{formatPrice(subtotal)}</span></p>
        <p className="flex justify-between"><span className="text-gray-600">Delivery Charge</span><span>{formatPrice(deliveryCharge)}</span></p>
        <p className="flex justify-between font-bold text-base border-t pt-1 mt-1"><span className="text-gray-600">Total</span><span>{formatPrice(order.totalAmount)}</span></p>
      </section>
      <section className="border-t pt-2">
        <h4 className="text-xs font-semibold text-gray-500 uppercase mb-2">Payment Details</h4>
        <div className="bg-white rounded-lg p-3 space-y-1 text-sm">
          <p className="flex justify-between"><span className="text-gray-600">Payment Method</span><span className="font-medium">{paymentMethodLabel}</span></p>
          <p className="flex justify-between"><span className="text-gray-600">Payment Status</span><span className={`font-medium ${paymentStatusColor}`}>{paymentStatusLabel}</span></p>
          {amountPaid > 0 && (<p className="flex justify-between"><span className="text-gray-600">Amount Paid</span><span className="font-medium text-green-600">{formatPrice(amountPaid)}</span></p>)}
          {amountPending > 0 && (<p className="flex justify-between"><span className="text-gray-600">Amount Pending</span><span className="font-medium text-orange-600">{formatPrice(amountPending)}</span></p>)}
          {isCod && amountPending > 0 && (
            <p className="text-xs text-blue-600 mt-1">ℹ️ Advance {formatPrice(amountPaid)} received, balance {formatPrice(amountPending)} pending</p>
          )}
          {!isCod && amountPending === 0 && (
            <p className="text-xs text-green-600 mt-1">✅ Fully paid online</p>
          )}
        </div>
      </section>
      <div className="flex gap-2">
        <button onClick={(event) => { event.stopPropagation(); openEdit(); }} className="px-3 py-2 text-sm bg-[#5C3A21] text-white rounded-lg">Edit order</button>
        <select value={order.orderStatus} onClick={(event) => event.stopPropagation()} onChange={(event) => onStatusChange(order._id, event.target.value)} disabled={updating || order.orderStatus === 'pending'} title={order.orderStatus === 'pending' ? 'Pending orders are managed by the payment system' : ''} className="flex-1 text-sm border rounded-lg px-3 py-2 bg-white disabled:bg-gray-100 disabled:cursor-not-allowed">
          {order.orderStatus === 'pending' && (<option value="pending" disabled>Pending (auto-managed)</option>)}
          {statusOptions.filter((option) => option.value !== 'pending').map((option) => (<option key={option.value} value={option.value}>{option.label}</option>))}
        </select>
      </div>
    </div>}
  </div>;
};

// ✅ Add Product panel inside Edit modal
const AddProductPanel = ({ products, onAdd }) => {
  const [category, setCategory] = useState('');
  const [productId, setProductId] = useState('');
  const [weight, setWeight] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [open, setOpen] = useState(false);

  const filtered = products.filter((p) => p.category === category);
  const selected = filtered.find((p) => p._id === productId);
  const weights = Array.isArray(selected?.weights) ? selected.weights : [];

  const unitPrice = (() => {
    if (!selected) return 0;
    if (weights.length > 0 && weight) {
      const map = selected.pricePerWeight || {};
      const val = map[weight];
      return Number(val) || 0;
    }
    return Number(selected.price) || 0;
  })();

  const reset = () => {
    setCategory(''); setProductId(''); setWeight(''); setQuantity(1); setOpen(false);
  };

  const handleAdd = () => {
    if (!selected) return;
    if (weights.length > 0 && !weight) return;
    if (!Number.isInteger(quantity) || quantity < 1) return;

    const item = {
      productId: selected._id,
      name: selected.name,
      image: selected.image,
      category: selected.category,
      selectedWeight: weights.length > 0 ? String(weight) : '',
      price: unitPrice,
      quantity: Number(quantity),
    };
    onAdd(item);
    reset();
  };

  if (!open) {
    return (
      <div className="mb-3">
        <button type="button" onClick={() => setOpen(true)} className="px-3 py-2 text-sm bg-white border-2 border-dashed border-[#5C3A21] text-[#5C3A21] rounded-lg hover:bg-[#fdf6ec]">
          ➕ Add Product
        </button>
      </div>
    );
  }

  return (
    <div className="border-2 border-[#5C3A21] rounded-lg p-3 mb-3 bg-white">
      <div className="flex justify-between items-center mb-3">
        <h4 className="font-semibold text-sm">Add a product</h4>
        <button type="button" onClick={reset} className="text-gray-500 text-xs">✕ Cancel</button>
      </div>
      <div className="grid sm:grid-cols-2 gap-3 mb-3">
        <label className="block text-sm text-gray-700">
          Category
          <select value={category} onChange={(e) => { setCategory(e.target.value); setProductId(''); setWeight(''); }} className="mt-1 block w-full border rounded-lg px-3 py-2 bg-white">
            <option value="">— Choose category —</option>
            {PRODUCT_CATEGORIES.map((c) => (<option key={c} value={c}>{c.charAt(0).toUpperCase() + c.slice(1)}</option>))}
          </select>
        </label>
        <label className="block text-sm text-gray-700">
          Product
          <select value={productId} onChange={(e) => { setProductId(e.target.value); setWeight(''); }} disabled={!category} className="mt-1 block w-full border rounded-lg px-3 py-2 bg-white disabled:bg-gray-100">
            <option value="">{category ? '— Choose product —' : 'Pick a category first'}</option>
            {filtered.map((p) => (<option key={p._id} value={p._id}>{p.name}</option>))}
          </select>
        </label>
        {weights.length > 0 && (
          <label className="block text-sm text-gray-700">
            {selected?.category === 'sticks' || selected?.category === 'decor' ? 'Size / Length' : 'Weight'}
            <select value={weight} onChange={(e) => setWeight(e.target.value)} className="mt-1 block w-full border rounded-lg px-3 py-2 bg-white">
              <option value="">— Choose —</option>
              {weights.map((w) => (<option key={w} value={w}>{w} {selected?.category === 'sticks' || selected?.category === 'decor' ? 'in' : 'kg'}</option>))}
            </select>
          </label>
        )}
        <label className="block text-sm text-gray-700">
          Quantity
          <input type="number" min="1" step="1" value={quantity} onChange={(e) => setQuantity(Number(e.target.value))} className="mt-1 block w-full border rounded-lg px-3 py-2" />
        </label>
      </div>
      {selected && (
        <p className="text-xs text-gray-600 mb-3">
          Unit price: <span className="font-semibold">Rs. {unitPrice.toLocaleString('en-IN')}</span>
          {quantity > 0 && <> · Subtotal: <span className="font-semibold">Rs. {(unitPrice * quantity).toLocaleString('en-IN')}</span></>}
        </p>
      )}
      <button type="button" onClick={handleAdd} disabled={!selected || (weights.length > 0 && !weight)} className="px-4 py-2 text-sm bg-[#5C3A21] text-white rounded-lg disabled:opacity-50">
        Add to order
      </button>
    </div>
  );
};

const EditOrderModal = ({ form, products, onClose, onSubmit, updateField, updateItem, addProductToForm, removeItemFromForm, error, saving }) => <div className="fixed inset-0 z-50 bg-black/50 overflow-y-auto p-4">
  <form onSubmit={onSubmit} className="my-6 mx-auto max-w-3xl bg-white rounded-xl shadow-xl p-5">
    <div className="flex justify-between gap-4 mb-5">
      <h2 className="text-xl font-bold">Edit order</h2>
      <button type="button" onClick={onClose} disabled={saving} className="text-gray-500">Close</button>
    </div>
    {error && <div className="mb-4 p-3 bg-red-100 text-red-800 rounded text-sm">{error}</div>}

    <h3 className="font-semibold mb-2">Customer information</h3>
    <div className="grid sm:grid-cols-3 gap-3 mb-5">
      <Field label="Customer name" value={form.customer.name} onChange={(value) => updateField('customer', 'name', value)} required />
      <Field label="Email (fixed)" type="email" value={form.customer.email} readOnly />
      <Field label="Phone number" value={form.customer.phone} onChange={(value) => updateField('customer', 'phone', value)} required />
    </div>
    <div className="grid sm:grid-cols-3 gap-3 mb-5">
      <Field label="Alternate Phone" value={form.customer.phone2} onChange={(value) => updateField('customer', 'phone2', value)} placeholder="Optional" />
    </div>

    <h3 className="font-semibold mb-2">Shipping address</h3>
    <div className="grid sm:grid-cols-2 gap-3 mb-5">
      <Field label="Building / Flat" value={form.address.buildingFlatNo} onChange={(value) => updateField('address', 'buildingFlatNo', value)} />
      <Field label="Street address" value={form.address.address} onChange={(value) => updateField('address', 'address', value)} required />
      <Field label="City" value={form.address.city} onChange={(value) => updateField('address', 'city', value)} required />
      <Field label="State" value={form.address.state} onChange={(value) => updateField('address', 'state', value)} required />
      <Field label="Pincode" value={form.address.pincode} onChange={(value) => updateField('address', 'pincode', value)} required />
    </div>

    <h3 className="font-semibold mb-2">Products</h3>
    <AddProductPanel products={products} onAdd={addProductToForm} />

    {form.markPartialPaid && (
      <p className="mb-3 text-xs text-blue-700 bg-blue-50 border border-blue-200 rounded px-3 py-2">
        ℹ️ Payment status will be set to <strong>Partially Paid</strong> on save (because a product was added).
      </p>
    )}

    <div className="space-y-3 mb-5">
      {form.items.map((item, index) => <div key={item._id || item.productId || index} className="border rounded-lg p-3">
        <div className="flex justify-between items-center mb-2">
          <p className="font-medium">{item.name}</p>
          <button
            type="button"
            onClick={() => removeItemFromForm(index)}
            disabled={form.items.length <= 1}
            className="text-xs text-red-600 hover:text-red-800 disabled:opacity-40 disabled:cursor-not-allowed"
          >
            Remove
          </button>
        </div>
        <div className="grid sm:grid-cols-3 gap-3">
          <Field label="Weight (kg)" type="number" min="0" step="any" value={item.selectedWeight} onChange={(value) => updateItem(index, 'selectedWeight', value)} required />
          <Field label="Quantity" type="number" min="1" step="1" value={item.quantity} onChange={(value) => updateItem(index, 'quantity', value)} required />
          <Field label="Unit price" type="number" min="0" step="any" value={item.price} onChange={(value) => updateItem(index, 'price', value)} required />
        </div>
      </div>)}
    </div>

    <h3 className="font-semibold mb-2">Order totals</h3>
    <div className="grid sm:grid-cols-2 gap-3 mb-5">
      <Field label="Subtotal" type="number" min="0" step="any" value={form.subtotal} onChange={(value) => updateField('totals', 'subtotal', value)} required />
      <Field label="Total price" type="number" min="0" step="any" value={form.totalAmount} onChange={(value) => updateField('totals', 'totalAmount', value)} required />
    </div>
    <div className="flex justify-end gap-3">
      <button type="button" onClick={onClose} disabled={saving} className="px-4 py-2 border rounded-lg">Cancel</button>
      <button disabled={saving} className="px-4 py-2 bg-[#5C3A21] text-white rounded-lg disabled:opacity-60">{saving ? 'Saving…' : 'Save changes'}</button>
    </div>
  </form>
</div>;

const Field = ({ label, type = 'text', value, onChange, ...props }) => <label className="block text-sm text-gray-700">{label}<input type={type} value={value} onChange={onChange ? (event) => onChange(event.target.value) : undefined} className="mt-1 block w-full border rounded-lg px-3 py-2" {...props} /></label>;

export default AdminOrders;
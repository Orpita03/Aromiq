const express = require('express');
const { orders, perfumes } = require('../data/store');
const { requireAuth, optionalAuth, requireAdmin } = require('../middleware/auth');

const router = express.Router();

const DELIVERY_STEPS = [
  'Pending',
  'Confirmed',
  'Processing',
  'Shipped',
  'Out for Delivery',
  'Delivered'
];

const ALLOWED_STATUSES = [...DELIVERY_STEPS, 'Cancelled'];

const ALLOWED_PAYMENT_STATUSES = [
  'Pay on delivery',
  'Awaiting manual verification',
  'Paid',
  'Refunded'
];

const DEFAULT_NOTES = {
  Pending: 'Order placed and awaiting confirmation.',
  Confirmed: 'Order confirmed by AROMIQ.',
  Processing: 'Order is being packed for dispatch.',
  Shipped: 'Order handed over to the courier.',
  'Out for Delivery': 'Order is out for delivery.',
  Delivered: 'Order delivered successfully.',
  Cancelled: 'Order has been cancelled.'
};

function cleanPhoneNumber(phone) {
  return String(phone || '').replace(/[\s-]/g, '').trim();
}

function createOrderId() {
  let id = 'ARQ' + Date.now().toString().slice(-8);
  while (orders.some(o => o.id === id)) {
    id = 'ARQ' + Math.floor(10000000 + Math.random() * 90000000);
  }
  return id;
}

function findOrder(id) {
  const target = String(id || '').trim().toUpperCase();
  return orders.find(o => o.id.toUpperCase() === target);
}

function isOwner(order, user) {
  if (!order || !user) return false;
  if (order.userId && order.userId === user.id) return true;
  if (order.customer.email && user.email) {
    return order.customer.email.toLowerCase() === user.email.toLowerCase();
  }
  return false;
}

// build progress steps for tracking bar
function getProgress(order) {
  if (order.orderStatus === 'Cancelled') {
    return {
      isCancelled: true,
      currentStatus: 'Cancelled',
      percentage: 0,
      steps: DELIVERY_STEPS.map(step => ({
        status: step,
        completed: false,
        current: false
      }))
    };
  }

  let currentIndex = DELIVERY_STEPS.indexOf(order.orderStatus);
  if (currentIndex === -1) currentIndex = 0;

  return {
    isCancelled: false,
    currentStatus: order.orderStatus,
    percentage: Math.round((currentIndex / (DELIVERY_STEPS.length - 1)) * 100),
    steps: DELIVERY_STEPS.map((step, index) => ({
      status: step,
      completed: index <= currentIndex,
      current: index === currentIndex
    }))
  };
}

// hide phone/address for guest tracking
function formatOrder(order, includePrivate = true) {
  return {
    ...order,
    customer: includePrivate
      ? order.customer
      : { name: order.customer.name, city: order.customer.city },
    progress: getProgress(order)
  };
}

// update status, payment, and courier info
function updateOrderDetails(order, body, adminEmail) {
  const { orderStatus, paymentStatus, courier, trackingNumber, estimatedDelivery, currentLocation, note } = body || {};

  if (orderStatus !== undefined && !ALLOWED_STATUSES.includes(orderStatus)) {
    return 'Invalid order status.';
  }
  if (paymentStatus !== undefined && !ALLOWED_PAYMENT_STATUSES.includes(paymentStatus)) {
    return 'Invalid payment status.';
  }

  if (orderStatus !== undefined) {
    order.orderStatus = orderStatus;
  }

  if (paymentStatus !== undefined) {
    order.paymentStatus = paymentStatus;
  } else if (orderStatus === 'Delivered' && order.paymentStatus !== 'Refunded') {
    order.paymentStatus = 'Paid';
  }

  if (courier !== undefined) order.tracking.courier = String(courier).trim();
  if (trackingNumber !== undefined) order.tracking.trackingNumber = String(trackingNumber).trim();
  if (estimatedDelivery !== undefined) order.tracking.estimatedDelivery = String(estimatedDelivery).trim();
  if (currentLocation !== undefined) order.tracking.currentLocation = String(currentLocation).trim();

  const now = new Date().toISOString();
  order.updatedAt = now;

  const customNote = typeof note === 'string' ? note.trim() : '';
  const historyNote = customNote || (orderStatus ? DEFAULT_NOTES[orderStatus] : 'Delivery tracking details updated.');

  order.statusHistory.push({
    status: order.orderStatus,
    note: historyNote,
    location: order.tracking.currentLocation || '',
    updatedBy: adminEmail || 'admin',
    timestamp: now
  });

  return null;
}

// place order
router.post('/', optionalAuth, (req, res) => {
  const { customer, payment, sender, transaction, items } = req.body || {};

  if (!Array.isArray(items) || items.length === 0) {
    return res.status(400).json({ error: 'Your cart is empty. Add a perfume before checkout.' });
  }

  if (!customer?.name?.trim() || !customer?.phone?.trim() || !customer?.address?.trim() || !customer?.city?.trim()) {
    return res.status(400).json({ error: 'Please fill in all required delivery fields.' });
  }

  // check BD phone number
  const cleanPhone = cleanPhoneNumber(customer.phone);
  if (!/^01[3-9]\d{8}$/.test(cleanPhone)) {
    return res.status(400).json({ error: 'Enter a valid Bangladesh mobile number (11 digits, starting with 01).' });
  }

  if (!['COD', 'bKash', 'Nagad'].includes(payment)) {
    return res.status(400).json({ error: 'Invalid payment method.' });
  }

  if (payment !== 'COD' && (!sender?.trim() || !transaction?.trim())) {
    return res.status(400).json({ error: 'For mobile payment, enter the sender number and transaction ID.' });
  }

  // calculate total from server prices
  let total = 0;
  const verifiedItems = [];

  for (const item of items) {
    const perfume = perfumes.find(p => String(p.id) === String(item.id));
    if (!perfume) {
      return res.status(400).json({ error: `Perfume not found (ID: ${item.id}).` });
    }

    const qty = Number(item.quantity);
    if (!Number.isInteger(qty) || qty < 1) {
      return res.status(400).json({ error: `Invalid quantity for perfume "${perfume.name}".` });
    }

    total += perfume.price * qty;
    verifiedItems.push({
      id: perfume.id,
      name: perfume.name,
      price: perfume.price,
      quantity: qty
    });
  }

  const now = new Date().toISOString();
  const isCustomer = req.user && req.user.role === 'customer';

  const newOrder = {
    id: createOrderId(),
    userId: isCustomer ? req.user.id : null,
    createdAt: now,
    updatedAt: now,
    customer: {
      name: customer.name.trim(),
      phone: cleanPhone,
      email: customer.email?.trim() || (isCustomer ? req.user.email : ''),
      address: customer.address.trim(),
      city: customer.city.trim()
    },
    payment,
    paymentStatus: payment === 'COD' ? 'Pay on delivery' : 'Awaiting manual verification',
    orderStatus: 'Pending',
    sender: payment === 'COD' ? '' : sender.trim(),
    transaction: payment === 'COD' ? '' : transaction.trim(),
    items: verifiedItems,
    total,
    tracking: {
      courier: '',
      trackingNumber: '',
      estimatedDelivery: '',
      currentLocation: ''
    },
    statusHistory: [
      {
        status: 'Pending',
        note: DEFAULT_NOTES.Pending,
        location: '',
        updatedBy: req.user?.email || 'customer',
        timestamp: now
      }
    ]
  };

  orders.push(newOrder);
  res.status(201).json(formatOrder(newOrder, true));
});

// track order by id
router.get('/track/:id', optionalAuth, (req, res) => {
  const order = findOrder(req.params.id);
  const canViewDirectly = req.user && (req.user.role === 'admin' || isOwner(order, req.user));

  if (canViewDirectly) {
    if (!order) return res.status(404).json({ error: 'Order not found.' });
    return res.json(formatOrder(order, true));
  }

  const phone = cleanPhoneNumber(req.query.phone);
  if (!phone) {
    return res.status(400).json({ error: 'Please provide the phone number used when placing this order.' });
  }
  if (!order || order.customer.phone !== phone) {
    return res.status(404).json({ error: 'Order not found. Please check your order number and phone number.' });
  }

  res.json(formatOrder(order, false));
});

// logged-in customer orders
router.get('/my-orders', requireAuth, (req, res) => {
  const myOrders = orders
    .filter(order => isOwner(order, req.user))
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
    .map(order => formatOrder(order, true));

  res.json(myOrders);
});

// all orders (admin)
router.get('/', requireAuth, requireAdmin, (req, res) => {
  const allOrders = orders.map(order => formatOrder(order, true));
  res.json(allOrders);
});

// update status (admin)
router.patch('/:id/status', requireAuth, requireAdmin, (req, res) => {
  const order = findOrder(req.params.id);
  if (!order) return res.status(404).json({ error: 'Order not found.' });

  const error = updateOrderDetails(order, req.body, req.user.email);
  if (error) return res.status(400).json({ error });

  res.json(formatOrder(order, true));
});

// update tracking info (admin)
router.patch('/:id/tracking', requireAuth, requireAdmin, (req, res) => {
  const order = findOrder(req.params.id);
  if (!order) return res.status(404).json({ error: 'Order not found.' });

  const error = updateOrderDetails(order, req.body, req.user.email);
  if (error) return res.status(400).json({ error });

  res.json(formatOrder(order, true));
});

// cancel pending order
router.patch('/:id/cancel', optionalAuth, (req, res) => {
  const order = findOrder(req.params.id);
  const { phone, reason } = req.body || {};
  const canCancelDirectly = req.user && (req.user.role === 'admin' || isOwner(order, req.user));

  if (!canCancelDirectly) {
    const cleanPhone = cleanPhoneNumber(phone);
    if (!cleanPhone) {
      return res.status(400).json({ error: 'Please provide the phone number used for this order to cancel it.' });
    }
    if (!order || order.customer.phone !== cleanPhone) {
      return res.status(404).json({ error: 'Order not found. Please check your order number and phone number.' });
    }
  } else if (!order) {
    return res.status(404).json({ error: 'Order not found.' });
  }

  if (order.orderStatus !== 'Pending') {
    return res.status(400).json({
      error: `Orders with status "${order.orderStatus}" cannot be cancelled.`
    });
  }

  const now = new Date().toISOString();
  order.orderStatus = 'Cancelled';
  order.updatedAt = now;
  order.statusHistory.push({
    status: 'Cancelled',
    note: reason && String(reason).trim()
      ? `Cancelled by customer: ${String(reason).trim()}`
      : 'Order cancelled by customer.',
    location: order.tracking.currentLocation || '',
    updatedBy: req.user?.email || 'customer',
    timestamp: now
  });

  res.json(formatOrder(order, canCancelDirectly));
});

module.exports = router;

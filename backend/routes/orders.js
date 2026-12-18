const express = require('express');
const { orders, perfumes } = require('../data/store');
const { requireAuth, requireAdmin } = require('../middleware/auth');

const router = express.Router();

// 1. Place a new order (Public - supports guest & logged-in customers)
router.post('/', (req, res) => {
  const { customer, payment, sender, transaction, items } = req.body;

  if (!Array.isArray(items) || items.length === 0) {
    return res.status(400).json({ error: 'Your cart is empty. Add a perfume before checkout.' });
  }

  if (!customer?.name?.trim() || !customer?.phone?.trim() || !customer?.address?.trim() || !customer?.city?.trim()) {
    return res.status(400).json({ error: 'Please fill in all required delivery fields.' });
  }

  // Validate Bangladesh mobile number (11 digits starting with 013-019)
  const cleanPhone = String(customer.phone).replace(/[\s-]/g, '');
  if (!/^01[3-9]\d{8}$/.test(cleanPhone)) {
    return res.status(400).json({ error: 'Enter a valid Bangladesh mobile number (11 digits, starting with 01).' });
  }

  const allowedPayments = ['COD', 'bKash', 'Nagad'];
  if (!allowedPayments.includes(payment)) {
    return res.status(400).json({ error: 'Invalid payment method.' });
  }

  if (payment !== 'COD' && (!sender?.trim() || !transaction?.trim())) {
    return res.status(400).json({ error: 'For mobile payment, enter the sender number and transaction ID.' });
  }

  // Recalculate total on the server using real perfume prices
  let total = 0;
  const verifiedItems = [];

  for (const item of items) {
    const perfume = perfumes.find(p => String(p.id) === String(item.id));
    if (!perfume) {
      return res.status(400).json({ error: `Perfume not found (ID: ${item.id}).` });
    }
    const qty = Math.max(1, Number(item.quantity) || 1);
    total += perfume.price * qty;
    verifiedItems.push({
      id: perfume.id,
      name: perfume.name,
      price: perfume.price,
      quantity: qty
    });
  }

  const newOrder = {
    id: 'ARQ' + Date.now().toString().slice(-8),
    createdAt: new Date().toISOString(),
    customer: {
      name: customer.name.trim(),
      phone: cleanPhone,
      email: customer.email?.trim() || '',
      address: customer.address.trim(),
      city: customer.city.trim()
    },
    payment,
    paymentStatus: payment === 'COD' ? 'Pay on delivery' : 'Awaiting manual verification',
    orderStatus: 'Pending',
    sender: payment === 'COD' ? '' : sender.trim(),
    transaction: payment === 'COD' ? '' : transaction.trim(),
    items: verifiedItems,
    total
  };

  orders.push(newOrder);
  res.status(201).json(newOrder);
});

// 2. Get all orders (Admin only)
router.get('/', requireAuth, requireAdmin, (req, res) => {
  res.json(orders);
});
// Update order delivery status (Admin only)
router.patch('/:id/status', requireAuth, requireAdmin, (req, res) => {
  const { orderStatus } = req.body;
  const allowed = ['Pending', 'Processing', 'Out for Delivery', 'Delivered', 'Cancelled'];
  if (!allowed.includes(orderStatus)) {
    return res.status(400).json({ error: 'Invalid order status.' });
  }

  const order = orders.find(o => String(o.id) === String(req.params.id));
  if (!order) {
    return res.status(404).json({ error: 'Order not found.' });
  }

  order.orderStatus = orderStatus;
  if (orderStatus === 'Delivered') {
    order.paymentStatus = 'Paid';
  }

  res.json(order);
});

module.exports = router;

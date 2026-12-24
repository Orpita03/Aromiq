const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { users } = require('../data/store');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();
const JWT_SECRET = process.env.JWT_SECRET || 'aromiq_dev_secret_change_in_production';

const COOKIE_OPTIONS = {
  httpOnly: true,
  sameSite: 'lax',
  secure: process.env.NODE_ENV === 'production'
};

// set auth cookie and send user without passwordHash
function sendAuthSession(res, user) {
  const token = jwt.sign(
    { id: user.id, email: user.email, role: user.role },
    JWT_SECRET,
    { expiresIn: '7d' }
  );

  res.cookie('aromiq_token', token, {
    ...COOKIE_OPTIONS,
    maxAge: 7 * 24 * 60 * 60 * 1000 // 7 days
  });

  const { passwordHash, ...safeUser } = user;
  res.json({ user: safeUser });
}

// customer signup
router.post('/signup', async (req, res) => {
  const { name, email, phone, address, password } = req.body || {};

  if (!name?.trim() || !email?.trim() || !phone?.trim() || !address?.trim() || !password) {
    return res.status(400).json({ error: 'All fields are required.' });
  }
  if (password.length < 8) {
    return res.status(400).json({ error: 'Password must contain at least 8 characters.' });
  }

  const normalizedEmail = email.trim().toLowerCase();
  if (users.some(u => u.email === normalizedEmail)) {
    return res.status(409).json({ error: 'An account with this email already exists. Please sign in.' });
  }

  const passwordHash = await bcrypt.hash(password, 10);
  const newUser = {
    id: 'cust-' + Date.now(),
    name: name.trim(),
    email: normalizedEmail,
    phone: phone.trim(),
    address: address.trim(),
    passwordHash,
    role: 'customer',
    createdAt: new Date().toISOString()
  };

  users.push(newUser);
  sendAuthSession(res, newUser);
});

// customer login
router.post('/customer-login', async (req, res) => {
  const { email, password } = req.body || {};
  const normalizedEmail = email?.trim().toLowerCase();

  const customer = users.find(u => u.email === normalizedEmail && u.role === 'customer');
  if (!customer || !(await bcrypt.compare(password || '', customer.passwordHash))) {
    return res.status(401).json({ error: 'Email or password is incorrect.' });
  }

  sendAuthSession(res, customer);
});

// admin login
router.post('/admin-login', async (req, res) => {
  const { email, password } = req.body || {};
  const normalizedEmail = email?.trim().toLowerCase();

  const admin = users.find(u => u.email === normalizedEmail && u.role === 'admin');
  if (!admin || !(await bcrypt.compare(password || '', admin.passwordHash))) {
    return res.status(401).json({ error: 'Invalid administrator email or password.' });
  }

  sendAuthSession(res, admin);
});

// current user
router.get('/me', requireAuth, (req, res) => {
  const user = users.find(u => u.id === req.user.id);
  if (!user) return res.status(401).json({ error: 'User not found' });

  const { passwordHash, ...safeUser } = user;
  res.json({ user: safeUser });
});

// logout
router.post('/logout', (req, res) => {
  res.clearCookie('aromiq_token', COOKIE_OPTIONS);
  res.json({ message: 'Signed out' });
});

module.exports = router;

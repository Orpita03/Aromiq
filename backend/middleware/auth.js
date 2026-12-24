const jwt = require('jsonwebtoken');

const JWT_SECRET = process.env.JWT_SECRET || 'aromiq_dev_secret_change_in_production';

// require logged in user
exports.requireAuth = (req, res, next) => {
  const token = req.cookies.aromiq_token;
  if (!token) {
    return res.status(401).json({ error: 'Not authenticated' });
  }

  try {
    req.user = jwt.verify(token, JWT_SECRET);
    next();
  } catch {
    res.status(401).json({ error: 'Invalid or expired session' });
  }
};

// check cookie if logged in, otherwise continue as guest
exports.optionalAuth = (req, res, next) => {
  const token = req.cookies.aromiq_token;
  if (!token) {
    req.user = null;
    return next();
  }

  try {
    req.user = jwt.verify(token, JWT_SECRET);
  } catch {
    req.user = null;
  }
  next();
};

// admin only
exports.requireAdmin = (req, res, next) => {
  if (!req.user || req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Admin access required' });
  }
  next();
};

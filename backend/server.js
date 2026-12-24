require('dotenv').config();
const express = require('express');
const cors = require('cors');
const cookieParser = require('cookie-parser');
const path = require('path');

const app = express();

const allowedOrigins = new Set([
  'http://localhost:5173',
  'http://127.0.0.1:5173',
  'http://localhost:4173',
  'http://127.0.0.1:4173'
]);
if (process.env.CLIENT_URL) {
  for (const url of process.env.CLIENT_URL.split(',')) {
    const trimmed = url.trim();
    if (trimmed) allowedOrigins.add(trimmed);
  }
}

// middleware
app.use(cors({
  origin(origin, callback) {
    if (!origin || allowedOrigins.has(origin)) {
      return callback(null, true);
    }
    return callback(new Error('Not allowed by CORS'));
  },
  credentials: true
}));
app.use(express.json());
app.use(cookieParser());

// serve uploaded images
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// api routes
app.use('/api/auth', require('./routes/auth'));
app.use('/api/perfumes', require('./routes/perfumes'));
app.use('/api/orders', require('./routes/orders'));

// health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'AROMIQ backend is running' });
});

// error handler
app.use((err, req, res, next) => {
  if (err && (err.name === 'MulterError' || err.status === 400)) {
    return res.status(400).json({ error: err.message || 'Invalid request' });
  }
  res.status(500).json({ error: 'Internal server error' });
});

const PORT = process.env.PORT || 5001;
app.listen(PORT, () => {
  console.log(`AROMIQ backend running on http://localhost:${PORT}`);
});

require('dotenv').config();
const express = require('express');
const cors = require('cors');
const cookieParser = require('cookie-parser');
const path = require('path');

const app = express();

// Middleware
app.use(cors({
  origin: process.env.CLIENT_URL || 'http://localhost:5173',
  credentials: true
}));
app.use(express.json());
app.use(cookieParser());

// Serve uploaded perfume photos
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Routes
app.use('/api/auth', require('./routes/auth'));
app.use('/api/perfumes', require('./routes/perfumes'));
app.use('/api/orders', require('./routes/orders'));

// Basic health check route
app.get('/api/health', (req, res) => {
  res.json({ status: 'AROMIQ backend is running' });
});

// Error handler (catches multer file size/type errors)
app.use((err, req, res, next) => {
  res.status(400).json({ error: err.message || 'Something went wrong' });
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`AROMIQ backend running on http://localhost:${PORT}`);
});

const express = require('express');
const multer = require('multer');
const path = require('path');
const { perfumes } = require('../data/store');
const { requireAuth, requireAdmin } = require('../middleware/auth');

const router = express.Router();

// Configure multer for perfume image uploads (saved in backend/uploads/)
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, 'uploads/'),
  filename: (req, file, cb) => {
    const uniqueName = Date.now() + '-' + Math.round(Math.random() * 1e9) + path.extname(file.originalname);
    cb(null, uniqueName);
  }
});

const upload = multer({
  storage,
  limits: { fileSize: 1.5 * 1024 * 1024 }, // 1.5 MB max
  fileFilter: (req, file, cb) => {
    if (file.mimetype.startsWith('image/')) cb(null, true);
    else cb(new Error('Please choose an image file.'));
  }
});

// 1. Get all perfumes (Public)
router.get('/', (req, res) => {
  res.json(perfumes);
});

// 2. Add a new perfume (Admin only)
router.post('/', requireAuth, requireAdmin, upload.single('image'), (req, res) => {
  const { name, family, notes, price, description } = req.body;

  if (!name?.trim()) {
    return res.status(400).json({ error: 'Perfume name is required.' });
  }

  const parsedNotes = Array.isArray(notes)
    ? notes
    : String(notes || '').split(',').map(n => n.trim()).filter(Boolean);

  const newPerfume = {
    id: String(Date.now()),
    name: name.trim(),
    brand: 'AROMIQ EDITION',
    family: family || 'Amber',
    notes: parsedNotes,
    description: description?.trim() || 'Added from the AROMIQ admin dashboard.',
    price: Number(price) || 1400,
    image: req.file ? `/uploads/${req.file.filename}` : ''
  };

  perfumes.push(newPerfume);
  res.status(201).json(newPerfume);
});

// 3. Delete a perfume (Admin only)
router.delete('/:id', requireAuth, requireAdmin, (req, res) => {
  const index = perfumes.findIndex(p => String(p.id) === String(req.params.id));
  if (index === -1) {
    return res.status(404).json({ error: 'Perfume not found.' });
  }

  perfumes.splice(index, 1);
  res.json({ message: 'Perfume deleted.' });
});

module.exports = router;

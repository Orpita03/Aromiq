const express = require('express');
const fs = require('fs');
const multer = require('multer');
const path = require('path');
const { perfumes } = require('../data/store');
const { requireAuth, requireAdmin } = require('../middleware/auth');

const router = express.Router();

const UPLOADS_DIR = path.join(__dirname, '..', 'uploads');
fs.mkdirSync(UPLOADS_DIR, { recursive: true });

const ALLOWED_TYPES = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
  'image/gif': '.gif'
};

// multer storage for perfume images
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, UPLOADS_DIR),
  filename: (req, file, cb) => {
    const ext = ALLOWED_TYPES[file.mimetype] || '.jpg';
    const uniqueName = Date.now() + '-' + Math.round(Math.random() * 1e9) + ext;
    cb(null, uniqueName);
  }
});

const upload = multer({
  storage,
  limits: { fileSize: 1.5 * 1024 * 1024 }, // 1.5 MB max
  fileFilter: (req, file, cb) => {
    if (ALLOWED_TYPES[file.mimetype]) {
      cb(null, true);
    } else {
      const err = new Error('Please choose a JPG, PNG, WEBP, or GIF image file.');
      err.status = 400;
      cb(err);
    }
  }
});

// keep rating between 1 and 5
function clampRating(value, fallback = 4) {
  const num = Number(value);
  if (!Number.isFinite(num) || num < 1) return fallback;
  return Math.min(5, Math.round(num));
}

// split comma notes and remove duplicates
function parseNotes(notes) {
  const rawList = Array.isArray(notes) ? notes : String(notes || '').split(',');
  const unique = [];
  for (const item of rawList) {
    const clean = String(item).trim();
    const exists = unique.some(n => n.toLowerCase() === clean.toLowerCase());
    if (clean && !exists) {
      unique.push(clean);
    }
  }
  return unique;
}

function removeImageFile(imageUrl) {
  if (imageUrl && imageUrl.startsWith('/uploads/')) {
    const filePath = path.join(UPLOADS_DIR, path.basename(imageUrl));
    fs.unlink(filePath, () => {});
  }
}

// get all perfumes
router.get('/', (req, res) => {
  res.json(perfumes);
});

// get single perfume
router.get('/:id', (req, res) => {
  const perfume = perfumes.find(p => String(p.id) === String(req.params.id));
  if (!perfume) {
    return res.status(404).json({ error: 'Perfume not found.' });
  }
  res.json(perfume);
});

// add perfume (admin)
router.post('/', requireAuth, requireAdmin, upload.single('image'), (req, res) => {
  const { name, brand, family, occasion, notes, price, description, longevity, projection } = req.body || {};

  if (!name?.trim()) {
    if (req.file) fs.unlink(req.file.path, () => {});
    return res.status(400).json({ error: 'Perfume name is required.' });
  }

  const parsedPrice = Number(price);
  if (price !== undefined && price !== '' && (!Number.isFinite(parsedPrice) || parsedPrice <= 0)) {
    if (req.file) fs.unlink(req.file.path, () => {});
    return res.status(400).json({ error: 'Price must be a positive number.' });
  }

  const newPerfume = {
    id: String(Date.now()),
    name: name.trim(),
    brand: brand?.trim() || 'AROMIQ EDITION',
    family: family?.trim() || 'Amber',
    occasion: occasion?.trim() || 'Daily',
    notes: parseNotes(notes),
    description: description?.trim() || 'Added from the AROMIQ admin dashboard.',
    price: Number.isFinite(parsedPrice) && parsedPrice > 0 ? Math.round(parsedPrice) : 1400,
    longevity: clampRating(longevity, 4),
    projection: clampRating(projection, 4),
    image: req.file ? `/uploads/${req.file.filename}` : ''
  };

  perfumes.push(newPerfume);
  res.status(201).json(newPerfume);
});

// edit perfume (admin)
router.put('/:id', requireAuth, requireAdmin, upload.single('image'), (req, res) => {
  const perfume = perfumes.find(p => String(p.id) === String(req.params.id));
  if (!perfume) {
    if (req.file) fs.unlink(req.file.path, () => {});
    return res.status(404).json({ error: 'Perfume not found.' });
  }

  const { name, brand, family, occasion, notes, price, description, longevity, projection, removeImage } = req.body || {};

  if (!name?.trim()) {
    if (req.file) fs.unlink(req.file.path, () => {});
    return res.status(400).json({ error: 'Perfume name is required.' });
  }

  const parsedPrice = Number(price);
  if (price !== undefined && price !== '' && (!Number.isFinite(parsedPrice) || parsedPrice <= 0)) {
    if (req.file) fs.unlink(req.file.path, () => {});
    return res.status(400).json({ error: 'Price must be a positive number.' });
  }

  perfume.name = name.trim();
  perfume.brand = brand?.trim() || perfume.brand || 'AROMIQ EDITION';
  perfume.family = family?.trim() || perfume.family || 'Amber';
  perfume.occasion = occasion?.trim() || perfume.occasion || 'Daily';
  perfume.notes = parseNotes(notes);
  perfume.description = description?.trim() || perfume.description;
  if (Number.isFinite(parsedPrice) && parsedPrice > 0) {
    perfume.price = Math.round(parsedPrice);
  }
  perfume.longevity = clampRating(longevity, perfume.longevity || 4);
  perfume.projection = clampRating(projection, perfume.projection || 4);

  if (req.file) {
    removeImageFile(perfume.image);
    perfume.image = `/uploads/${req.file.filename}`;
  } else if (removeImage === 'true') {
    removeImageFile(perfume.image);
    perfume.image = '';
  }

  res.json(perfume);
});

// delete perfume (admin)
router.delete('/:id', requireAuth, requireAdmin, (req, res) => {
  const index = perfumes.findIndex(p => String(p.id) === String(req.params.id));
  if (index === -1) {
    return res.status(404).json({ error: 'Perfume not found.' });
  }

  const [removed] = perfumes.splice(index, 1);
  removeImageFile(removed.image);

  res.json({ message: 'Perfume deleted.' });
});

module.exports = router;

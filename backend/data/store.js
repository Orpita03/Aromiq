const bcrypt = require('bcryptjs');

// Pre-hashed demo admin password: AromiqAdmin@2026
const adminPasswordHash = bcrypt.hashSync('AromiqAdmin@2026', 10);

const users = [
  {
    id: 'admin-1',
    name: 'AROMIQ Admin',
    email: 'admin@aromiq.com',
    passwordHash: adminPasswordHash,
    phone: '',
    address: '',
    role: 'admin'
  }
];

const perfumes = [
  { id: '1', name: 'Amber Noir', brand: 'AROMIQ EDITION', family: 'Amber', notes: ['Amber', 'Vanilla', 'Sandalwood'], description: 'A warm, smooth amber fragrance with a soft vanilla finish.', price: 1450, image: '' },
  { id: '2', name: 'Velvet Tobacco', brand: 'AROMIQ EDITION', family: 'Woody', notes: ['Tobacco', 'Spice', 'Cedar'], description: 'A rich woody scent with aromatic spice and tobacco warmth.', price: 1650, image: '' },
  { id: '3', name: 'Vanilla Dusk', brand: 'AROMIQ EDITION', family: 'Gourmand', notes: ['Vanilla', 'Tonka', 'Musk'], description: 'Creamy vanilla and tonka balanced with clean musk.', price: 1350, image: '' },
  { id: '4', name: 'Ocean Muse', brand: 'AROMIQ EDITION', family: 'Fresh', notes: ['Marine', 'Bergamot', 'Musk'], description: 'A bright fresh scent inspired by sea air and citrus.', price: 1250, image: '' },
  { id: '5', name: 'Rose Éclat', brand: 'AROMIQ EDITION', family: 'Floral', notes: ['Rose', 'Jasmine', 'White Musk'], description: 'A modern floral blend with a delicate musky base.', price: 1500, image: '' },
  { id: '6', name: 'Smoked Woods', brand: 'AROMIQ EDITION', family: 'Woody', notes: ['Vetiver', 'Cedar', 'Leather'], description: 'Dry woods, earthy vetiver and a subtle leather accord.', price: 1750, image: '' }
];

const orders = [];

module.exports = { users, perfumes, orders };

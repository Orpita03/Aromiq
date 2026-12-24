const bcrypt = require('bcryptjs');

// demo admin password: AromiqAdmin@2026
const adminPasswordHash = bcrypt.hashSync('AromiqAdmin@2026', 10);

// in-memory data (resets on restart)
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
  {
    id: '1',
    name: 'Amber Noir',
    brand: 'AROMIQ EDITION',
    family: 'Amber',
    occasion: 'Evening',
    notes: ['Amber', 'Vanilla', 'Sandalwood'],
    description: 'A warm, smooth amber fragrance with a soft vanilla finish and creamy woods.',
    price: 1450,
    longevity: 5,
    projection: 4,
    image: ''
  },
  {
    id: '2',
    name: 'Velvet Tobacco',
    brand: 'AROMIQ EDITION',
    family: 'Woody',
    occasion: 'Date Night',
    notes: ['Tobacco', 'Spicy', 'Cedar'],
    description: 'A rich woody scent with aromatic spice and warm tobacco leaf.',
    price: 1650,
    longevity: 5,
    projection: 4,
    image: ''
  },
  {
    id: '3',
    name: 'Vanilla Dusk',
    brand: 'AROMIQ EDITION',
    family: 'Gourmand',
    occasion: 'Date Night',
    notes: ['Vanilla', 'Sweet', 'Musky'],
    description: 'Creamy vanilla and roasted tonka balanced with soft clean musk.',
    price: 1350,
    longevity: 4,
    projection: 3,
    image: ''
  },
  {
    id: '4',
    name: 'Ocean Muse',
    brand: 'AROMIQ EDITION',
    family: 'Fresh',
    occasion: 'Daily',
    notes: ['Marine', 'Citrus', 'Fresh'],
    description: 'A bright fresh scent inspired by cool sea air and crisp citrus.',
    price: 1250,
    longevity: 3,
    projection: 3,
    image: ''
  },
  {
    id: '5',
    name: 'Rose Éclat',
    brand: 'AROMIQ EDITION',
    family: 'Floral',
    occasion: 'Office',
    notes: ['Floral', 'Rose', 'Musky'],
    description: 'A modern floral blend of velvety rose petals and a delicate musky base.',
    price: 1500,
    longevity: 4,
    projection: 3,
    image: ''
  },
  {
    id: '6',
    name: 'Smoked Woods',
    brand: 'AROMIQ EDITION',
    family: 'Woody',
    occasion: 'Evening',
    notes: ['Woody', 'Cedar', 'Leather'],
    description: 'Dry cedar woods, earthy vetiver, and a refined dark leather accord.',
    price: 1750,
    longevity: 5,
    projection: 5,
    image: ''
  }
];

const orders = [];

module.exports = { users, perfumes, orders };

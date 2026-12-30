require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');
const mongoose = require('mongoose');

const Product = require('./models/Product');
const authRoutes = require('./routes/auth');
const productRoutes = require('./routes/products');
const orderRoutes = require('./routes/orders');

const app = express();
const PORT = process.env.PORT || 3000;
const MONGO_URI = process.env.MONGO_URI || 'mongodb://localhost:27017/ecommerce';

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

app.use('/api/auth', authRoutes);
app.use('/api/products', productRoutes);
app.use('/api/orders', orderRoutes);

app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

async function seedProducts() {
  const count = await Product.countDocuments();
  if (count === 0) {
    await Product.insertMany([
      { name: 'Wireless Headphones', description: 'Comfortable over-ear Bluetooth headphones.', price: 59.99, stock: 15 },
      { name: 'Mechanical Keyboard', description: 'Compact 75% tactile mechanical keyboard.', price: 89.99, stock: 10 },
      { name: 'USB-C Hub', description: '7-in-1 USB-C adapter with HDMI and SD card reader.', price: 34.99, stock: 25 }
    ]);
    console.log('Seeded initial sample products.');
  }
}

mongoose
  .connect(MONGO_URI)
  .then(async () => {
    console.log('Connected to MongoDB');
    await seedProducts();
    app.listen(PORT, () => {
      console.log(`E-Commerce app running at http://localhost:${PORT}`);
    });
  })
  .catch((err) => {
    console.error('MongoDB connection error:', err.message);
    process.exit(1);
  });

require('dotenv').config();
const mongoose = require('mongoose');
const connectDB = require('../config/db');
const Product = require('../models/Product');

const sampleProducts = [
  {
    name: 'Wireless Headphones',
    price: 59.99,
    category: 'Electronics',
    image: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=400',
    description: 'Over-ear wireless headphones with noise cancellation and 30-hour battery life.',
    stock: 25,
    featured: true
  },
  {
    name: 'Smart Watch',
    price: 89.5,
    category: 'Electronics',
    image: 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=400',
    description: 'Fitness tracking smart watch with heart-rate monitor and notifications.',
    stock: 15,
    featured: true
  },
  {
    name: 'Cotton T-Shirt',
    price: 14.99,
    category: 'Clothing',
    image: 'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?w=400',
    description: '100% cotton, breathable everyday t-shirt available in multiple colors.',
    stock: 60,
    featured: true
  },
  {
    name: 'Running Shoes',
    price: 74.0,
    category: 'Clothing',
    image: 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=400',
    description: 'Lightweight running shoes with cushioned sole for daily training.',
    stock: 30,
    featured: false
  },
  {
    name: 'Coffee Maker',
    price: 45.25,
    category: 'Home',
    image: 'https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?w=400',
    description: 'Programmable drip coffee maker with 12-cup capacity.',
    stock: 12,
    featured: true
  },
  {
    name: 'Desk Lamp',
    price: 22.99,
    category: 'Home',
    image: 'https://images.unsplash.com/photo-1507473885765-e6ed057f782c?w=400',
    description: 'Adjustable LED desk lamp with three brightness levels.',
    stock: 40,
    featured: false
  },
  {
    name: 'Backpack',
    price: 39.99,
    category: 'Accessories',
    image: 'https://images.unsplash.com/photo-1553062407-98eeb64c6a62?w=400',
    description: 'Durable water-resistant backpack with laptop compartment.',
    stock: 20,
    featured: true
  },
  {
    name: 'Sunglasses',
    price: 18.5,
    category: 'Accessories',
    image: 'https://images.unsplash.com/photo-1572635196237-14b3f281503f?w=400',
    description: 'UV-protective polarized sunglasses with classic frame.',
    stock: 50,
    featured: false
  },
  {
    name: 'Yoga Mat',
    price: 25.0,
    category: 'Sports',
    image: 'https://images.unsplash.com/photo-1592432678016-e910b452f9a2?w=400',
    description: 'Non-slip yoga mat, 6mm thick, includes carrying strap.',
    stock: 35,
    featured: false
  },
  {
    name: 'Water Bottle',
    price: 12.99,
    category: 'Sports',
    image: 'https://images.unsplash.com/photo-1602143407151-7111542de6e8?w=400',
    description: 'Insulated stainless steel water bottle, keeps drinks cold for 24 hours.',
    stock: 70,
    featured: true
  }
];

async function seed() {
  await connectDB();
  await Product.deleteMany({});
  await Product.insertMany(sampleProducts);
  console.log(`Seeded ${sampleProducts.length} products`);
  await mongoose.connection.close();
  process.exit(0);
}

seed().catch((err) => {
  console.error('❌ Seeding failed:', err);
  process.exit(1);
});

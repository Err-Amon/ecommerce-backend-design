require('dotenv').config();
const mongoose = require('mongoose');
const connectDB = require('../config/db');
const User = require('../models/User');

async function createAdmin() {
  await connectDB();
  
  const existingAdmin = await User.findOne({ email: 'admin@example.com' });
  if (existingAdmin) {
    console.log('Admin already exists with email: admin@example.com');
    console.log('You can login with password: admin123');
    await mongoose.connection.close();
    process.exit(0);
  }

  const admin = await User.create({
    name: 'Admin User',
    email: 'admin@example.com',
    password: 'admin123',
    role: 'admin'
  });

  console.log(`Admin user created successfully!`);
  console.log(`Email: admin@example.com`);
  console.log(`Password: admin123`);
  
  await mongoose.connection.close();
  process.exit(0);
}

createAdmin().catch((err) => {
  console.error('Failed:', err.message);
  process.exit(1);
});
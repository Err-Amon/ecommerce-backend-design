const express = require('express');
const router = express.Router();
const Product = require('../models/Product');
const User = require('../models/User');
const Order = require('../models/Order');
const { requireAuth, requireAdmin } = require('../middleware/auth');
const mongoose = require('mongoose');

function escapeRegex(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

// Admin Dashboard
router.get('/', requireAdmin, async (req, res, next) => {
  try {
    const totalUsers = await User.countDocuments();
    const totalProducts = await Product.countDocuments();
    const totalOrders = await Order.countDocuments();
    const revenueResult = await Order.aggregate([
      { $match: { paymentStatus: 'paid' } },
      { $group: { _id: null, total: { $sum: '$total' } } }
    ]);
    const totalRevenue = revenueResult[0]?.total || 0;
    
    const lowStockProducts = await Product.find({ stock: { $lt: 10, $gt: 0 } })
      .sort({ stock: 1 })
      .limit(10)
      .lean();
    
    const outOfStockProducts = await Product.countDocuments({ stock: 0 });
    
    const recentOrders = await Order.find()
      .sort({ createdAt: -1 })
      .limit(5)
      .populate('user', 'name email')
      .lean();

    const recentUsers = await User.find()
      .sort({ createdAt: -1 })
      .limit(5)
      .select('-password')
      .lean();

    res.render('admin/dashboard', {
      title: 'Admin Dashboard',
      stats: {
        totalUsers,
        totalProducts,
        totalOrders,
        totalRevenue: totalRevenue.toFixed(2),
        lowStockCount: lowStockProducts.length,
        outOfStockCount: outOfStockProducts
      },
      lowStockProducts,
      recentOrders,
      recentUsers
    });
  } catch (err) {
    next(err);
  }
});

// Admin - Users Management
router.get('/users', requireAdmin, async (req, res, next) => {
  try {
    const page = Math.max(parseInt(req.query.page) || 1, 1);
    const limit = 20;
    const search = req.query.search || '';
    
    const filter = search ? {
      $or: [
        { name: { $regex: escapeRegex(search), $options: 'i' } },
        { email: { $regex: escapeRegex(search), $options: 'i' } }
      ]
    } : {};

    const total = await User.countDocuments(filter);
    const totalPages = Math.max(Math.ceil(total / limit), 1);
    
    const users = await User.find(filter)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .select('-password')
      .lean();

    res.render('admin/users', {
      title: 'Manage Users',
      users,
      search,
      page,
      totalPages,
      total
    });
  } catch (err) {
    next(err);
  }
});

// Admin - Toggle user role
router.post('/users/:id/toggle-role', requireAdmin, async (req, res, next) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(404).json({ error: 'User not found' });
    }
    const user = await User.findById(req.params.id);
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }
    if (user.role === 'admin' && req.user._id.toString() === user._id.toString()) {
      return res.status(400).json({ error: 'Cannot change your own admin role' });
    }
    
    user.role = user.role === 'admin' ? 'user' : 'admin';
    await user.save();
    
    res.json({ success: true, role: user.role });
  } catch (err) {
    next(err);
  }
});

// Admin - Delete user
router.post('/users/:id/delete', requireAdmin, async (req, res, next) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(404).json({ error: 'User not found' });
    }
    const user = await User.findById(req.params.id);
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }
    if (req.user._id.toString() === user._id.toString()) {
      return res.status(400).json({ error: 'Cannot delete your own account' });
    }
    
    await User.findByIdAndDelete(req.params.id);
    res.json({ success: true });
  } catch (err) {
    next(err);
  }
});

// Admin - Products Management
router.get('/products', requireAdmin, async (req, res, next) => {
  try {
    const page = Math.max(parseInt(req.query.page) || 1, 1);
    const limit = 20;
    const search = req.query.search || '';
    
    const filter = search ? {
      $or: [
        { name: { $regex: escapeRegex(search), $options: 'i' } },
        { category: { $regex: escapeRegex(search), $options: 'i' } }
      ]
    } : {};

    const total = await Product.countDocuments(filter);
    const totalPages = Math.max(Math.ceil(total / limit), 1);
    
    const products = await Product.find(filter)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .populate('addedBy', 'name email')
      .lean();

    res.render('admin/products', {
      title: 'Manage Products',
      products,
      search,
      page,
      totalPages,
      total
    });
  } catch (err) {
    next(err);
  }
});

// Admin - Delete product (admin can delete any)
router.post('/products/:id/delete', requireAdmin, async (req, res, next) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(404).json({ error: 'Product not found' });
    }
    await Product.findByIdAndDelete(req.params.id);
    res.json({ success: true });
  } catch (err) {
    next(err);
  }
});

// Admin - Orders Management
router.get('/orders', requireAdmin, async (req, res, next) => {
  try {
    const page = Math.max(parseInt(req.query.page) || 1, 1);
    const limit = 20;
    const status = req.query.status || '';
    
    const filter = status ? { orderStatus: status } : {};

    const total = await Order.countDocuments(filter);
    const totalPages = Math.max(Math.ceil(total / limit), 1);
    
    const orders = await Order.find(filter)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .populate('user', 'name email')
      .populate('items.product')
      .lean();

    res.render('admin/orders', {
      title: 'Manage Orders',
      orders,
      status,
      page,
      totalPages,
      total
    });
  } catch (err) {
    next(err);
  }
});

// Admin - Update order status
router.post('/orders/:id/status', requireAdmin, async (req, res, next) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(404).json({ error: 'Order not found' });
    }
    const { orderStatus } = req.body;
    const validStatuses = ['pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled'];
    
    if (!validStatuses.includes(orderStatus)) {
      return res.status(400).json({ error: 'Invalid status' });
    }

    const order = await Order.findById(req.params.id);
    if (!order) {
      return res.status(404).json({ error: 'Order not found' });
    }

    if (order.orderStatus === 'cancelled') {
      return res.status(400).json({ error: 'Cannot change status of a cancelled order.' });
    }

    // If cancelling, restore stock
    if (orderStatus === 'cancelled' && !['cancelled'].includes(order.orderStatus)) {
      for (const item of order.items) {
        await Product.findByIdAndUpdate(item.product, {
          $inc: { stock: item.quantity }
        });
      }
    }

    order.orderStatus = orderStatus;
    if (orderStatus === 'delivered' && order.paymentStatus === 'pending') {
      order.paymentStatus = 'paid';
    }
    await order.save();

    res.json({ success: true, orderStatus: order.orderStatus });
  } catch (err) {
    next(err);
  }
});

// Admin - Categories (simple list from products)
router.get('/categories', requireAdmin, async (req, res, next) => {
  try {
    const categories = await Product.aggregate([
      { $group: { _id: '$category', count: { $sum: 1 } } },
      { $sort: { count: -1 } }
    ]);

    res.render('admin/categories', {
      title: 'Categories',
      categories
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
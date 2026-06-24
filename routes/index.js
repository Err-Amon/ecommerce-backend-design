const express = require('express');
const router = express.Router();
const Product = require('../models/Product');
const User = require('../models/User');
const { requireAuth } = require('../middleware/auth');

// Home Page - shows featured products
router.get('/', async (req, res, next) => {
  try {
    const featured = await Product.find({ featured: true }).limit(8).lean();
    res.render('home', { title: 'Home', featured });
  } catch (err) {
    next(err);
  }
});

// Profile page (auth required)
router.get('/profile', requireAuth, (req, res) => {
  res.render('profile', { title: 'My Profile', user: req.user, error: null, success: null });
});

// POST /profile - update profile
router.post('/profile', requireAuth, async (req, res, next) => {
  try {
    const { name, email } = req.body;
    const trimmedName = name ? name.trim() : '';
    const trimmedEmail = email ? email.toLowerCase().trim() : '';
    if (!trimmedName || !trimmedEmail) {
      return res.render('profile', { title: 'My Profile', user: req.user, error: 'All fields are required.', success: null });
    }
    const existing = await User.findOne({ email: trimmedEmail, _id: { $ne: req.user._id } });
    if (existing) {
      return res.render('profile', { title: 'My Profile', user: req.user, error: 'Email already in use.', success: null });
    }
    const user = await User.findByIdAndUpdate(req.user._id, { name: trimmedName, email: trimmedEmail }, { new: true });
    req.user = user;
    res.render('profile', { title: 'My Profile', user, error: null, success: 'Profile updated successfully.' });
  } catch (err) {
    next(err);
  }
});

// POST /profile/password - change password
router.post('/profile/password', requireAuth, async (req, res, next) => {
  try {
    const { currentPassword, newPassword, confirmPassword } = req.body;
    if (newPassword !== confirmPassword) {
      return res.render('profile', { title: 'My Profile', user: req.user, error: 'New passwords do not match.', success: null });
    }
    const user = await User.findById(req.user._id);
    if (!(await user.comparePassword(currentPassword))) {
      return res.render('profile', { title: 'My Profile', user: req.user, error: 'Current password is incorrect.', success: null });
    }
    user.password = newPassword;
    await user.save();
    res.render('profile', { title: 'My Profile', user, error: null, success: 'Password changed successfully.' });
  } catch (err) {
    next(err);
  }
});

// Login page
router.get('/login', (req, res) => {
  res.render('login', { title: 'Login', error: null, next: req.query.next || '/' });
});

// Signup page
router.get('/signup', (req, res) => {
  res.render('signup', { title: 'Sign Up', error: null });
});

module.exports = router;

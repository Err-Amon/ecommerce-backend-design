const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');
const User = require('../models/User');

function signToken(user) {
  return jwt.sign({ id: user._id, role: user.role }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '2d'
  });
}

function setTokenCookie(res, token) {
  res.cookie('token', token, {
    httpOnly: true,
    maxAge: 2 * 24 * 60 * 60 * 1000, // 2 days
    sameSite: 'lax'
  });
}

// POST /signup
router.post('/signup', async (req, res, next) => {
  try {
    const { name, email, password, confirmPassword } = req.body;
    const trimmedName = name ? name.trim() : '';
    const trimmedEmail = email ? email.toLowerCase().trim() : '';

    if (!trimmedName || !trimmedEmail || !password) {
      return res.status(400).render('signup', { title: 'Sign Up', error: 'All fields are required.' });
    }

    if (password !== confirmPassword) {
      return res.status(400).render('signup', { title: 'Sign Up', error: 'Passwords do not match.' });
    }

    const existing = await User.findOne({ email: trimmedEmail });
    if (existing) {
      return res.status(400).render('signup', { title: 'Sign Up', error: 'Email already registered.' });
    }

    const user = await User.create({ name: trimmedName, email: trimmedEmail, password });
    const token = signToken(user);
    setTokenCookie(res, token);
    res.redirect('/');
  } catch (err) {
    next(err);
  }
});

// POST /login
router.post('/login', async (req, res, next) => {
  try {
    const { email, password } = req.body;
    const nextUrl = (req.body.next || '/').startsWith('/') && !req.body.next.startsWith('//') ? req.body.next : '/';
    const trimmedEmail = email ? email.toLowerCase().trim() : '';

    const user = await User.findOne({ email: trimmedEmail });
    if (!user || !(await user.comparePassword(password))) {
      return res.status(400).render('login', { title: 'Login', error: 'Invalid email or password.', next: nextUrl });
    }

    const token = signToken(user);
    setTokenCookie(res, token);
    res.redirect(nextUrl);
  } catch (err) {
    next(err);
  }
});

// GET /logout
router.get('/logout', (req, res) => {
  res.clearCookie('token');
  res.redirect('/');
});

module.exports = router;

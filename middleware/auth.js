const jwt = require('jsonwebtoken');
const User = require('../models/User');
const Cart = require('../models/Cart');

// Attach req.user if a valid token cookie exists (does not block the request)
async function attachUser(req, res, next) {
  const token = req.cookies && req.cookies.token;
  res.locals.user = null;
  res.locals.cartCount = 0;
  if (!token) return next();

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(decoded.id).select('-password');
    if (user) {
      req.user = user;
      res.locals.user = user;
      const cart = await Cart.findOne({ user: user._id });
      if (cart && cart.items) {
        res.locals.cartCount = cart.items.reduce((sum, item) => sum + item.quantity, 0);
      }
    }
  } catch (err) {
    // invalid/expired token - ignore, treat as guest
  }
  next();
}

// Blocks the request unless logged in
function requireAuth(req, res, next) {
  if (!req.user) {
    return res.redirect('/login?next=' + encodeURIComponent(req.originalUrl));
  }
  next();
}

// Blocks the request unless logged in AND role === 'admin'
function requireAdmin(req, res, next) {
  if (!req.user) {
    return res.redirect('/login?next=' + encodeURIComponent(req.originalUrl));
  }
  if (req.user.role !== 'admin') {
    return res.status(403).render('error', {
      title: 'Forbidden',
      message: 'You do not have permission to access this page.'
    });
  }
  next();
}

module.exports = { attachUser, requireAuth, requireAdmin };

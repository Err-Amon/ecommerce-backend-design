const express = require('express');
const router = express.Router();
const Cart = require('../models/Cart');
const Product = require('../models/Product');
const { requireAuth } = require('../middleware/auth');
const mongoose = require('mongoose');

router.get('/', async (req, res, next) => {
  try {
    if (!req.user) {
      return res.render('cart', { 
        title: 'Shopping Cart', 
        cartItems: [],
        totalItems: 0,
        totalPrice: 0,
        empty: true
      });
    }

    const cart = await Cart.findOne({ user: req.user._id }).populate('items.product').lean();
    
    const cartItems = (cart && cart.items ? cart.items.map(item => ({
      ...item,
      product: item.product || null
    })) : []).filter(item => item.product);
    
    const totalItems = cartItems.reduce((sum, item) => sum + item.quantity, 0);
    const totalPrice = cartItems.reduce((sum, item) => {
      const price = item.product ? item.product.price : 0;
      return sum + (price * item.quantity);
    }, 0);

    res.render('cart', { 
      title: 'Shopping Cart', 
      cartItems,
      totalItems,
      totalPrice,
      empty: cartItems.length === 0
    });
  } catch (err) {
    next(err);
  }
});

router.post('/add/:productId', async (req, res, next) => {
  try {
    if (!req.user) {
      return res.redirect('/login?next=' + encodeURIComponent(req.originalUrl));
    }

    const { productId } = req.params;
    if (!mongoose.Types.ObjectId.isValid(productId)) {
      return res.redirect('/products');
    }

    const { quantity = 1 } = req.body;

    const product = await Product.findById(productId);
    if (!product) {
      const msg = 'Product not found.';
      if (req.headers['content-type'] === 'application/json' || req.xhr) {
        return res.status(404).json({ error: msg });
      }
      return res.redirect('/products');
    }

    const requestedQty = parseInt(quantity);
    if (isNaN(requestedQty) || requestedQty < 1) {
      const msg = 'Invalid quantity.';
      if (req.headers['content-type'] === 'application/json' || req.xhr) {
        return res.status(400).json({ success: false, message: msg, error: msg });
      }
      return res.redirect(req.get('Referrer') || '/products');
    }

    if (requestedQty > product.stock) {
      const msg = `Only ${product.stock} items available in stock.`;
      if (req.headers['content-type'] === 'application/json' || req.xhr) {
        return res.status(400).json({ success: false, message: msg, error: msg });
      }
      return res.redirect(req.get('Referrer') || '/products');
    }

    let cart = await Cart.findOne({ user: req.user._id });
    
    if (!cart) {
      cart = await Cart.create({ user: req.user._id, items: [] });
    }

    const existingItem = cart.items.find(item => item.product.toString() === productId);
    
    if (existingItem) {
      if (existingItem.quantity + requestedQty > product.stock) {
        const msg = `Only ${product.stock} items available in stock. You already have ${existingItem.quantity} in your cart.`;
        if (req.headers['content-type'] === 'application/json' || req.xhr) {
          return res.status(400).json({ success: false, message: msg, error: msg });
        }
        return res.redirect(req.get('Referrer') || '/products');
      }
      existingItem.quantity += requestedQty;
    } else {
      cart.items.push({ product: productId, quantity: requestedQty });
    }

    await cart.save();

    if (req.headers['content-type'] === 'application/json' || req.xhr) {
      const totalItems = cart.items.reduce((sum, item) => sum + item.quantity, 0);
      return res.json({ success: true, totalItems, message: 'Added to cart' });
    }

    res.redirect(req.get('Referrer') || '/products');
  } catch (err) {
    next(err);
  }
});

router.post('/remove/:productId', async (req, res, next) => {
  try {
    if (!req.user) {
      return res.redirect('/login?next=/cart');
    }
    const { productId } = req.params;
    if (!mongoose.Types.ObjectId.isValid(productId)) {
      return res.redirect('/cart');
    }

    const cart = await Cart.findOne({ user: req.user._id });
    if (!cart) {
      return res.redirect('/cart');
    }

    cart.items = cart.items.filter(item => item.product.toString() !== productId);
    await cart.save();

    res.redirect('/cart');
  } catch (err) {
    next(err);
  }
});

router.post('/update/:productId', async (req, res, next) => {
  try {
    if (!req.user) {
      return res.redirect('/login?next=/cart');
    }
    const { productId } = req.params;
    if (!mongoose.Types.ObjectId.isValid(productId)) {
      return res.redirect('/cart');
    }
    const { quantity } = req.body;

    const cart = await Cart.findOne({ user: req.user._id });
    if (!cart) {
      return res.redirect('/cart');
    }

    const item = cart.items.find(item => item.product.toString() === productId);
    if (item) {
      const newQty = parseInt(quantity);
      if (isNaN(newQty) || newQty < 1) {
        if (req.headers['content-type'] === 'application/json' || req.xhr) {
          return res.status(400).json({ success: false, message: 'Invalid quantity.' });
        }
        return res.redirect('/cart');
      }

      const product = await Product.findById(productId);
      if (!product) {
        cart.items = cart.items.filter(i => i.product.toString() !== productId);
        await cart.save();
        const msg = 'Product no longer exists and was removed from your cart.';
        if (req.headers['content-type'] === 'application/json' || req.xhr) {
          return res.status(400).json({ success: false, message: msg });
        }
        return res.redirect('/cart');
      }

      if (newQty > product.stock) {
        const msg = `Only ${product.stock} items available in stock.`;
        if (req.headers['content-type'] === 'application/json' || req.xhr) {
          return res.status(400).json({ success: false, message: msg });
        }
        return res.redirect('/cart');
      }

      item.quantity = newQty;
      await cart.save();
    }

    res.redirect('/cart');
  } catch (err) {
    next(err);
  }
});

// Empty cart route
router.post('/empty', async (req, res, next) => {
  try {
    if (!req.user) {
      return res.redirect('/login?next=/cart');
    }

    const cart = await Cart.findOne({ user: req.user._id });
    if (cart) {
      cart.items = [];
      await cart.save();
    }

    res.redirect('/cart');
  } catch (err) {
    next(err);
  }
});

module.exports = router;
const express = require('express');
const router = express.Router();
const Cart = require('../models/Cart');
const Order = require('../models/Order');
const Product = require('../models/Product');
const { requireAuth } = require('../middleware/auth');
const mongoose = require('mongoose');

// Checkout page - shipping address form
router.get('/', requireAuth, async (req, res, next) => {
  try {
    const cart = await Cart.findOne({ user: req.user._id }).populate('items.product').lean();
    
    if (!cart || !cart.items || cart.items.length === 0) {
      return res.redirect('/cart');
    }

    const cartItems = cart.items.map(item => ({
      ...item,
      product: item.product || null
    })).filter(item => item.product);

    if (cartItems.length === 0) {
      return res.redirect('/cart');
    }

    const subtotal = cartItems.reduce((sum, item) => sum + (item.product.price * item.quantity), 0);
    const shippingCost = subtotal > 100 ? 0 : 9.99;
    const tax = subtotal * 0.08;
    const total = subtotal + shippingCost + tax;

    res.render('checkout', { 
      title: 'Checkout', 
      cartItems,
      subtotal: subtotal.toFixed(2),
      shippingCost: shippingCost.toFixed(2),
      tax: tax.toFixed(2),
      total: total.toFixed(2),
      error: null,
      success: null
    });
  } catch (err) {
    next(err);
  }
});

// POST checkout - place order
router.post('/', requireAuth, async (req, res, next) => {
  try {
    const cart = await Cart.findOne({ user: req.user._id }).populate('items.product');
    
    if (!cart || !cart.items || cart.items.length === 0) {
      return res.redirect('/cart');
    }

    const cartItems = cart.items.map(item => {
      const qty = item.quantity || item.qty || 1;
      return {
        ...item.toObject ? item.toObject() : item,
        quantity: qty,
        product: item.product
      };
    }).filter(item => item.product);

    if (cartItems.length === 0) {
      return res.redirect('/cart');
    }

    function calcTotals(items) {
      const subtotal = items.reduce((sum, item) => sum + (item.product.price * item.quantity), 0);
      const shippingCost = subtotal > 100 ? 0 : 9.99;
      const tax = subtotal * 0.08;
      const total = subtotal + shippingCost + tax;
      return { subtotal, shippingCost, tax, total };
    }

    // Verify stock availability
    for (const item of cartItems) {
      if (item.product.stock < item.quantity) {
        const { subtotal, shippingCost, tax, total } = calcTotals(cartItems);
        return res.render('checkout', { 
          title: 'Checkout', 
          cartItems,
          subtotal: subtotal.toFixed(2),
          shippingCost: shippingCost.toFixed(2),
          tax: tax.toFixed(2),
          total: total.toFixed(2),
          error: `Not enough stock for ${item.product.name}. Only ${item.product.stock} available.`,
          success: null
        });
      }
    }

    const { 
      fullName, phone, addressLine1, addressLine2, 
      city, state, postalCode, country, 
      paymentMethod,
      billingSameAsShipping
    } = req.body;

    // Validate required fields
    if (!fullName || !phone || !addressLine1 || !city || !state || !postalCode || !country) {
      const { subtotal, shippingCost, tax, total } = calcTotals(cartItems);
      
      return res.render('checkout', { 
        title: 'Checkout', 
        cartItems,
        subtotal: subtotal.toFixed(2),
        shippingCost: shippingCost.toFixed(2),
        tax: tax.toFixed(2),
        total: total.toFixed(2),
        error: 'All shipping address fields are required.',
        success: null
      });
    }

    const shippingAddress = {
      fullName, phone, addressLine1, addressLine2, city, state, postalCode, country
    };

    const billingAddress = billingSameAsShipping === 'on' ? shippingAddress : {
      fullName: req.body.billingFullName || fullName,
      phone: req.body.billingPhone || phone,
      addressLine1: req.body.billingAddressLine1 || addressLine1,
      addressLine2: req.body.billingAddressLine2 || addressLine2,
      city: req.body.billingCity || city,
      state: req.body.billingState || state,
      postalCode: req.body.billingPostalCode || postalCode,
      country: req.body.billingCountry || country
    };

    const { subtotal, shippingCost, tax, total } = calcTotals(cartItems);

    const order = await Order.create({
      user: req.user._id,
      items: cartItems.map(item => ({
        product: item.product._id,
        name: item.product.name,
        price: item.product.price,
        quantity: item.quantity,
        image: item.product.image
      })),
      shippingAddress,
      billingAddress,
      paymentMethod: paymentMethod || 'cod',
      paymentStatus: 'pending',
      orderStatus: 'pending',
      subtotal,
      shippingCost,
      tax,
      total
    });

    // Update product stock
    for (const item of cartItems) {
      await Product.findByIdAndUpdate(item.product._id, {
        $inc: { stock: -item.quantity }
      });
    }

    // Clear cart
    cart.items = [];
    await cart.save();

    res.redirect('/checkout/order/' + order._id);
  } catch (err) {
    next(err);
  }
});

// Order confirmation page
router.get('/order/:orderId', requireAuth, async (req, res, next) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.orderId)) {
      return res.status(404).render('error', { title: 'Not Found', message: 'Order not found.' });
    }
    const order = await Order.findOne({ _id: req.params.orderId, user: req.user._id })
      .populate('items.product').lean();
    
    if (!order) {
      return res.status(404).render('error', { title: 'Not Found', message: 'Order not found.' });
    }

    res.render('orderConfirmation', { title: 'Order Confirmed', order });
  } catch (err) {
    next(err);
  }
});

// User's order history
router.get('/orders', requireAuth, async (req, res, next) => {
  try {
    const orders = await Order.find({ user: req.user._id })
      .sort({ createdAt: -1 })
      .populate('items.product')
      .lean();

    res.render('orders', { title: 'My Orders', orders });
  } catch (err) {
    next(err);
  }
});

// Single order details
router.get('/orders/:orderId', requireAuth, async (req, res, next) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.orderId)) {
      return res.status(404).render('error', { title: 'Not Found', message: 'Order not found.' });
    }
    const order = await Order.findOne({ _id: req.params.orderId, user: req.user._id })
      .populate('items.product').lean();
    
    if (!order) {
      return res.status(404).render('error', { title: 'Not Found', message: 'Order not found.' });
    }

    res.render('orderDetails', { title: 'Order Details', order });
  } catch (err) {
    next(err);
  }
});

// Cancel order
router.post('/orders/:orderId/cancel', requireAuth, async (req, res, next) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.orderId)) {
      return res.status(404).render('error', { title: 'Not Found', message: 'Order not found.' });
    }
    const order = await Order.findOne({ _id: req.params.orderId, user: req.user._id });
    
    if (!order) {
      return res.status(404).render('error', { title: 'Not Found', message: 'Order not found.' });
    }

    if (!['pending', 'confirmed'].includes(order.orderStatus)) {
      return res.status(400).render('error', { 
        title: 'Cannot Cancel', 
        message: 'Order cannot be cancelled at this stage.' 
      });
    }

    // Restore stock
    for (const item of order.items) {
      await Product.findByIdAndUpdate(item.product, {
        $inc: { stock: item.quantity }
      });
    }

    order.orderStatus = 'cancelled';
    await order.save();

    res.redirect('/checkout/orders');
  } catch (err) {
    next(err);
  }
});

module.exports = router;
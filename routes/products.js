const express = require('express');
const router = express.Router();
const Product = require('../models/Product');
const { requireAuth } = require('../middleware/auth');
const multer = require('multer');
const path = require('path');
const mongoose = require('mongoose');

const PAGE_SIZE = 6;

function escapeRegex(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

// Multer configuration for image uploads
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, path.join(__dirname, '../public/uploads'));
  },
  filename: function (req, file, cb) {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, uniqueSuffix + path.extname(file.originalname));
  }
});

const upload = multer({
  storage: storage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB limit
  fileFilter: function (req, file, cb) {
    const filetypes = /jpeg|jpg|png|webp/;
    const extname = filetypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = filetypes.test(file.mimetype);
    if (extname && mimetype) {
      return cb(null, true);
    } else {
      cb(new Error('Only images (jpeg, jpg, png, webp) are allowed'));
    }
  }
});

// Product Listing Page - supports ?q= search, ?category=, ?page=, ?sort=, ?minPrice=, ?maxPrice=, ?inStock=, ?searchIn=desc
router.get('/', async (req, res, next) => {
  try {
    const { q, category, sort, minPrice, maxPrice, inStock, searchIn } = req.query;
    const page = Math.max(parseInt(req.query.page) || 1, 1);

    const filter = {};
    if (q) {
      if (searchIn === 'description') {
        filter.description = { $regex: escapeRegex(q), $options: 'i' };
      } else if (searchIn === 'all') {
        filter.$or = [
          { name: { $regex: escapeRegex(q), $options: 'i' } },
          { description: { $regex: escapeRegex(q), $options: 'i' } }
        ];
      } else {
        filter.name = { $regex: escapeRegex(q), $options: 'i' };
      }
    }
    if (category) {
      filter.category = { $regex: `^${escapeRegex(category)}$`, $options: 'i' };
    }
    if (minPrice || maxPrice) {
      filter.price = {};
      if (minPrice) filter.price.$gte = Number(minPrice);
      if (maxPrice) filter.price.$lte = Number(maxPrice);
    }
    if (inStock === 'true') {
      filter.stock = { $gt: 0 };
    } else if (inStock === 'false') {
      filter.stock = { $eq: 0 };
    }

    const total = await Product.countDocuments(filter);
    const totalPages = Math.max(Math.ceil(total / PAGE_SIZE), 1);

    const sortOption = {};
    if (sort === 'price-low') sortOption.price = 1;
    else if (sort === 'price-high') sortOption.price = -1;
    else if (sort === 'name') sortOption.name = 1;
    else if (sort === 'oldest') sortOption.createdAt = 1;
    else sortOption.createdAt = -1;

    const products = await Product.find(filter)
      .sort(sortOption)
      .skip((page - 1) * PAGE_SIZE)
      .limit(PAGE_SIZE)
      .lean();

    const categories = await Product.distinct('category');

    res.render('products', {
      title: 'Products',
      products,
      categories,
      q: q || '',
      category: category || '',
      sort: sort || '',
      minPrice: minPrice || '',
      maxPrice: maxPrice || '',
      inStock: inStock || '',
      searchIn: searchIn || '',
      page,
      totalPages,
      total
    });
  } catch (err) {
    next(err);
  }
});

// Add Product form (auth required)
router.get('/add', requireAuth, (req, res) => {
  res.render('addProduct', { title: 'Add Product', error: null, values: {} });
});

router.post('/add', requireAuth, upload.single('image'), async (req, res, next) => {
  try {
    const { name, price, category, description, stock, featured } = req.body;

    if (!name || !price || !category) {
      return res.status(400).render('addProduct', {
        title: 'Add Product',
        error: 'Name, price and category are required.',
        values: req.body
      });
    }

    const imagePath = req.file ? '/uploads/' + req.file.filename : '/images/placeholder.png';

    await Product.create({
      name,
      price: Number(price),
      category,
      image: imagePath,
      description,
      stock: Number(stock) || 0,
      featured: featured === 'on' || featured === true,
      addedBy: req.user._id
    });

    res.redirect('/products');
  } catch (err) {
    next(err);
  }
});

// Product Details Page
router.get('/:id', async (req, res, next) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(404).render('error', { title: 'Not Found', message: 'Product not found.' });
    }
    const product = await Product.findById(req.params.id).lean();
    if (!product) {
      return res.status(404).render('error', { title: 'Not Found', message: 'Product not found.' });
    }
    res.render('productDetails', { title: product.name, product, user: req.user });
  } catch (err) {
    next(err);
  }
});

// Edit Product form (owner or admin required)
router.get('/:id/edit', requireAuth, async (req, res, next) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(404).render('error', { title: 'Not Found', message: 'Product not found.' });
    }
    const product = await Product.findById(req.params.id).lean();
    if (!product) {
      return res.status(404).render('error', { title: 'Not Found', message: 'Product not found.' });
    }
    const isOwner = product.addedBy && product.addedBy.toString() === req.user._id.toString();
    const isAdmin = req.user.role === 'admin';
    if (!isOwner && !isAdmin) {
      return res.status(403).render('error', { title: 'Forbidden', message: 'Only the product owner or admin can edit this product.' });
    }
    res.render('editProduct', { title: 'Edit Product', error: null, values: product });
  } catch (err) {
    next(err);
  }
});

// POST /edit
router.post('/:id/edit', requireAuth, upload.single('image'), async (req, res, next) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(404).render('error', { title: 'Not Found', message: 'Product not found.' });
    }
    let product = await Product.findById(req.params.id);
    if (!product) {
      return res.status(404).render('error', { title: 'Not Found', message: 'Product not found.' });
    }
    const isOwner = product.addedBy && product.addedBy.toString() === req.user._id.toString();
    const isAdmin = req.user.role === 'admin';
    if (!isOwner && !isAdmin) {
      return res.status(403).render('error', { title: 'Forbidden', message: 'Only the product owner or admin can edit this product.' });
    }
    const { name, price, category, description, stock, featured } = req.body;

    if (!name || !price || !category) {
      return res.status(400).render('editProduct', {
        title: 'Edit Product',
        error: 'Name, price and category are required.',
        values: { ...req.body, _id: req.params.id, image: product.image }
      });
    }

    const imagePath = req.file ? '/uploads/' + req.file.filename : product.image;

    product = await Product.findByIdAndUpdate(req.params.id, {
      name,
      price: Number(price),
      category,
      image: imagePath,
      description,
      stock: Number(stock) || 0,
      featured: featured === 'on' || featured === true
    }, { new: true });

    if (!product) {
      return res.status(404).render('error', { title: 'Not Found', message: 'Product not found.' });
    }

    res.redirect('/products/' + req.params.id);
  } catch (err) {
    next(err);
  }
});

// POST /delete (owner or admin required)
router.post('/:id/delete', requireAuth, async (req, res, next) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(404).render('error', { title: 'Not Found', message: 'Product not found.' });
    }
    const product = await Product.findById(req.params.id);
    if (!product) {
      return res.status(404).render('error', { title: 'Not Found', message: 'Product not found.' });
    }
    const isOwner = product.addedBy && product.addedBy.toString() === req.user._id.toString();
    const isAdmin = req.user.role === 'admin';
    if (!isOwner && !isAdmin) {
      return res.status(403).render('error', { title: 'Forbidden', message: 'Only the product owner or admin can delete this product.' });
    }
    await Product.findByIdAndDelete(req.params.id);
    res.redirect('/products');
  } catch (err) {
    next(err);
  }
});

module.exports = router;

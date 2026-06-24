# ShopEase eCommerce Backend (Intern Task)

A backend-driven eCommerce site built with **Node.js, Express, MongoDB, and EJS**. Static routing, dynamic database-driven pages, search, JWT authentication, adding products, and pagination — fully responsive for desktop and mobile.

## Summary

| Week | What's implemented |
|---|---|
| 1 | Express server, folder structure (`routes`, `views`, `public`, `models`), Home / Product Listing / Product Details pages served as responsive pages |
| 2 | MongoDB + Mongoose `Product` model, EJS dynamic rendering, featured products on Home, full product grid, server-side search & category filter |
| 3 | JWT-based auth (signup/login/logout via httpOnly cookie), protected "Add Product" route, pagination (6 products/page) |
| 4 | Full eCommerce features , Shopping Cart, Checkout, Orders, Admin Dashboard, Image Uploads, Advanced Filtering |

## Tech Stack

- **Backend:** Node.js, Express.js
- **Database:** MongoDB + Mongoose (use MongoDB Atlas for free cloud hosting, or local MongoDB)
- **Templating:** EJS
- **Auth:** JWT stored in an httpOnly cookie, passwords hashed with bcryptjs
- **File Uploads:** Multer for product and profile images
- **Frontend:** Plain HTML/CSS/JS with responsive media queries (no framework needed)

## Folder Structure

```
ecommerce-backend-design/
├── config/db.js              # MongoDB connection
├── models/                   # Mongoose schemas (User, Product, Cart, Order)
├── middleware/auth.js        # JWT auth middleware (attachUser, requireAuth, requireAdmin)
├── routes/                   # Express routes
│   ├── index.js              # Home, Login, Signup, Profile
│   ├── products.js           # Product listing, add, edit, delete
│   ├── cart.js               # Shopping cart management
│   ├── checkout.js           # Checkout, orders, order management
│   ├── auth.js               # Signup, Login, Logout
│   └── admin.js              # Admin dashboard, user management, category management, order management
├── views/                    # EJS templates
│   ├── partials/             # Header, Footer
│   ├── admin/                # Admin panel views
│   ├── products.ejs          # Product listing with filters
│   ├── productDetails.ejs    # Single product page
│   ├── cart.ejs              # Shopping cart
│   ├── checkout.ejs          # Checkout form
│   ├── orders.ejs            # User order history
│   ├── orderDetails.ejs      # Single order details
│   ├── orderConfirmation.ejs # Order success page
│   └── profile.ejs           # User profile
├── public/
│   ├── css/style.css         # Responsive styling (desktop + mobile)
│   ├── js/main.js            # AJAX interactions, toast notifications, mobile nav
│   └── uploads/              # Uploaded images (products, profiles)
├── seed/seedProducts.js      # Inserts 10 sample products into the DB
├── scripts/createAdmin.js    # Creates an admin user
├── server.js                 # App entry point
└── .env.example              # Copy to .env and fill in your values
```

## Features Implemented

### Basic Features (Required)
- Homepage with featured products
- Product Listing with pagination (6 per page)
- Search by product name and description
- Category filter
- Product filtering (price range, in-stock/out-of-stock)
- Sorting (Price Low → High, Price High → Low, Name A-Z, Newest First)
- Product cards with image, name, category, price
- Product Details page with image, price, description, stock status
- Image upload for products (Multer)
- Authentication (Signup, Login, Logout, JWT)
- Password hashing (bcryptjs)
- Product Management (Add, Edit, Delete by owner or admin)
- Products and Users collections

### Complete E-Commerce Features
- **Shopping Cart** — Add to cart, update quantity, remove items, empty cart
- **Checkout** — Shipping address form, billing address, order summary with subtotal, tax, shipping, total
- **Orders** — Place order, order confirmation, order history, single order details, cancel order (stock restored)
- **User Profile** — View profile, edit profile (name, email), change password, upload profile picture

###  Admin Panel
- **Admin Dashboard** — Total users, products, orders, revenue, low stock products, out of stock count
- **User Management** — View all users, search users, toggle admin/user role, delete users
- **Product Management** — View all products, search products, edit, delete any product
- **Order Management** — View all orders, filter by status, update order status
- **Category Management** — View all categories with product counts

### Advanced Filtering
- Search by product name
- Search by product description
- Search in both name and description
- Price range filter (min/max)
- Category filter
- Availability filter (In Stock Only, Out of Stock)
- Sorting , Price Low → High, Price High → Low, Name A-Z, Oldest First

## Setup Instructions

### 1. Prerequisites
- Node.js v18+
- MongoDB (local or MongoDB Atlas)

### 2. Install Dependencies
```bash
npm install
```

### 3. Environment Variables
Copy `.env.example` to `.env` and fill in your values:
```bash
cp .env.example .env
```

```
PORT=3000
MONGO_URI=mongodb://127.0.0.1:27017/ecommerce_backend
JWT_SECRET=replace_this_with_a_long_random_secret_string
JWT_EXPIRES_IN=2d
NODE_ENV=development
```

### 4. Seed Database (Optional)
```bash
npm run seed
```

### 5. Create Admin Account
```bash
node scripts/createAdmin.js
```
This creates an admin user with email `admin@example.com` and password `admin123`.

### 6. Run the Server
```bash
npm run dev    # with auto-reload (recommended)
npm start      # without auto-reload
```

## Admin Credentials
After running `scripts/createAdmin.js`:
- **Email:** `admin@example.com`
- **Password:** `admin123`

## Testing the Application

### User Flow
1. Visit `/` — Home page with featured products
2. Visit `/products` — Browse all products with search, filters, pagination
3. Click a product to view details
4. Sign up at `/signup` or login at `/login`
5. Add products to cart with quantity selector
6. View cart at `/cart` — update quantities, remove items, empty cart, or proceed to checkout
7. Complete checkout at `/checkout` — enter shipping/billing address
8. View order confirmation and order history at `/checkout/orders`
9. Manage profile at `/profile` — update name, email, password, profile picture

### Admin Flow
1. Login with admin account
2. Visit `/admin` — Dashboard with stats (users, products, orders, revenue, low stock)
3. Manage users at `/admin/users` — search, toggle roles, delete users
4. Manage products at `/admin/products` — search, edit, delete any product
5. Manage orders at `/admin/orders` — view, filter by status, update order status
6. View categories at `/admin/categories` — see all product categories with counts

## Features
- **Responsive Design** — Works on desktop, tablet, and mobile with hamburger menu
- **Toast Notifications** — Real-time feedback for cart and wishlist actions
- **Image Upload** — Upload product images and profile pictures
- **Advanced Search** — Search by name, description, or both
- **Cart Persistence** — Cart items saved per user in MongoDB
- **Free Shipping** — On orders over $100
- **Tax Calculation** — 8% tax on all orders

## Notes

- Product images can be uploaded via the Add/Edit Product form (stored in `/public/uploads/`)
- `featured: true` on a product makes it show on the Home page
- Passwords are hashed with bcrypt before being stored; the JWT itself only contains the user's ID and role
- Cart is persisted in MongoDB per user
- Admin can manage all orders and change their status through the admin panel
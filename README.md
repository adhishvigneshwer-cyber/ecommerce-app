# Simple E-Commerce Web Application

A minimal full-stack E-Commerce web application built with **Node.js**, **Express**, **MongoDB (Mongoose)**, and **Vanilla HTML/CSS/JS**.

## Features
- **Product Catalog, Cart & Checkout**: Browse products, add/remove items in cart, and place orders (with automatic stock deduction).
- **User Login & Role-Based Access (`user` / `admin`)**: JWT authentication with `bcryptjs` password hashing.
- **Order Tracking**: Customers can view their order history and status; Admins can manage products and update order statuses (`Pending`, `Processing`, `Shipped`, `Delivered`).

## Getting Started

1. Ensure **MongoDB** is running locally (or set `MONGO_URI` in `.env` using `.env.example`).
2. Install dependencies:
   ```bash
   npm install
   ```
3. Start the server:
   ```bash
   npm start
   ```
4. Open `http://localhost:3000` in your browser.

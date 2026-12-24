# E-Commerce Platform (MEAN Stack)

A full-stack e-commerce application built with Angular, Node.js, Express, and MongoDB.

## Features
- Product catalogue, search, and category filter
- Product create, read, update, and delete
- Shopping cart with quantity controls
- Customer checkout and order creation
- Stock validation and automatic stock reduction
- Order history
- MongoDB persistence

## Tech Stack
Angular 20, TypeScript, Node.js, Express 5, MongoDB Atlas, Mongoose, Vercel.

## Local setup
1. Install Node.js 20.19+ (or a version supported by Angular 20).
2. Run `npm install` from the repository root.
3. Create `.env` from `.env.example` and add your MongoDB Atlas URI.
4. Start the API with `npm start` (port 5000).
5. In another terminal run `cd frontend` then `npm start`.
6. Open `http://localhost:4200`.

The Angular development server proxies `/api` requests to `http://localhost:5000`.

## API
- `GET /api/health`
- `GET /api/products?q=&category=`
- `POST /api/products`
- `PUT /api/products/:id`
- `DELETE /api/products/:id`
- `GET /api/orders`
- `POST /api/orders`
- `PATCH /api/orders/:id/status`

## Deployment
Deploy the repository root as one Vercel project. Add `MONGODB_URI` as a Secret environment variable for Production, then deploy. Keep `.env` private and never commit credentials.

## Note
This is an internship/demo project. It does not include payment gateway integration or customer authentication.

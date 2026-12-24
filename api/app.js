
const dns = require("node:dns");
dns.setServers(["8.8.8.8", "8.8.4.4"]);

const express = require("express");
const mongoose = require("mongoose");
const Product = require("./models/Product");
const Order = require("./models/Order");

const app = express();

app.use(express.json({ limit: "1mb" }));

let connectionPromise;

async function connectDB() {
  if (mongoose.connection.readyState === 1) return;

  if (!process.env.MONGODB_URI) {
    throw new Error("MONGODB_URI environment variable is missing");
  }

  if (!connectionPromise) {
    connectionPromise = mongoose.connect(process.env.MONGODB_URI)
      .then(() => console.log("MongoDB connected"))
      .catch(err => {
        connectionPromise = null;
        throw err;
      });
  }

  await connectionPromise;
}

app.get("/api/health", (req, res) => {
  res.json({ status: "ok", service: "E-Commerce API" });
});

// Database connection middleware
app.use("/api", async (req, res, next) => {
  if (req.path === "/health") return next();

  try {
    await connectDB();
    next();
  } catch (err) {
    console.error("Database connection error:", err.message);
    res.status(500).json({
      message: "Database connection failed",
      detail: err.message
    });
  }
});

// GET all products
app.get("/api/products", async (req, res, next) => {
  try {
    const q = (req.query.q || "").trim();
    const category = (req.query.category || "").trim();

    const filter = {};

    if (q) {
      filter.$or = [
        { name: { $regex: q, $options: "i" } },
        { description: { $regex: q, $options: "i" } }
      ];
    }

    if (category && category !== "All") {
      filter.category = category;
    }

    const products = await Product.find(filter).sort({ createdAt: -1 });
    res.json(products);
  } catch (err) {
    next(err);
  }
});

// CREATE product
app.post("/api/products", async (req, res, next) => {
  try {
    const product = await Product.create(req.body);
    res.status(201).json(product);
  } catch (err) {
    next(err);
  }
});

// UPDATE product
app.put("/api/products/:id", async (req, res, next) => {
  try {
    const product = await Product.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true, runValidators: true }
    );

    if (!product) {
      return res.status(404).json({ message: "Product not found" });
    }

    res.json(product);
  } catch (err) {
    next(err);
  }
});

// DELETE product
app.delete("/api/products/:id", async (req, res, next) => {
  try {
    const product = await Product.findByIdAndDelete(req.params.id);

    if (!product) {
      return res.status(404).json({ message: "Product not found" });
    }

    res.json({ message: "Product deleted" });
  } catch (err) {
    next(err);
  }
});

// GET all orders
app.get("/api/orders", async (req, res, next) => {
  try {
    const orders = await Order.find().sort({ createdAt: -1 });
    res.json(orders);
  } catch (err) {
    next(err);
  }
});

// CREATE order
app.post("/api/orders", async (req, res, next) => {
  try {
    const { customerName, email, address, items } = req.body;

    if (
      !customerName ||
      !email ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
      !address ||
      !Array.isArray(items) ||
      !items.length
    ) {
      return res.status(400).json({
        message: "Enter valid customer details and at least one cart item"
      });
    }

    let total = 0;
    const orderItems = [];

    for (const item of items) {
      const product = await Product.findById(item.productId);
      const quantity = Number(item.quantity);

      if (!product || !Number.isInteger(quantity) || quantity < 1) {
        return res.status(400).json({
          message: "Invalid product or quantity"
        });
      }

      if (product.stock < quantity) {
        return res.status(400).json({
          message: `${product.name} has insufficient stock`
        });
      }

      total += product.price * quantity;

      orderItems.push({
        product: product._id,
        name: product.name,
        price: product.price,
        quantity
      });
    }

    for (const item of orderItems) {
      await Product.findByIdAndUpdate(
        item.product,
        { $inc: { stock: -item.quantity } }
      );
    }

    const order = await Order.create({
      customerName,
      email,
      address,
      items: orderItems,
      total
    });

    res.status(201).json(order);
  } catch (err) {
    next(err);
  }
});

// UPDATE order status
app.patch("/api/orders/:id/status", async (req, res, next) => {
  try {
    const allowed = [
      "Placed",
      "Processing",
      "Shipped",
      "Delivered",
      "Cancelled"
    ];

    if (!allowed.includes(req.body.status)) {
      return res.status(400).json({
        message: "Invalid order status"
      });
    }

    const order = await Order.findByIdAndUpdate(
      req.params.id,
      { status: req.body.status },
      { new: true, runValidators: true }
    );

    if (!order) {
      return res.status(404).json({
        message: "Order not found"
      });
    }

    res.json(order);
  } catch (err) {
    next(err);
  }
});

// Error handling
app.use((err, req, res, next) => {
  console.error(err);

  if (err.name === "ValidationError") {
    return res.status(400).json({
      message: Object.values(err.errors)
        .map(x => x.message)
        .join(", ")
    });
  }

  if (err.code === 11000) {
    return res.status(409).json({
      message: "A record with this value already exists"
    });
  }

  if (err.name === "CastError") {
    return res.status(400).json({
      message: "Invalid record ID or value"
    });
  }

  res.status(500).json({
    message: err.message || "Server error"
  });
});

module.exports = app;

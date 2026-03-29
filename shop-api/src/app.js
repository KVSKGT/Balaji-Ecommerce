const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
require('dotenv').config();

const app = express();
const routes = require('./routes');
const errorHandler = require('./middleware/errorHandler'); // NEW
const paymentRoutes = require('./routes/payment.routes'); // or wherever your file is
app.use(cors({
  origin: 'http://localhost:5173', // Your Vite frontend URL
  methods: ['GET', 'POST', 'PUT', 'DELETE'],
  allowedHeaders: ['Content-Type', 'Authorization'],
  credentials: true
}));
// This line defines the "Base Address"
app.use('/api/payments', paymentRoutes);
app.use(helmet());

app.use(express.json());

app.use('/api', routes);

app.get('/health', (req, res) => {
  res.status(200).json({ status: 'success', message: 'ShopAPI is running securely.' });
});

// NEW: Global error handler must be the very last middleware
app.use(errorHandler);

module.exports = app;
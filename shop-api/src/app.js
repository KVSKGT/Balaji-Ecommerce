const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
require('dotenv').config();

const app = express();

// Middleware
app.use(helmet()); // Secures HTTP headers
app.use(cors()); // Enables Cross-Origin Resource Sharing
app.use(express.json()); // Parses incoming JSON payloads

// Health Check Route
app.get('/health', (req, res) => {
  res.status(200).json({ status: 'success', message: 'ShopAPI is running securely.' });
});

module.exports = app;
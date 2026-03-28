const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
require('dotenv').config();

const app = express();
const routes = require('./routes');
const errorHandler = require('./middleware/errorHandler'); // NEW

app.use(helmet());
app.use(cors());
app.use(express.json());

app.use('/api', routes);

app.get('/health', (req, res) => {
  res.status(200).json({ status: 'success', message: 'ShopAPI is running securely.' });
});

// NEW: Global error handler must be the very last middleware
app.use(errorHandler);

module.exports = app;
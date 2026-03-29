// src/server.js (or index.js)
const app = require('./src/app');
const { sequelize } = require('./src/models'); // Path to your models folder

const PORT = process.env.PORT || 5000;

// The sync command checks if your DB matches your models
sequelize.sync() // 'alter: true' tries to update columns automatically
  .then(() => {
    console.log('✅ Database connected and synced');
    app.listen(PORT, () => {
      console.log(`🚀 Server running on http://localhost:${PORT}`);
    });
  })
  .catch(err => {
    console.error('❌ Unable to connect to the database:', err);
  });
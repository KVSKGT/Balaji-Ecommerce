'use strict';
const crypto = require('crypto'); // Built into Node.js, perfect for generating UUIDs

module.exports = {
  async up (queryInterface, Sequelize) {
    const electronicsId = '11111111-2222-3333-4444-555555555555';
    const apparelId = '22222222-3333-4444-5555-666666666666';
    const homeId = '33333333-4444-5555-6666-777777777777';

    const products = [];
    
    // Generate 5 products for each category (15 total)
    for (let i = 1; i <= 5; i++) {
      products.push({
        id: crypto.randomUUID(),
        name: `Pro Smartphone Model ${i}`,
        description: 'A high-end smartphone with an incredible display and battery life.',
        price: 599.99 + (i * 50),
        stock: 50,
        image_url: 'https://via.placeholder.com/300?text=Smartphone',
        category_id: electronicsId,
        createdAt: new Date(),
        updatedAt: new Date()
      });

      products.push({
        id: crypto.randomUUID(),
        name: `Premium Cotton T-Shirt v${i}`,
        description: '100% organic cotton t-shirt. Breathable and stylish.',
        price: 19.99 + (i * 2),
        stock: 100,
        image_url: 'https://via.placeholder.com/300?text=T-Shirt',
        category_id: apparelId,
        createdAt: new Date(),
        updatedAt: new Date()
      });

      products.push({
        id: crypto.randomUUID(),
        name: `Smart Coffee Maker Gen ${i}`,
        description: 'Brews the perfect cup of coffee every morning automatically.',
        price: 89.99 + (i * 10),
        stock: 30,
        image_url: 'https://via.placeholder.com/300?text=Coffee+Maker',
        category_id: homeId,
        createdAt: new Date(),
        updatedAt: new Date()
      });
    }

    await queryInterface.bulkInsert('Products', products, {});
  },

  async down (queryInterface, Sequelize) {
    await queryInterface.bulkDelete('Products', null, {});
  }
};
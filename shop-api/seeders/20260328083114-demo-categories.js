'use strict';

module.exports = {
  async up (queryInterface, Sequelize) {
    await queryInterface.bulkInsert('Categories', [
      { 
        id: '11111111-2222-3333-4444-555555555555', 
        name: 'Electronics', 
        slug: 'electronics', 
        createdAt: new Date(), 
        updatedAt: new Date() 
      },
      { 
        id: '22222222-3333-4444-5555-666666666666', 
        name: 'Apparel', 
        slug: 'apparel', 
        createdAt: new Date(), 
        updatedAt: new Date() 
      },
      { 
        id: '33333333-4444-5555-6666-777777777777', 
        name: 'Home & Garden', 
        slug: 'home-garden', 
        createdAt: new Date(), 
        updatedAt: new Date() 
      }
    ]);
  },

  async down (queryInterface, Sequelize) {
    await queryInterface.bulkDelete('Categories', null, {});
  }
};
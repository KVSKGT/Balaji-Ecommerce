'use strict';
const { Model } = require('sequelize');

module.exports = (sequelize, DataTypes) => {
  class Category extends Model {
    static associate(models) {
      // A Category contains many products
      Category.hasMany(models.Product, { foreignKey: 'category_id' });
    }
  }
  Category.init({
    id: { type: DataTypes.UUID, primaryKey: true, defaultValue: DataTypes.UUIDV4 },
    name: { type: DataTypes.STRING(100), allowNull: false },
    slug: { type: DataTypes.STRING, allowNull: false, unique: true }
  }, { 
    sequelize, 
    modelName: 'Category', 
    tableName: 'Categories' 
  });
  return Category;
};
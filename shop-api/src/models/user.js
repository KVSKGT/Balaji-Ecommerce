'use strict';
const { Model } = require('sequelize');

module.exports = (sequelize, DataTypes) => {
  class User extends Model {
    static associate(models) {
      // A User can have multiple orders and multiple items in their cart
      User.hasMany(models.Order, { foreignKey: 'user_id' });
      User.hasMany(models.CartItem, { foreignKey: 'user_id' });
    }
  }
  User.init({
    id: { type: DataTypes.UUID, primaryKey: true, defaultValue: DataTypes.UUIDV4 },
    name: { type: DataTypes.STRING(100), allowNull: false },
    email: { type: DataTypes.STRING, allowNull: false, unique: true },
    password: { type: DataTypes.STRING, allowNull: false },
    role: { type: DataTypes.ENUM('user', 'admin'), defaultValue: 'user' }
  }, { 
    sequelize, 
    modelName: 'User', 
    tableName: 'Users' 
  });
  return User;
};
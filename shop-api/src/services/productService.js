const { Product, Category } = require('../models');
const { Op } = require('sequelize'); // Needed for complex SQL queries like "LIKE" or ">="

const getProducts = async ({ q, category, minPrice, maxPrice, page = 1, limit = 10 }) => {
  const offset = (page - 1) * limit;
  const whereClause = {};

  // Search by name (case-insensitive in Postgres)
  if (q) whereClause.name = { [Op.iLike]: `%${q}%` };
  
  // Filter by category UUID
  if (category) whereClause.category_id = category;
  
  // Filter by price range
  if (minPrice || maxPrice) {
    whereClause.price = {};
    if (minPrice) whereClause.price[Op.gte] = minPrice;
    if (maxPrice) whereClause.price[Op.lte] = maxPrice;
  }

  // findAndCountAll is perfect for pagination, it returns the rows AND the total count
  const products = await Product.findAndCountAll({
    where: whereClause,
    limit: parseInt(limit),
    offset: parseInt(offset),
    include: [{ model: Category, attributes: ['id', 'name', 'slug'] }] // Join Category data
  });

  return {
    products: products.rows,
    total: products.count,
    totalPages: Math.ceil(products.count / limit),
    currentPage: parseInt(page)
  };
};

const getProductById = async (id) => {
  const product = await Product.findByPk(id, { include: [Category] });
  if (!product) throw { status: 404, message: 'Product not found' };
  return product;
};

const createProduct = async (productData) => {
  return await Product.create(productData);
};

const updateProduct = async (id, updateData) => {
  const product = await Product.findByPk(id);
  if (!product) throw { status: 404, message: 'Product not found' };
  return await product.update(updateData);
};

const deleteProduct = async (id) => {
  const product = await Product.findByPk(id);
  if (!product) throw { status: 404, message: 'Product not found' };
  await product.destroy(); // This does a soft-delete because we turned on "paranoid: true"
  return { message: 'Product deleted successfully' };
};

module.exports = { getProducts, getProductById, createProduct, updateProduct, deleteProduct };
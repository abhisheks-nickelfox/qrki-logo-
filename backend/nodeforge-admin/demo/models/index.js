/**
 * Models Index - Define all models and relationships
 */

const sequelize = require('../database');

// Import model definitions
const defineUser = require('./User');
const defineCategory = require('./Category');
const defineProduct = require('./Product');
const defineOrder = require('./Order');
const defineSupplier = require('./Supplier');

// Define models
const User = defineUser(sequelize);
const Category = defineCategory(sequelize);
const Product = defineProduct(sequelize);
const Order = defineOrder(sequelize);
const Supplier = defineSupplier(sequelize);

// Define relationships
// Category -> Products (one-to-many)
Category.hasMany(Product, { foreignKey: 'categoryId' });
Product.belongsTo(Category, { foreignKey: 'categoryId' });

// User -> Orders (one-to-many)
User.hasMany(Order, { foreignKey: 'userId' });
Order.belongsTo(User, { foreignKey: 'userId' });

// Product -> Orders (one-to-many)
Product.hasMany(Order, { foreignKey: 'productId' });
Order.belongsTo(Product, { foreignKey: 'productId' });

module.exports = {
  sequelize,
  User,
  Category,
  Product,
  Order,
  Supplier
};

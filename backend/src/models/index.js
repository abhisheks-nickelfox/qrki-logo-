/**
 * Models Index - Clean Project with Authentication
 * Add your models here when you create them
 */

const sequelize = require('../database');

// Import authentication model (required for admin panel)
const AdminUser = require('./AdminUser');

// Import business models
const User = require('./User')(sequelize);
const College = require('./College')(sequelize);

// Define relationships
// College has many Users
// User belongs to College
if (User.associate) {
  User.associate({ College });
}
if (College.associate) {
  College.associate({ User });
}

module.exports = {
  sequelize,
  AdminUser,
  User,
  College
};
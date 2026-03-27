/**
 * User Model
 * Regular users who login with college email addresses
 */

const { DataTypes } = require('sequelize');

module.exports = (sequelize) => {
  const User = sequelize.define('User', {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true
    },
    name: {
      type: DataTypes.STRING(255),
      allowNull: false
    },
    email: {
      type: DataTypes.STRING(255),
      allowNull: false,
      unique: true,
      validate: {
        isEmail: true
      }
    },
    collegeId: {
      type: DataTypes.INTEGER,
      allowNull: true,
      field: 'college_id',
      references: {
        model: 'colleges',
        key: 'id'
      }
    }
  }, {
    tableName: 'users',
    timestamps: true,
    underscored: true,
    indexes: [
      {
        unique: true,
        fields: ['email']
      },
      {
        fields: ['college_id']
      }
    ]
  });

  // Define associations
  User.associate = (models) => {
    // A user belongs to a college
    User.belongsTo(models.College, {
      foreignKey: 'collegeId',
      as: 'college'
    });
  };

  return User;
};

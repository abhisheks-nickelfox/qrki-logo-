/**
 * Audit Model - Sequelize model for audit logs
 * Stores all CRUD operations with who/when/what information
 */

module.exports = (sequelize) => {
  const { DataTypes } = require('sequelize');

  const AuditLog = sequelize.define('AuditLog', {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true
    },
    action: {
      type: DataTypes.ENUM('CREATE', 'READ', 'UPDATE', 'DELETE', 'BULK_UPDATE', 'BULK_DELETE'),
      allowNull: false,
      comment: 'Type of operation performed'
    },
    modelName: {
      type: DataTypes.STRING,
      allowNull: false,
      comment: 'Name of the model affected'
    },
    recordId: {
      type: DataTypes.STRING,
      allowNull: true,
      comment: 'ID of the record affected (null for bulk operations)'
    },
    userId: {
      type: DataTypes.INTEGER,
      allowNull: true,
      comment: 'ID of the user who performed the action'
    },
    username: {
      type: DataTypes.STRING,
      allowNull: false,
      defaultValue: 'system',
      comment: 'Username of the user who performed the action'
    },
    userRole: {
      type: DataTypes.STRING,
      allowNull: true,
      comment: 'Role of the user at the time of action'
    },
    oldValues: {
      type: DataTypes.TEXT,
      allowNull: true,
      comment: 'JSON string of old values (for UPDATE/DELETE)'
    },
    newValues: {
      type: DataTypes.TEXT,
      allowNull: true,
      comment: 'JSON string of new values (for CREATE/UPDATE)'
    },
    ipAddress: {
      type: DataTypes.STRING,
      allowNull: true,
      comment: 'IP address of the request'
    },
    userAgent: {
      type: DataTypes.STRING,
      allowNull: true,
      comment: 'User agent string of the request'
    },
    metadata: {
      type: DataTypes.TEXT,
      allowNull: true,
      comment: 'Additional metadata as JSON string'
    },
    timestamp: {
      type: DataTypes.DATE,
      allowNull: false,
      defaultValue: DataTypes.NOW,
      comment: 'When the action occurred'
    }
  }, {
    tableName: 'audit_logs',
    timestamps: false,
    indexes: [
      {
        fields: ['modelName']
      },
      {
        fields: ['recordId']
      },
      {
        fields: ['userId']
      },
      {
        fields: ['action']
      },
      {
        fields: ['timestamp']
      },
      {
        fields: ['modelName', 'recordId']
      }
    ]
  });

  return AuditLog;
};

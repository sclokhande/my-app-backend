const { DataTypes } = require('sequelize');
const sequelize = require('../config/db');
const User = require('./User');

const PasswordReset = sequelize.define('PasswordReset', {
  user_id: {
    type: DataTypes.INTEGER,
    allowNull: false,
    references: {
      model: User,
      key: 'id'
    }
  },
  token: {
    type: DataTypes.STRING,
    allowNull: false,
    unique: true
  },
  expires_at: {
    type: DataTypes.DATE,
    allowNull: false
  },
  used: {
    type: DataTypes.BOOLEAN,
    defaultValue: false
  },
  created_by: { type: DataTypes.INTEGER,
    allowNull: false,
    defaultValue: 2
  },
  updated_by: { type: DataTypes.INTEGER,
    allowNull: false,
    defaultValue: 2
  },
  is_deleted: {
    type: DataTypes.BOOLEAN,
    allowNull: false,
    defaultValue: false
  }
}, {
  tableName: 'password_resets',
  timestamps: true,
  createdAt: 'created_on',
  updatedAt: 'update_on'
});

module.exports = PasswordReset;

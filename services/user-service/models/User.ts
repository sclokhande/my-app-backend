const { DataTypes } = require('sequelize');
const sequelize = require('../config/db');
const Organization = require('./Organization');

const User = sequelize.define('User', {
  username: {
    type: DataTypes.STRING,
    allowNull: false,
    unique: true
  },
  password: {
    type: DataTypes.STRING,
    allowNull: false
  },
  name: {
    type: DataTypes.STRING,
    allowNull: true
  },
  email: {
    type: DataTypes.STRING,
    allowNull: true
  },
  phone: {
    type: DataTypes.STRING,
    allowNull: true
  },
  role: {
    type: DataTypes.STRING,
    defaultValue: 'user'
  },
  status: {
    type: DataTypes.STRING,
    defaultValue: 'active'
  },
  org_id: {
    type: DataTypes.INTEGER,
    defaultValue: 1,
    references: {
      model: Organization,
      key: 'id'
    }
  },
  created_by: { type: DataTypes.INTEGER,
    allowNull: false,
    defaultValue: 2
  },
  updated_by: { type: DataTypes.INTEGER,
    allowNull: false,
    defaultValue: 2
  },
    login_attempts: {
    type: DataTypes.INTEGER,
    allowNull: false,
    defaultValue: 0
  },
  lock_until: {
    type: DataTypes.DATE,
    allowNull: true
  },
  is_deleted: {
    type: DataTypes.BOOLEAN,
    allowNull: false,
    defaultValue: false
  },
  avatar_url: {
    type: DataTypes.STRING,
    allowNull: true
  }
}, {
  tableName: 'users',
  timestamps: true,
  createdAt: 'created_on',
  updatedAt: 'update_on'
});

module.exports = User;

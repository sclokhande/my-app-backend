const { DataTypes } = require('sequelize');
const sequelize = require('../config/db');

const Organization = sequelize.define('Organization', {
  name: {
    type: DataTypes.STRING,
    allowNull: false,
    unique: true,
  },
  tenant_db_name: {
    type: DataTypes.STRING,
    allowNull: false,
    unique: true
  },
  email: {
    type: DataTypes.STRING,
    allowNull: true,
  },
  phone: {
    type: DataTypes.STRING,
    allowNull: true,
  },
  address: {
    type: DataTypes.TEXT,
    allowNull: true,
  },
  primary_color: {
    type: DataTypes.STRING,
    allowNull: true,
    defaultValue: '#4f46e5'
  },
  secondary_color: {
    type: DataTypes.STRING,
    allowNull: true,
    defaultValue: '#818cf8'
  },
  primary_hover: {
    type: DataTypes.STRING,
    allowNull: true,
    defaultValue: '#4338ca'
  },
  logo_url: {
    type: DataTypes.STRING,
    allowNull: true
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
  tableName: 'organizations',
  timestamps: true,
  createdAt: 'created_on',
  updatedAt: 'update_on'
});

module.exports = Organization;

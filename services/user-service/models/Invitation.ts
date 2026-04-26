const { DataTypes } = require('sequelize');
const sequelize = require('../config/db');
const Organization = require('./Organization');

const Invitation = sequelize.define('Invitation', {
  token: {
    type: DataTypes.STRING,
    allowNull: false,
    unique: true
  },
  org_id: {
    type: DataTypes.INTEGER,
    allowNull: false,
    references: {
      model: Organization,
      key: 'id'
    }
  },
  email: {
    type: DataTypes.STRING,
    allowNull: false
  },
  role: {
    type: DataTypes.STRING,
    defaultValue: 'user'
  },
  status: {
    type: DataTypes.STRING,
    defaultValue: 'pending'
  }
}, {
  tableName: 'invitations',
  timestamps: true,
  createdAt: 'created_at',
  updatedAt: false
});

module.exports = Invitation;

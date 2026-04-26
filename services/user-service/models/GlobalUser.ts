const { DataTypes } = require('sequelize');
const sequelize = require('../config/db');
const Organization = require('./Organization');

// The GlobalUser lives ONLY in the Master schema (usersync). 
// It serves as a router: allowing a user to login globally and the system 
// determining which Tenant Database they belong to based on their associated org.
const GlobalUser = sequelize.define('GlobalUser', {
  username: {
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
  }
}, {
  tableName: 'global_users',
  timestamps: true,
  createdAt: 'created_at',
  updatedAt: false
});

module.exports = GlobalUser;

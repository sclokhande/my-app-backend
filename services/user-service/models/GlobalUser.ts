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
  }
}, {
  tableName: 'global_users',
  timestamps: true,
  createdAt: 'created_on',
  updatedAt: 'update_on'
});

module.exports = GlobalUser;

const { DataTypes } = require('sequelize');
const sequelize = require('../config/db');

const Role = sequelize.define('Role', {
  name: {
    type: DataTypes.STRING,
    allowNull: false
  },
  org_id: {
    type: DataTypes.INTEGER,
    allowNull: true // Global Master roles = null. Isolated Custom roles = numeric assignment.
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
  tableName: 'roles',
  timestamps: true,
  createdAt: 'created_on',
  updatedAt: 'update_on'
});

module.exports = Role;

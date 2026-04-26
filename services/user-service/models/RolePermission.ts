const { DataTypes } = require('sequelize');
const sequelize = require('../config/db');

// Cross-reference junction table automatically managed by Postgres bridging limits cleanly
const RolePermission = sequelize.define('RolePermission', {
  role_id: {
    type: DataTypes.INTEGER,
    allowNull: false,
  },
  permission_id: {
    type: DataTypes.INTEGER,
    allowNull: false,
  }
}, {
  tableName: 'role_permissions',
  timestamps: false
});

module.exports = RolePermission;

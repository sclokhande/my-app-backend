const sequelize = require('../config/db');
const Organization = require('./Organization');
const GlobalUser = require('./GlobalUser');
const Role = require('./Role');
const Permission = require('./Permission');
const RolePermission = require('./RolePermission');
const AuditLog = require('./AuditLog');

// Base mapping
GlobalUser.belongsTo(Organization, { foreignKey: 'org_id' });
Organization.hasMany(GlobalUser, { foreignKey: 'org_id' });

// RBAC Multi-mapping natively inside Postgres Master
Role.belongsTo(Organization, { foreignKey: 'org_id' });
Organization.hasMany(Role, { foreignKey: 'org_id' });

Role.belongsToMany(Permission, { through: RolePermission, foreignKey: 'role_id' });
Permission.belongsToMany(Role, { through: RolePermission, foreignKey: 'permission_id' });

AuditLog.belongsTo(Organization, { foreignKey: 'org_id' });
Organization.hasMany(AuditLog, { foreignKey: 'org_id' });

module.exports = {
  sequelize,
  Organization,
  GlobalUser,
  Role,
  Permission,
  RolePermission,
  AuditLog
};

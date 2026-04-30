const { Permission, Role, RolePermission } = require('./models');

async function fixPermissions() {
  try {
    // 1. Ensure view_audit_logs permission exists
    const [perm, created] = await Permission.findOrCreate({
      where: { name: 'view_audit_logs' }
    });
    console.log(`Permission view_audit_logs ${created ? 'created' : 'already exists'}.`);

    // 2. Assign it to superadmin role
    const superadminRole = await Role.findOne({ where: { name: 'superadmin' } });
    if (superadminRole) {
      await superadminRole.addPermission(perm);
      console.log('Permission view_audit_logs assigned to superadmin role.');
    } else {
      console.log('Superadmin role not found.');
    }

    process.exit(0);
  } catch (error) {
    console.error('Error fixing permissions:', error);
    process.exit(1);
  }
}

fixPermissions();

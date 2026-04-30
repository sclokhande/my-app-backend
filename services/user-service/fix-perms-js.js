const { Permission, Role } = require('./models');

async function fixPermissions() {
  try {
    const [perm, created] = await Permission.findOrCreate({
      where: { name: 'view_audit_logs' }
    });
    console.log(`Permission view_audit_logs ${created ? 'created' : 'already exists'}.`);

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

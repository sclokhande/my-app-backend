const { sequelize, Permission, Role } = require('./models');

async function assignAuditPermission() {
  try {
    await sequelize.authenticate();
    console.log('Connected to DB.');

    // 1. Ensure permission exists
    const [auditPerm, created] = await Permission.findOrCreate({
      where: { name: 'view_audit_logs' }
    });
    console.log(`Permission 'view_audit_logs' ${created ? 'created' : 'already exists'}.`);

    // 2. Find superadmin role
    const sadminRole = await Role.findOne({ where: { name: 'superadmin' } });
    if (!sadminRole) {
      console.error('Superadmin role not found!');
      process.exit(1);
    }

    // 3. Assign permission
    const hasPerm = await sadminRole.hasPermission(auditPerm);
    if (!hasPerm) {
      await sadminRole.addPermission(auditPerm);
      console.log('Permission assigned successfully to superadmin.');
    } else {
      console.log('Superadmin already has this permission.');
    }

    process.exit(0);
  } catch (error) {
    console.error('Assignment failed:', error);
    process.exit(1);
  }
}

assignAuditPermission();

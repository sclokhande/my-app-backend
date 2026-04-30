const { sequelize, Permission, Role } = require('./models');

async function assign() {
    try {
        const [auditPerm] = await Permission.findOrCreate({ where: { name: 'view_audit_logs' } });
        const sadminRole = await Role.findOne({ where: { name: 'superadmin' } });
        if (sadminRole) {
            await sadminRole.addPermission(auditPerm);
            console.log('SUCCESS: view_audit_logs assigned to superadmin');
        }
        process.exit(0);
    } catch (e) {
        console.error(e);
        process.exit(1);
    }
}
assign();

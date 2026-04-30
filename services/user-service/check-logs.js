const { sequelize, AuditLog } = require('./models');

async function check() {
  try {
    await sequelize.authenticate();
    console.log('Database connected.');
    const count = await AuditLog.count();
    console.log('AuditLog table count:', count);
    const logs = await AuditLog.findAll({ limit: 5 });
    console.log('Latest logs:', JSON.stringify(logs, null, 2));
    process.exit(0);
  } catch (e) {
    console.error('Check failed:', e);
    process.exit(1);
  }
}
check();

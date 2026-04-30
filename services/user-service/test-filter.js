const { AuditLog: MasterAuditLog, Organization, sequelize } = require('./models');
const { Op } = require('sequelize');

async function test() {
  await sequelize.authenticate();
  
  const search = 'test';
  const where = { is_deleted: false };
  if (search) {
    where[Op.or] = [
      { action: { [Op.iLike]: `%${search}%` } },
      { endpoint: { [Op.iLike]: `%${search}%` } },
      { username: { [Op.iLike]: `%${search}%` } }
    ];
  }

  const logs = await MasterAuditLog.findAll({ where });
  console.log('Search for "test":', logs.length);
  
  process.exit(0);
}
test();

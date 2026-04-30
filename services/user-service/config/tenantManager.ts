import { Sequelize } from 'sequelize';
import { Client } from 'pg';
const defineUser = require('../models/tenant/User');
const defineInvitation = require('../models/tenant/Invitation');
const definePasswordReset = require('../models/tenant/PasswordReset');
const defineAuditLog = require('../models/tenant/AuditLog');

const dbCache: any = {};

const ensureDatabaseExists = async (dbName: string) => {
  const masterClient = new Client({
    user: process.env.DB_USER || 'postgres',
    password: process.env.DB_PASSWORD || '12345678',
    host: process.env.DB_HOST || 'localhost',
    database: 'postgres' 
  });
  
  await masterClient.connect();
  try {
    const res = await masterClient.query(`SELECT datname FROM pg_catalog.pg_database WHERE datname = $1`, [dbName]);
    if (res.rowCount === 0) {
      await masterClient.query(`CREATE DATABASE ${dbName}`);
      console.log(`[Architecture] Physically spun up new isolated schema: ${dbName}`);
    }
  } finally {
    await masterClient.end();
  }
};

export const getTenantInstance = async (dbName: string) => {
  if (dbCache[dbName]) return dbCache[dbName];

  await ensureDatabaseExists(dbName);

  const sequelize = new Sequelize(dbName, process.env.DB_USER || 'postgres', process.env.DB_PASSWORD || '12345678', {
    host: process.env.DB_HOST || 'localhost',
    dialect: 'postgres',
    logging: false
  });

  const models = {
    User: defineUser(sequelize),
    Invitation: defineInvitation(sequelize),
    PasswordReset: definePasswordReset(sequelize),
    AuditLog: defineAuditLog(sequelize)
  };

  models.PasswordReset.belongsTo(models.User, { foreignKey: 'user_id', onDelete: 'CASCADE' });
  models.User.hasMany(models.PasswordReset, { foreignKey: 'user_id' });

  await sequelize.sync({ alter: true });

  dbCache[dbName] = { sequelize, ...models };
  return dbCache[dbName];
};

const { Client } = require('pg');

const DB_USER = process.env.DB_USER || 'postgres';
const DB_PASSWORD = process.env.DB_PASSWORD || '12345678';
const DB_HOST = process.env.DB_HOST || 'localhost';

async function migrateDb(dbName) {
  console.log(`Adding lockout fields to database: ${dbName}`);
  const client = new Client({ user: DB_USER, password: DB_PASSWORD, host: DB_HOST, database: dbName });

  try {
    await client.connect();
    // 1. Add to users table
    await client.query(`ALTER TABLE users ADD COLUMN IF NOT EXISTS login_attempts INTEGER DEFAULT 0`);
    await client.query(`ALTER TABLE users ADD COLUMN IF NOT EXISTS lock_until TIMESTAMP`);

    // 2. If it's usersync, also add to global_users
    if (dbName === 'usersync') {
      await client.query(`ALTER TABLE global_users ADD COLUMN IF NOT EXISTS login_attempts INTEGER DEFAULT 0`);
      await client.query(`ALTER TABLE global_users ADD COLUMN IF NOT EXISTS lock_until TIMESTAMP`);
    }
  } catch (err) {
    console.error(`  Error in DB ${dbName}:`, err.message);
  } finally {
    await client.end();
  }
}

async function run() {
  await migrateDb('usersync');
  const masterClient = new Client({ user: DB_USER, password: DB_PASSWORD, host: DB_HOST, database: 'usersync' });
  try {
    await masterClient.connect();
    const res = await masterClient.query("SELECT tenant_db_name FROM organizations WHERE is_deleted = false");
    const tenantDbs = res.rows.map(r => r.tenant_db_name).filter(Boolean);
    for (const db of tenantDbs) {
      await migrateDb(db);
    }
  } catch (err) {
    console.error('Error fetching tenant DBs:', err.message);
  } finally {
    await masterClient.end();
  }
  console.log('Lockout Fields Migration complete!');
}

run();

const { Client } = require('pg');

const DB_USER = process.env.DB_USER || 'postgres';
const DB_PASSWORD = process.env.DB_PASSWORD || '12345678';
const DB_HOST = process.env.DB_HOST || 'localhost';

const auditColumns = [
  { name: 'created_on', type: 'TIMESTAMP NOT NULL DEFAULT NOW()' },
  { name: 'update_on', type: 'TIMESTAMP NOT NULL DEFAULT NOW()' },
  { name: 'created_by', type: 'VARCHAR(255) NOT NULL DEFAULT \'system\'' },
  { name: 'updated_by', type: 'VARCHAR(255) NOT NULL DEFAULT \'system\'' },
  { name: 'is_deleted', type: 'BOOLEAN NOT NULL DEFAULT FALSE' }
];

async function migrateDb(dbName) {
  console.log(`Fixing database: ${dbName}`);
  const client = new Client({
    user: DB_USER,
    password: DB_PASSWORD,
    host: DB_HOST,
    database: dbName
  });

  try {
    await client.connect();
    const res = await client.query("SELECT table_name FROM information_schema.tables WHERE table_schema = 'public'");
    const tables = res.rows.map(r => r.table_name);

    for (const table of tables) {
      console.log(`  Checking table: ${table}`);
      for (const col of auditColumns) {
        try {
          await client.query(`ALTER TABLE "${table}" ADD COLUMN IF NOT EXISTS ${col.name} ${col.type}`);
        } catch (err) {
          console.error(`    Error adding ${col.name} to ${table}:`, err.message);
        }
      }
    }
  } catch (err) {
    console.error(`Error migrating ${dbName}:`, err.message);
  } finally {
    await client.end();
  }
}

async function run() {
  await migrateDb('usersync');

  const masterClient = new Client({
    user: DB_USER,
    password: DB_PASSWORD,
    host: DB_HOST,
    database: 'usersync'
  });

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
  console.log('Migration Fix complete!');
}

run();

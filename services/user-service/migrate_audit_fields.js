const { Client } = require('pg');

const DB_USER = process.env.DB_USER || 'postgres';
const DB_PASSWORD = process.env.DB_PASSWORD || '12345678';
const DB_HOST = process.env.DB_HOST || 'localhost';

const columnsSql = `
  ALTER TABLE "%TABLE%" 
  ADD COLUMN IF NOT EXISTS created_on TIMESTAMP NOT NULL DEFAULT NOW(),
  ADD COLUMN IF NOT EXISTS update_on TIMESTAMP NOT NULL DEFAULT NOW(),
  ADD COLUMN IF NOT EXISTS created_by VARCHAR(255) NOT NULL DEFAULT 'system',
  ADD COLUMN IF NOT EXISTS updated_by VARCHAR(255) NOT NULL DEFAULT 'system',
  ADD COLUMN IF NOT EXISTS is_deleted BOOLEAN NOT NULL DEFAULT FALSE;
`;

async function migrateDb(dbName) {
  console.log(`Migrating database: ${dbName}`);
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
      console.log(`  Updating table: ${table}`);
      await client.query(columnsSql.replace('%TABLE%', table));
    }
  } catch (err) {
    console.error(`Error migrating ${dbName}:`, err.message);
  } finally {
    await client.end();
  }
}

async function run() {
  // 1. Migrate Master DB
  await migrateDb('usersync');

  // 2. Get all tenant DB names from organizations table in Master DB
  const masterClient = new Client({
    user: DB_USER,
    password: DB_PASSWORD,
    host: DB_HOST,
    database: 'usersync'
  });

  try {
    await masterClient.connect();
    const res = await masterClient.query("SELECT tenant_db_name FROM organizations");
    const tenantDbs = res.rows.map(r => r.tenant_db_name).filter(Boolean);

    for (const db of tenantDbs) {
      await migrateDb(db);
    }
  } catch (err) {
    console.error('Error fetching tenant DBs:', err.message);
  } finally {
    await masterClient.end();
  }
  console.log('Migration complete!');
}

run();

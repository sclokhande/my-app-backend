const { Client } = require('pg');

const DB_USER = process.env.DB_USER || 'postgres';
const DB_PASSWORD = process.env.DB_PASSWORD || '12345678';
const DB_HOST = process.env.DB_HOST || 'localhost';

async function migrateDb(dbName) {
  console.log(`Migrating audit columns to ID in database: ${dbName}`);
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
      if (table === 'role_permissions') continue; // No direct mapping usually needed for join tables unless audit is critical there too
      console.log(`  Updating table: ${table}`);
      
      // Step 1: Update existing records to have a valid integer ID (e.g., 1 or 2 for admin)
      // We'll use 2 as it's the superadmin ID we found in usersync.
      await client.query(`UPDATE "${table}" SET created_by = '2' WHERE created_by = 'system' OR created_by IS NULL`);
      await client.query(`UPDATE "${table}" SET updated_by = '2' WHERE updated_by = 'system' OR updated_by IS NULL`);

      // Step 2: Alter column type
      // We use USING created_by::INTEGER to convert strings to numbers
      await client.query(`ALTER TABLE "${table}" ALTER COLUMN created_by TYPE INTEGER USING created_by::INTEGER`);
      await client.query(`ALTER TABLE "${table}" ALTER COLUMN updated_by TYPE INTEGER USING updated_by::INTEGER`);
      
      // Step 3: Set default to 2
      await client.query(`ALTER TABLE "${table}" ALTER COLUMN created_by SET DEFAULT 2`);
      await client.query(`ALTER TABLE "${table}" ALTER COLUMN updated_by SET DEFAULT 2`);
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
  console.log('Audit Column Migration to ID complete!');
}

run();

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
      if (table === 'role_permissions') continue;
      console.log(`  Updating table: ${table}`);
      
      try {
        // Step 1: Drop defaults
        await client.query(`ALTER TABLE "${table}" ALTER COLUMN created_by DROP DEFAULT`);
        await client.query(`ALTER TABLE "${table}" ALTER COLUMN updated_by DROP DEFAULT`);

        // Step 2: Update non-numeric values
        await client.query(`UPDATE "${table}" SET created_by = '2' WHERE created_by !~ '^[0-9]+$' OR created_by IS NULL`);
        await client.query(`UPDATE "${table}" SET updated_by = '2' WHERE updated_by !~ '^[0-9]+$' OR updated_by IS NULL`);

        // Step 3: Alter type
        await client.query(`ALTER TABLE "${table}" ALTER COLUMN created_by TYPE INTEGER USING created_by::INTEGER`);
        await client.query(`ALTER TABLE "${table}" ALTER COLUMN updated_by TYPE INTEGER USING updated_by::INTEGER`);
        
        // Step 4: Set new defaults
        await client.query(`ALTER TABLE "${table}" ALTER COLUMN created_by SET DEFAULT 2`);
        await client.query(`ALTER TABLE "${table}" ALTER COLUMN updated_by SET DEFAULT 2`);
      } catch (tableErr) {
        console.error(`    Error updating ${table}:`, tableErr.message);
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
  console.log('Audit Column Migration to ID complete!');
}

run();

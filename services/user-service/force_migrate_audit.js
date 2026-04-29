const { Client } = require('pg');

const DB_USER = process.env.DB_USER || 'postgres';
const DB_PASSWORD = process.env.DB_PASSWORD || '12345678';
const DB_HOST = process.env.DB_HOST || 'localhost';

async function migrateDb(dbName) {
  console.log(`Force migrating audit columns in database: ${dbName}`);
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
      console.log(`  Processing table: ${table}`);
      
      // 1. Ensure columns exist (VARCHAR initially if missing, to avoid casting issues during addition)
      await client.query(`ALTER TABLE "${table}" ADD COLUMN IF NOT EXISTS created_on TIMESTAMP DEFAULT NOW()`);
      await client.query(`ALTER TABLE "${table}" ADD COLUMN IF NOT EXISTS update_on TIMESTAMP DEFAULT NOW()`);
      await client.query(`ALTER TABLE "${table}" ADD COLUMN IF NOT EXISTS created_by VARCHAR(255)`);
      await client.query(`ALTER TABLE "${table}" ADD COLUMN IF NOT EXISTS updated_by VARCHAR(255)`);
      await client.query(`ALTER TABLE "${table}" ADD COLUMN IF NOT EXISTS is_deleted BOOLEAN DEFAULT FALSE`);

      // 2. Clear defaults to avoid casting errors
      await client.query(`ALTER TABLE "${table}" ALTER COLUMN created_by DROP DEFAULT`);
      await client.query(`ALTER TABLE "${table}" ALTER COLUMN updated_by DROP DEFAULT`);
      await client.query(`ALTER TABLE "${table}" ALTER COLUMN created_on DROP DEFAULT`);
      await client.query(`ALTER TABLE "${table}" ALTER COLUMN update_on DROP DEFAULT`);

      // 3. Fill values
      await client.query(`UPDATE "${table}" SET created_by = '2' WHERE created_by !~ '^[0-9]+$' OR created_by IS NULL`);
      await client.query(`UPDATE "${table}" SET updated_by = '2' WHERE updated_by !~ '^[0-9]+$' OR updated_by IS NULL`);
      await client.query(`UPDATE "${table}" SET created_on = NOW() WHERE created_on IS NULL`);
      await client.query(`UPDATE "${table}" SET update_on = NOW() WHERE update_on IS NULL`);
      await client.query(`UPDATE "${table}" SET is_deleted = FALSE WHERE is_deleted IS NULL`);

      // 4. Alter types and set NOT NULL
      await client.query(`ALTER TABLE "${table}" ALTER COLUMN created_by TYPE INTEGER USING created_by::INTEGER`);
      await client.query(`ALTER TABLE "${table}" ALTER COLUMN updated_by TYPE INTEGER USING updated_by::INTEGER`);
      await client.query(`ALTER TABLE "${table}" ALTER COLUMN created_on SET NOT NULL`);
      await client.query(`ALTER TABLE "${table}" ALTER COLUMN update_on SET NOT NULL`);
      await client.query(`ALTER TABLE "${table}" ALTER COLUMN created_by SET NOT NULL`);
      await client.query(`ALTER TABLE "${table}" ALTER COLUMN updated_by SET NOT NULL`);
      await client.query(`ALTER TABLE "${table}" ALTER COLUMN is_deleted SET NOT NULL`);

      // 5. Restore defaults
      await client.query(`ALTER TABLE "${table}" ALTER COLUMN created_by SET DEFAULT 2`);
      await client.query(`ALTER TABLE "${table}" ALTER COLUMN updated_by SET DEFAULT 2`);
      await client.query(`ALTER TABLE "${table}" ALTER COLUMN created_on SET DEFAULT NOW()`);
      await client.query(`ALTER TABLE "${table}" ALTER COLUMN update_on SET DEFAULT NOW()`);
    }
  } catch (err) {
    console.error(`  Error migrating ${dbName}:`, err.message);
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
  console.log('Force Migration complete!');
}

run();

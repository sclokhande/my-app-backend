const { Client } = require('pg');

const DB_USER = process.env.DB_USER || 'postgres';
const DB_PASSWORD = process.env.DB_PASSWORD || '12345678';
const DB_HOST = process.env.DB_HOST || 'localhost';

async function migrateDb(dbName) {
  console.log(`Checking all tables in database: ${dbName}`);
  const client = new Client({ user: DB_USER, password: DB_PASSWORD, host: DB_HOST, database: dbName });

  try {
    await client.connect();
    const res = await client.query("SELECT table_name FROM information_schema.tables WHERE table_schema = 'public'");
    const tables = res.rows.map(r => r.table_name);

    for (const table of tables) {
      console.log(`  Checking table: ${table}`);
      
      const colRes = await client.query(`SELECT column_name, data_type FROM information_schema.columns WHERE table_name = '${table}' AND column_name IN ('created_by', 'updated_by')`);
      
      for (const col of colRes.rows) {
        if (col.data_type === 'character varying' || col.data_type === 'text') {
          console.log(`    Converting ${col.column_name} in ${table} to INTEGER`);
          try {
            await client.query(`ALTER TABLE "${table}" ALTER COLUMN ${col.column_name} DROP DEFAULT`);
            await client.query(`UPDATE "${table}" SET ${col.column_name} = '2' WHERE ${col.column_name} !~ '^[0-9]+$' OR ${col.column_name} IS NULL`);
            await client.query(`ALTER TABLE "${table}" ALTER COLUMN ${col.column_name} TYPE INTEGER USING ${col.column_name}::INTEGER`);
            await client.query(`ALTER TABLE "${table}" ALTER COLUMN ${col.column_name} SET DEFAULT 2`);
            await client.query(`ALTER TABLE "${table}" ALTER COLUMN ${col.column_name} SET NOT NULL`);
          } catch (err) {
            console.error(`      Error converting ${col.column_name}:`, err.message);
          }
        }
      }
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
  console.log('Global Audit Migration fix complete!');
}

run();

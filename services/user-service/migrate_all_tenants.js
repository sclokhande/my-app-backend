const { Client } = require('pg');
require('dotenv').config();

// Common connection config
const dbConfig = {
  user: 'postgres',
  password: '12345678',
  host: 'localhost',
  port: 5432,
};

async function migrate() {
  const masterClient = new Client({ ...dbConfig, database: 'usersync' });
  
  try {
    await masterClient.connect();
    console.log('--- STARTING MULTI-TENANT MIGRATION ---');

    // 1. Update Master DB
    console.log('Updating Master DB (usersync)...');
    await masterClient.query(`ALTER TABLE users ADD COLUMN IF NOT EXISTS avatar_url VARCHAR(255);`);
    console.log('Master DB updated.');

    // 2. Get all Tenant DB names
    const res = await masterClient.query('SELECT tenant_db_name FROM organizations WHERE is_deleted = false');
    const dbNames = res.rows.map(row => row.tenant_db_name);
    console.log(`Found ${dbNames.length} tenant databases.`);

    // 3. Update each Tenant DB
    for (const dbName of dbNames) {
      if (!dbName) continue;
      console.log(`Migrating Tenant DB: ${dbName}...`);
      const tenantClient = new Client({ ...dbConfig, database: dbName });
      try {
        await tenantClient.connect();
        await tenantClient.query(`ALTER TABLE users ADD COLUMN IF NOT EXISTS avatar_url VARCHAR(255);`);
        console.log(`Successfully updated ${dbName}`);
      } catch (tenantErr) {
        console.error(`Failed to update ${dbName}:`, tenantErr.message);
      } finally {
        await tenantClient.end();
      }
    }

    console.log('--- ALL MIGRATIONS COMPLETED ---');
  } catch (err) {
    console.error('Migration crashed:', err);
  } finally {
    await masterClient.end();
  }
}

migrate();

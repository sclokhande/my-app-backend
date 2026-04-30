const { Client } = require('pg');

async function migrate() {
  const client = new Client({
    user: process.env.DB_USER || 'postgres',
    host: process.env.DB_HOST || 'localhost',
    database: process.env.DB_NAME || 'usersync',
    password: process.env.DB_PASSWORD || '12345678',
    port: 5432,
  });

  try {
    await client.connect();
    await client.query(`
      ALTER TABLE organizations 
      ADD COLUMN IF NOT EXISTS primary_hover VARCHAR(50) DEFAULT '#4338ca';
    `);
    console.log('Database migration successful: primary_hover column added.');
  } catch (err) {
    console.error('Migration failed:', err);
  } finally {
    await client.end();
    process.exit();
  }
}

migrate();

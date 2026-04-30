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
    
    // Add columns if they don't exist
    await client.query(`
      ALTER TABLE organizations 
      ADD COLUMN IF NOT EXISTS primary_color VARCHAR(50) DEFAULT '#4f46e5',
      ADD COLUMN IF NOT EXISTS secondary_color VARCHAR(50) DEFAULT '#818cf8';
    `);
    
    console.log('Database migration successful: primary_color and secondary_color columns added.');
  } catch (err) {
    console.error('Migration failed:', err);
  } finally {
    await client.end();
    process.exit();
  }
}

migrate();

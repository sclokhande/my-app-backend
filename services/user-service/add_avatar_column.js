const { Client } = require('pg');
require('dotenv').config();

const client = new Client({
  connectionString: process.env.DATABASE_URL || 'postgres://postgres:12345678@localhost:5432/usersync'
});

async function migrate() {
  try {
    await client.connect();
    console.log('Connected to database for migration...');

    // Add avatar_url to users table
    await client.query(`
      ALTER TABLE users 
      ADD COLUMN IF NOT EXISTS avatar_url VARCHAR(255);
    `);
    
    console.log('Migration completed successfully: avatar_url added to users table.');
  } catch (err) {
    console.error('Migration failed:', err);
  } finally {
    await client.end();
  }
}

migrate();

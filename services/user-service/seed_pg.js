const { Client } = require('pg');

async function seedPermissions() {
  const client = new Client({
    user: process.env.DB_USER || 'postgres',
    host: process.env.DB_HOST || 'localhost',
    database: process.env.DB_NAME || 'usersync',
    password: process.env.DB_PASSWORD || '12345678',
    port: 5432,
  });

  try {
    await client.connect();
    console.log('Connected to PostgreSQL');

    const queries = [
      "INSERT INTO permissions (name, created_by, updated_by, created_on, update_on) VALUES ('view_own_org', 1, 1, NOW(), NOW()) ON CONFLICT (name) DO NOTHING;",
      "INSERT INTO permissions (name, created_by, updated_by, created_on, update_on) VALUES ('update_own_org', 1, 1, NOW(), NOW()) ON CONFLICT (name) DO NOTHING;"
    ];

    for (const query of queries) {
      await client.query(query);
    }
    
    console.log('Successfully injected view_own_org and update_own_org into the Master Database.');
  } catch (err) {
    console.error('Error inserting permissions:', err);
  } finally {
    await client.end();
    process.exit();
  }
}

seedPermissions();

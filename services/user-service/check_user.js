const { Client } = require('pg');

async function checkExactUser() {
  const client = new Client({
    user: process.env.DB_USER || 'postgres',
    host: process.env.DB_HOST || 'localhost',
    database: process.env.DB_NAME || 'usersync',
    password: process.env.DB_PASSWORD || '12345678',
    port: 5432,
  });

  try {
    await client.connect();
    const res = await client.query("SELECT * FROM global_users WHERE username LIKE '%cisuser5%';");
    console.log('Global Users Result:', res.rows);
  } catch (err) {
    console.error(err);
  } finally {
    await client.end();
    process.exit();
  }
}

checkExactUser();

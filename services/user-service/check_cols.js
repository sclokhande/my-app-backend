const { Client } = require('pg');

async function checkColumns() {
  const client = new Client({
    user: process.env.DB_USER || 'postgres',
    host: process.env.DB_HOST || 'localhost',
    database: process.env.DB_NAME || 'usersync',
    password: process.env.DB_PASSWORD || '12345678',
    port: 5432,
  });

  try {
    await client.connect();
    const res = await client.query("SELECT column_name FROM information_schema.columns WHERE table_name = 'permissions';");
    console.log(res.rows);
  } catch (err) {
    console.error(err);
  } finally {
    await client.end();
    process.exit();
  }
}

checkColumns();

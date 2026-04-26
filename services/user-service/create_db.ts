const { Client } = require('pg');

async function createMasterDB() {
  const client = new Client({
    user: 'postgres',
    password: '12345678',
    host: 'localhost',
    database: 'postgres' // Connect to default postgres DB to issue CREATE DATABASE
  });

  try {
    await client.connect();
    // Check if it exists
    const res = await client.query(`SELECT datname FROM pg_catalog.pg_database WHERE datname = 'usersync'`);
    if (res.rowCount === 0) {
      await client.query('CREATE DATABASE usersync');
      console.log('Master Database usersync successfully created!');
    } else {
      console.log('Master Database usersync already exists.');
    }
  } catch (err) {
    console.error('Error creating database:', err);
  } finally {
    await client.end();
  }
}

createMasterDB();

const { Client } = require('pg');

async function debugInvite() {
  const masterClient = new Client({ user: 'postgres', password: '12345678', database: 'usersync' });
  const tenantClient = new Client({ user: 'postgres', password: '12345678', database: 'db_tenant_9d635656' }); // Org 2

  try {
    await masterClient.connect();
    await tenantClient.connect();

    const token = '2-03da37fb12ea9b0d8091af92048a6e35c93cdeede1d935ed80d595cdade86eaf';
    
    // 1. Find the invite in the tenant DB
    const inviteRes = await tenantClient.query("SELECT * FROM invitations WHERE token = $1", [token]);
    console.log('Invitation Record:', inviteRes.rows[0]);

    if (inviteRes.rows[0]) {
      const createdBy = inviteRes.rows[0].created_by;
      
      // 2. Find the global inviter
      const globalRes = await masterClient.query("SELECT * FROM global_users WHERE id = $1", [createdBy]);
      console.log('Global Inviter:', globalRes.rows[0]);

      if (globalRes.rows[0]) {
        const username = globalRes.rows[0].username;
        const orgId = globalRes.rows[0].org_id;
        
        // 3. Check if the user exists in their own tenant DB
        // Need to find the DB name for that orgId
        const orgRes = await masterClient.query("SELECT tenant_db_name FROM organizations WHERE id = $1", [orgId]);
        const dbName = orgRes.rows[0].tenant_db_name;
        console.log(`Checking Tenant DB: ${dbName} for user: ${username}`);
        
        const inviterClient = new Client({ user: 'postgres', password: '12345678', database: dbName });
        await inviterClient.connect();
        const userRes = await inviterClient.query("SELECT * FROM users WHERE username = $1", [username]);
        console.log('Inviter User Record in Tenant:', userRes.rows[0]);
        await inviterClient.end();
      }
    }
  } catch (err) {
    console.error(err);
  } finally {
    await masterClient.end();
    await tenantClient.end();
    process.exit();
  }
}

debugInvite();

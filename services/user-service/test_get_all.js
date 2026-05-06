require('ts-node/register');
const { getTenantInstance } = require('./config/tenantManager');
const { Organization } = require('./models');

async function test() {
  try {
    const orgs = await Organization.findAll({ where: { is_deleted: false } });
    console.log("Orgs count:", orgs.length);
    if(orgs.length > 0) {
      console.log("First org:", orgs[0].tenant_db_name);
      const tempTenant = await getTenantInstance(orgs[0].tenant_db_name);
      const users = await tempTenant.User.findAll({ 
        attributes: ['id', 'username', 'name', 'email', 'phone', 'role', 'status', 'avatar_url', 'created_by', 'updated_by', 'created_on', 'update_on'],
      });
      console.log("Users in first org:", users.length);
    } else {
        console.log("No organizations found");
    }
  } catch (e) {
    console.error("Error:", e.message);
  } finally {
      process.exit();
  }
}
test();

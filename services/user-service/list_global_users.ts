
import sequelize from './config/db';

async function listUsers() {
  try {
    const [users]: any = await sequelize.query("SELECT id, username, org_id, is_deleted FROM global_users");
    console.log("ALL GLOBAL USERS:");
    console.table(users);
  } catch (err) {
    console.error(err);
  } finally {
    process.exit();
  }
}

listUsers();

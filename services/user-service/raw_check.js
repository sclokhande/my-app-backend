
const sequelize = require('./config/db');

async function checkDB() {
  try {
    const [users] = await sequelize.query("SELECT * FROM global_users WHERE username = 'syncrotest1'");
    console.log("Global Users Found:", users);
    
    const [orgs] = await sequelize.query("SELECT * FROM organizations");
    console.log("Organizations Found:", orgs);
  } catch (err) {
    console.error(err);
  } finally {
    process.exit();
  }
}

checkDB();

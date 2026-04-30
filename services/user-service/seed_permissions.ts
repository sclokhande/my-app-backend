const { Permission } = require('./models');

async function addPermissions() {
  try {
    const permissionsToAdd = ['view_own_org', 'update_own_org'];
    
    for (const name of permissionsToAdd) {
      const [perm, created] = await Permission.findOrCreate({
        where: { name },
        defaults: {
          name,
          created_by: 1, // Assuming admin user ID 1
          updated_by: 1
        }
      });
      
      if (created) {
        console.log(`Successfully added permission: ${name}`);
      } else {
        console.log(`Permission already exists: ${name}`);
      }
    }
    console.log('Database seeding complete.');
  } catch (err) {
    console.error('Failed to add permissions:', err);
  } finally {
    process.exit();
  }
}

addPermissions();

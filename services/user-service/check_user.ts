
import { GlobalUser, Organization } from './models';

async function checkUser() {
  const username = 'syncrotest1';
  try {
    const user: any = await GlobalUser.findOne({ where: { username } });
    if (!user) {
      console.log(`User ${username} NOT FOUND in GlobalUser table.`);
      return;
    }
    console.log(`User found:`, JSON.stringify(user.toJSON(), null, 2));
    
    const org: any = await Organization.findOne({ where: { id: user.org_id } });
    if (!org) {
      console.log(`Organization with ID ${user.org_id} NOT FOUND.`);
    } else {
      console.log(`Organization found:`, JSON.stringify(org.toJSON(), null, 2));
    }
  } catch (err) {
    console.error(err);
  } finally {
    process.exit();
  }
}

checkUser();

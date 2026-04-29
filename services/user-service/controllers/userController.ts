import { Op } from 'sequelize';
import bcrypt from 'bcryptjs';
const { Organization, GlobalUser } = require('../models');
import { getTenantInstance } from '../config/tenantManager';

export const getMe = (req: any, res: any) => {
  res.json({ status: 'Authenticated', username: req.username, role: req.role });
};

export const getUsers = async (req: any, res: any) => {
  try {
    const queryOptions: any = { 
      attributes: ['id', 'username', 'name', 'email', 'phone', 'role', 'status'],
      where: { is_deleted: false }
    };
    // Allow users in the Default Organization (ID 1) or those with the superadmin role to see everything
    if (req.role !== 'superadmin' && req.resolvedOrgId !== 1) {
      queryOptions.where.role = { [Op.ne]: 'superadmin' };
    }
    const users = await req.tenant.User.findAll(queryOptions);
    
    const allUsersInTenant = await req.tenant.User.findAll({ attributes: ['id', 'username'] });
    const userMap = allUsersInTenant.reduce((acc: any, u: any) => {
      acc[u.id] = u.username;
      return acc;
    }, {});
    const formatted = users.map((u: any) => {
      const userJson = u.toJSON();
      return { 
        ...userJson, 
        org_name: req.org_name || 'Organization DB', 
        org_id: req.resolvedOrgId || req.org_id,
        created_by_name: userMap[userJson.created_by] || 'System',
        updated_by_name: userMap[userJson.updated_by] || 'System'
      };
    });
    res.json(formatted);
  } catch (err: any) { res.status(500).json({ error: err.message }); }
};

// Global Pipeline for Superadmins rendering aggregate views across ALL DBs natively!
export const getAllUsersGlobal = async (req: any, res: any) => {
  try {
    const orgs = await Organization.findAll({ where: { is_deleted: false } });
    let aggregatedUsers: any[] = [];
    
    // Asynchronous resolution across the isolated DB cluster map
    await Promise.all(orgs.map(async (org: any) => {
       const tenant = await getTenantInstance(org.tenant_db_name);
        const users = await tenant.User.findAll({ 
          attributes: ['id', 'username', 'name', 'email', 'phone', 'role', 'status', 'created_by', 'updated_by', 'created_on', 'update_on'],
          where: { is_deleted: false }
        });

        const allUsersInTenant = await tenant.User.findAll({ attributes: ['id', 'username'] });
        const userMap = allUsersInTenant.reduce((acc: any, u: any) => {
          acc[u.id] = u.username;
          return acc;
        }, {});

        const formatted = users.map((u: any) => {
          const userJson = u.toJSON();
          return { 
            ...userJson, 
            org_name: org.name, 
            org_id: org.id,
            created_by_name: userMap[userJson.created_by] || 'System',
            updated_by_name: userMap[userJson.updated_by] || 'System'
          };
        });
        aggregatedUsers = aggregatedUsers.concat(formatted);
    }));
    
    res.json(aggregatedUsers);
  } catch (err: any) {
    console.error('Registration Failure:', err);
    res.status(500).json({ error: 'System integrity failure during registration: ' + err.message });
  }
};

export const createUser = async (req: any, res: any) => {
  const { username, password, name, phone, token } = req.body;
  if (!username || !password || !token) return res.status(400).json({ error: 'Data required' });

  const targetOrgId = token.split('-')[0];
  const org = await Organization.findOne({ where: { id: targetOrgId, is_deleted: false } });
  if (!org) return res.status(404).json({ error: 'Route collapse.' });

  const tenant = await getTenantInstance(org.tenant_db_name);

  try {
    const invite = await tenant.Invitation.findOne({ where: { token, status: 'pending', is_deleted: false } });
    if (!invite) return res.status(400).json({ error: 'Invalid or expired invitation token.' });

    const hashedPassword = await bcrypt.hash(password, 10);
    const result = await tenant.User.create({
      username,
      password: hashedPassword,
      name: name || null,
      email: invite.email,
      phone: phone || null,
      role: invite.role,
      created_by: invite.created_by, // Use the ID of the person who invited them
      updated_by: invite.created_by
    });

    await GlobalUser.create({ 
      username, 
      org_id: parseInt(targetOrgId),
      created_by: result.id,
      updated_by: result.id
    });
    console.log(`Global router mapped for user: ${username} to Org: ${targetOrgId}`);

    invite.status = 'used';
    await invite.save();

    res.status(201).json({ id: result.id, username });
  } catch (err: any) {
    console.error('Registration Failure:', err);
    if (err.name === 'SequelizeUniqueConstraintError') return res.status(400).json({ error: 'Username already exists globally.' });
    res.status(500).json({ error: 'System integrity failure during registration: ' + err.message });
  }
};

export const updateUserStatus = async (req: any, res: any) => {
  const { status } = req.body;
  try {
    const user = await req.tenant.User.findOne({ where: { id: req.params.id, is_deleted: false } });
    if (!user) return res.status(404).json({ error: 'User isolated outside DB context' });
    if (user.role === 'superadmin') return res.status(403).json({ error: 'Cannot update superadmin' });
    user.status = status;
    user.updated_by = req.userId;
    await user.save();
    res.json({ message: 'User status updated across DB successfully' });
  } catch (err: any) { res.status(500).json({ error: err.message }); }
};

// Bonus robust endpoint explicitly enabling user data mutations via Dashboard
export const updateUser = async (req: any, res: any) => {
  const { name, email, phone, role } = req.body;
  try {
    const user = await req.tenant.User.findOne({ where: { id: req.params.id, is_deleted: false } });
    if (!user) return res.status(404).json({ error: 'User missing from Tenant DB' });
    if (user.role === 'superadmin') return res.status(403).json({ error: 'System block protecting superadmin records' });

    // OWASP: Prevent self-privilege escalation
    if (parseInt(req.params.id) === req.userId && role && role !== user.role) {
      return res.status(403).json({ error: 'Cannot update your own role.' });
    }
    
    await user.update({ name, email, phone, role, updated_by: req.userId });
    res.json({ message: 'User details updated dynamically' });
  } catch (err: any) { res.status(500).json({ error: err.message }); }
};

export const deleteUser = async (req: any, res: any) => {
  try {
    const user = await req.tenant.User.findOne({ where: { id: req.params.id, is_deleted: false } });
    if (!user) return res.status(404).json({ error: 'User missing from Tenant DB' });
    if (user.role === 'superadmin') return res.status(403).json({ error: 'Cannot delete superadmin' });
    
    await GlobalUser.update({ is_deleted: true, updated_by: req.userId }, { where: { username: user.username } });
    await user.update({ is_deleted: true, updated_by: req.userId });
    
    res.json({ message: 'User soft-deleted successfully' });
  } catch (err: any) { res.status(500).json({ error: err.message }); }
};

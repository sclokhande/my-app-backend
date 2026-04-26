import { Op } from 'sequelize';
import bcrypt from 'bcryptjs';
const { Organization, GlobalUser } = require('../models');
import { getTenantInstance } from '../config/tenantManager';

export const getMe = (req: any, res: any) => {
  res.json({ status: 'Authenticated', username: req.username, role: req.role });
};

export const getUsers = async (req: any, res: any) => {
  try {
    const queryOptions: any = { attributes: ['id', 'username', 'name', 'email', 'phone', 'role', 'status'] };
    if (req.role !== 'superadmin') {
      queryOptions.where = { role: { [Op.ne]: 'superadmin' } };
    }
    const users = await req.tenant.User.findAll(queryOptions);
    const formatted = users.map((u: any) => ({ ...u.toJSON(), org_name: req.org_name || 'Organization DB', org_id: req.org_id }));
    res.json(formatted);
  } catch (err: any) { res.status(500).json({ error: err.message }); }
};

// Global Pipeline for Superadmins rendering aggregate views across ALL DBs natively!
export const getAllUsersGlobal = async (req: any, res: any) => {
  try {
    const orgs = await Organization.findAll();
    let aggregatedUsers: any[] = [];
    
    // Asynchronous resolution across the isolated DB cluster map
    await Promise.all(orgs.map(async (org: any) => {
       const tenant = await getTenantInstance(org.tenant_db_name);
       const users = await tenant.User.findAll({ attributes: ['id', 'username', 'name', 'email', 'phone', 'role', 'status'] });
       const formatted = users.map((u: any) => ({ ...u.toJSON(), org_name: org.name, org_id: org.id }));
       aggregatedUsers = aggregatedUsers.concat(formatted);
    }));
    
    res.json(aggregatedUsers);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
};

export const createUser = async (req: any, res: any) => {
  const { username, password, name, phone, token } = req.body;
  if (!username || !password || !token) return res.status(400).json({ error: 'Data required' });

  const targetOrgId = token.split('-')[0];
  const org = await Organization.findByPk(targetOrgId);
  if (!org) return res.status(404).json({ error: 'Route collapse.' });

  const tenant = await getTenantInstance(org.tenant_db_name);

  try {
    const invite = await tenant.Invitation.findOne({ where: { token, status: 'pending' } });
    if (!invite) return res.status(400).json({ error: 'Invalid or expired invitation token.' });

    const hashedPassword = await bcrypt.hash(password, 10);
    const result = await tenant.User.create({
      username,
      password: hashedPassword,
      name: name || null,
      email: invite.email,
      phone: phone || null,
      role: invite.role
    });

    await GlobalUser.create({ username, org_id: targetOrgId });

    invite.status = 'used';
    await invite.save();

    res.status(201).json({ id: result.id, username });
  } catch (err: any) {
    if (err.name === 'SequelizeUniqueConstraintError') return res.status(400).json({ error: 'Username internally exists.' });
    res.status(500).json({ error: err.message });
  }
};

export const updateUserStatus = async (req: any, res: any) => {
  const { status } = req.body;
  try {
    const user = await req.tenant.User.findByPk(req.params.id);
    if (!user) return res.status(404).json({ error: 'User isolated outside DB context' });
    if (user.role === 'superadmin') return res.status(403).json({ error: 'Cannot update superadmin' });
    user.status = status;
    await user.save();
    res.json({ message: 'User status updated across DB successfully' });
  } catch (err: any) { res.status(500).json({ error: err.message }); }
};

// Bonus robust endpoint explicitly enabling user data mutations via Dashboard
export const updateUser = async (req: any, res: any) => {
  const { name, email, phone, role } = req.body;
  try {
    const user = await req.tenant.User.findByPk(req.params.id);
    if (!user) return res.status(404).json({ error: 'User missing from Tenant DB' });
    if (user.role === 'superadmin') return res.status(403).json({ error: 'System block protecting superadmin records' });
    
    await user.update({ name, email, phone, role });
    res.json({ message: 'User details updated dynamically' });
  } catch (err: any) { res.status(500).json({ error: err.message }); }
};

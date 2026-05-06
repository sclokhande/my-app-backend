import { Op } from 'sequelize';
import bcrypt from 'bcryptjs';
const { Organization, GlobalUser } = require('../models');
import { getTenantInstance } from '../config/tenantManager';

import { applyQuery } from '../utils/queryHelper';

export const getMe = async (req: any, res: any) => {
  try {
    const user = await req.tenant.User.findOne({ 
      where: { id: req.userId, is_deleted: false },
      attributes: ['id', 'username', 'name', 'email', 'phone', 'role', 'status', 'avatar_url']
    });
    res.json(user);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
};

export const getUsers = async (req: any, res: any) => {
  try {
    const payload = { ...req.query, ...req.body };
    const baseWhere: any = { is_deleted: false };

    // Allow users in the Default Organization (ID 1) or those with the superadmin role to see everything
    if (req.role !== 'superadmin' && req.resolvedOrgId !== 1) {
      baseWhere.role = { [Op.ne]: 'superadmin' };
    }

    const { where, limit, offset, order } = applyQuery(req.tenant.User, payload, baseWhere);

    const { rows: users, count } = await req.tenant.User.findAndCountAll({
      attributes: ['id', 'username', 'name', 'email', 'phone', 'role', 'status', 'avatar_url'],
      where,
      limit,
      offset,
      order
    });
    
    const allUsersInTenant = await req.tenant.User.findAll({ attributes: ['id', 'username'] });
    const userMap = allUsersInTenant.reduce((acc: any, u: any) => {
      acc[u.id] = u.username;
      return acc;
    }, {});

    const formatted = users.map((u: any) => {
      const userJson = u.toJSON();
      return { 
        ...userJson, 
        org_name: req.resolvedOrgName || 'Organization DB', 
        org_id: req.resolvedOrgId || req.org_id,
        created_by_name: userMap[userJson.created_by] || 'System',
        updated_by_name: userMap[userJson.updated_by] || 'System'
      };
    });

    res.json({
      data: formatted,
      total: count,
      page: Number(payload.page) || 1,
      limit: Number(payload.limit) || 10
    });
  } catch (err: any) { 
    res.status(500).json({ error: err.message }); 
  }
};

// Global Pipeline for Superadmins rendering aggregate views across ALL DBs natively!
export const getAllUsersGlobal = async (req: any, res: any) => {
  try {
    const payload = { ...req.query, ...req.body };
    const orgs = await Organization.findAll({ where: { is_deleted: false } });
    
    if (!orgs || orgs.length === 0) {
      return res.json({
        data: [],
        total: 0,
        page: Number(payload.page) || 1,
        limit: Number(payload.limit) || 10
      });
    }

    let aggregatedUsers: any[] = [];
    let totalCount = 0;

    // We use a dummy model just to get the where/limit/offset from applyQuery
    // but we'll apply them per-tenant.
    // However, global pagination is tricky because we aggregate from multiple DBs.
    // For now, we'll fetch all matching from all DBs and then paginate in memory.
    const baseWhere = { is_deleted: false };
    
    // We fetch from a representative model (e.g., the first tenant or req.tenant if exists)
    // to get the correct 'where' clause.
    const tempTenant = await getTenantInstance(orgs[0].tenant_db_name);
    const { where } = applyQuery(tempTenant.User, payload, baseWhere);

    await Promise.all(orgs.map(async (org: any) => {
        const tenant = await getTenantInstance(org.tenant_db_name);
        const users = await tenant.User.findAll({ 
          attributes: ['id', 'username', 'name', 'email', 'phone', 'role', 'status', 'avatar_url', 'created_by', 'updated_by', 'created_on', 'update_on'],
          where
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

    // In-memory sorting and pagination for global view
    aggregatedUsers.sort((a, b) => new Date(b.created_on || 0).getTime() - new Date(a.created_on || 0).getTime());
    
    const page = Number(payload.page) || 1;
    const limit = Number(payload.limit) || 10;
    const offset = (page - 1) * limit;
    
    res.json({
      data: aggregatedUsers.slice(offset, offset + limit),
      total: aggregatedUsers.length,
      page,
      limit
    });
  } catch (err: any) {
    console.error('Global Fetch Failure:', err);
    res.status(500).json({ error: 'System integrity failure during global fetch: ' + err.message });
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
    user.updated_by = req.globalUserId;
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
    
    const updateData: any = { name, email, phone, role, updated_by: req.globalUserId };
    if (req.file) {
      updateData.avatar_url = `/uploads/avatars/${req.file.filename}`;
    }

    await user.update(updateData);
    res.json({ message: 'User details updated dynamically', avatar_url: user.avatar_url });
  } catch (err: any) { res.status(500).json({ error: err.message }); }
};

export const updateProfile = async (req: any, res: any) => {
  const { name, email, phone } = req.body;
  try {
    const user = await req.tenant.User.findOne({ where: { id: req.userId, is_deleted: false } });
    if (!user) return res.status(404).json({ error: 'User isolated' });

    const updateData: any = { name, email, phone, updated_by: req.globalUserId };
    if (req.file) {
      updateData.avatar_url = `/uploads/avatars/${req.file.filename}`;
    }

    await user.update(updateData);
    res.json({ 
      message: 'Profile updated successfully',
      avatar_url: user.avatar_url
    });
  } catch (err: any) { res.status(500).json({ error: err.message }); }
};

export const deleteUser = async (req: any, res: any) => {
  try {
    const user = await req.tenant.User.findOne({ where: { id: req.params.id, is_deleted: false } });
    if (!user) return res.status(404).json({ error: 'User missing from Tenant DB' });
    if (user.role === 'superadmin') return res.status(403).json({ error: 'Cannot delete superadmin' });
    
    await GlobalUser.update({ is_deleted: true, updated_by: req.globalUserId }, { where: { username: user.username } });
    await user.update({ is_deleted: true, updated_by: req.globalUserId });
    
    res.json({ message: 'User soft-deleted successfully' });
  } catch (err: any) { res.status(500).json({ error: err.message }); }
};

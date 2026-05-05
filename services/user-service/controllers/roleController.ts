import { Op } from 'sequelize';
const { Role, Permission } = require('../models');

export const getPermissions = async (req: any, res: any) => {
  try {
    const whereClause: any = { is_deleted: false };
    // Hide master organization-level and global permissions from standard tenant admins dynamically
    if (req.role !== 'superadmin') {
      whereClause.is_global = false;
    }
    
    const list = await Permission.findAll({ where: whereClause });
    
    const { GlobalUser } = require('../models');
    const allMasterUsers = await GlobalUser.findAll({ attributes: ['id', 'username'] });
    const userMap = allMasterUsers.reduce((acc: any, u: any) => {
      acc[u.id] = u.username;
      return acc;
    }, {});

    const formatted = list.map((p: any) => {
      const pJson = p.toJSON();
      return {
        ...pJson,
        created_by_name: userMap[pJson.created_by] || 'System',
        updated_by_name: userMap[pJson.updated_by] || 'System'
      };
    });

    res.json(formatted);
  } catch (err: any) { res.status(500).json({ error: err.message }); }
};

export const createPermission = async (req: any, res: any) => {
  const { name } = req.body;
  if (!name) return res.status(400).json({ error: 'Permission namespace required' });
  try {
    const exist = await Permission.findOne({ where: { name, is_deleted: false } });
    if (exist) return res.status(400).json({ error: 'Permission mathematically exists.' });
    
    const newPerm = await Permission.create({ 
      name,
      created_by: req.globalUserId,
      updated_by: req.globalUserId
    });
    res.status(201).json({ message: 'Global abstract permission generated securely.', permission: newPerm });
  } catch (err: any) { res.status(500).json({ error: err.message }); }
};

import { applyQuery } from '../utils/queryHelper';

export const getRoles = async (req: any, res: any) => {
  const payload = { ...req.query, ...req.body };
  let targetOrg = req.org_id;

  try {
    // Fetch global permissions from DB dynamically instead of static array
    const dbGlobalPerms = await Permission.findAll({ where: { is_global: true, is_deleted: false } });
    const globalPermNames = dbGlobalPerms.map((p: any) => p.name);
    
    const hasGlobal = req.permissions && globalPermNames.some((p: string) => req.permissions.includes(p));

    if ((req.role === 'superadmin' || hasGlobal) && payload.org_id !== undefined) {
      targetOrg = payload.org_id;
    }
    const baseWhere: any = {
      is_deleted: false,
    };

    if (parseInt(targetOrg) !== 0) {
      baseWhere[Op.or] = [
        { org_id: null }, // Global standard roles
        { org_id: targetOrg } // Custom organization scopes
      ];
    }

    // Strictly hide the superadmin role from non-superadmins
    // We also hide it if configuring a separate tenant organization (targetOrg != 1 and targetOrg != 0)
    if ((req.role !== 'superadmin' && parseInt(req.org_id) !== 1) || (parseInt(targetOrg) !== 1 && parseInt(targetOrg) !== 0)) {
      baseWhere.name = { [Op.ne]: 'superadmin' };
    }

    const { where, limit, offset, order } = applyQuery(Role, payload, baseWhere);

    const { Organization, GlobalUser } = require('../models');
    const { rows: roles, count } = await Role.findAndCountAll({
      where,
      limit,
      offset,
      order,
      distinct: true,
      include: [
        { model: Permission },
        { model: Organization, attributes: ['name'] }
      ]
    });

    const allMasterUsers = await GlobalUser.findAll({ attributes: ['id', 'username'] });
    const userMap = allMasterUsers.reduce((acc: any, u: any) => {
      acc[u.id] = u.username;
      return acc;
    }, {});

    const formatted = roles.map((r: any) => {
      const roleJson = r.toJSON();
      return {
        ...roleJson,
        org_name: roleJson.Organization ? roleJson.Organization.name : 'Global',
        created_by_name: userMap[roleJson.created_by] || 'System',
        updated_by_name: userMap[roleJson.updated_by] || 'System'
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

export const createRole = async (req: any, res: any) => {
  const { name, permissions, org_id: bodyOrgId } = req.body;
  let targetOrg = req.org_id;
  if (req.role === 'superadmin' && bodyOrgId) targetOrg = bodyOrgId;

  if (!name) return res.status(400).json({ error: 'Role name string definition required' });

  try {
    const exist = await Role.findOne({ where: { name, org_id: targetOrg, is_deleted: false } });
    if (exist) return res.status(400).json({ error: 'Role namespace intrinsically occupied in this Organization.' });

    const sysGlobal = await Role.findOne({ where: { name, org_id: null, is_deleted: false } });
    if (sysGlobal && name === 'superadmin') return res.status(400).json({ error: 'Cannot override globally reserved Node namespace: superadmin' });

    const newRole = await Role.create({ 
      name, 
      org_id: targetOrg,
      created_by: req.globalUserId,
      updated_by: req.globalUserId
    });

    if (permissions && Array.isArray(permissions)) {
      const dbPerms = await Permission.findAll({ where: { name: { [Op.in]: permissions } } });
      await newRole.addPermissions(dbPerms);
    }
    res.status(201).json({ message: 'Custom Nested Role bound natively.', role: newRole });
  } catch (err: any) { res.status(500).json({ error: err.message }); }
};

export const updateRole = async (req: any, res: any) => {
  const { name, permissions } = req.body;
  try {
    const role = await Role.findOne({ where: { id: req.params.id, is_deleted: false } });
    if (!role) return res.status(404).json({ error: 'Role abstraction absent from database or deleted' });
    
    // Protect superadmin from modification
    if (role.name === 'superadmin') {
      return res.status(403).json({ error: 'System block: Superadmin role is immutable.' });
    }

    // Allow superadmin to modify global roles (admin/user)
    if (role.org_id === null && req.role !== 'superadmin') {
      return res.status(403).json({ error: 'System block: Cannot structurally modify global master roles directly.' });
    }

    if (name) role.name = name;
    role.updated_by = req.globalUserId;
    await role.save();

    if (permissions && Array.isArray(permissions)) {
      const dbPerms = await Permission.findAll({ where: { name: { [Op.in]: permissions } } });
      await role.setPermissions(dbPerms); 
    }
    res.json({ message: 'Role configurations overwritten safely.' });
  } catch (err: any) { res.status(500).json({ error: err.message }); }
};

export const deleteRole = async (req: any, res: any) => {
  try {
    const role = await Role.findOne({ where: { id: req.params.id, is_deleted: false } });
    if (!role) return res.status(404).json({ error: 'Role extraction absent or deleted.' });

    // Protect superadmin from deletion
    if (role.name === 'superadmin') {
      return res.status(403).json({ error: 'System block: Superadmin role cannot be deleted.' });
    }

    // Allow superadmin to delete global roles (admin/user)
    if (role.org_id === null && req.role !== 'superadmin') {
      return res.status(403).json({ error: 'Cannot physically destroy global architecture roots.' });
    }

    await role.update({ is_deleted: true, updated_by: req.globalUserId });
    res.json({ message: 'Role limits soft-deleted safely from DB.' });
  } catch (err: any) { res.status(500).json({ error: err.message }); }
};

export {}; // Enforces module scope

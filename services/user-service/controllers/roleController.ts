const { Op } = require('sequelize');
const { Role, Permission } = require('../models');

export const getPermissions = async (req: any, res: any) => {
  try {
    const whereClause: any = {};
    // Hide master organization-level permissions from standard tenant admins
    if (req.role !== 'superadmin') {
      whereClause.name = { [Op.notIn]: ['create_orgs', 'update_org', 'delete_orgs', 'view_orgs'] };
    }
    
    const list = await Permission.findAll({ where: whereClause });
    res.json(list);
  } catch (err: any) { res.status(500).json({ error: err.message }); }
};

export const createPermission = async (req: any, res: any) => {
  const { name } = req.body;
  if (!name) return res.status(400).json({ error: 'Permission namespace required' });
  try {
    const exist = await Permission.findOne({ where: { name } });
    if (exist) return res.status(400).json({ error: 'Permission mathematically exists.' });
    
    const newPerm = await Permission.create({ name });
    res.status(201).json({ message: 'Global abstract permission generated securely.', permission: newPerm });
  } catch (err: any) { res.status(500).json({ error: err.message }); }
};

export const getRoles = async (req: any, res: any) => {
  let targetOrg = req.org_id;
  if (req.role === 'superadmin' && req.query.org_id) targetOrg = req.query.org_id;

  try {
    const whereClause: any = {
      [Op.or]: [
        { org_id: null }, // Global standard roles
        { org_id: targetOrg } // Custom organization scopes
      ]
    };

    // Strictly hide the superadmin role from non-superadmins
    // We also hide it if a superadmin is specifically configuring a separate tenant organization (targetOrg != 1) to prevent accidental assignment
    if (req.role !== 'superadmin' || parseInt(targetOrg) !== 1) {
      whereClause.name = { [Op.ne]: 'superadmin' };
    }

    const roles = await Role.findAll({
      where: whereClause,
      include: [Permission]
    });
    res.json(roles);
  } catch (err: any) { res.status(500).json({ error: err.message }); }
};

export const createRole = async (req: any, res: any) => {
  const { name, permissions, org_id: bodyOrgId } = req.body;
  let targetOrg = req.org_id;
  if (req.role === 'superadmin' && bodyOrgId) targetOrg = bodyOrgId;

  if (!name) return res.status(400).json({ error: 'Role name string definition required' });

  try {
    const exist = await Role.findOne({ where: { name, org_id: targetOrg } });
    if (exist) return res.status(400).json({ error: 'Role namespace intrinsically occupied in this Organization.' });

    const sysGlobal = await Role.findOne({ where: { name, org_id: null } });
    if (sysGlobal) return res.status(400).json({ error: 'Cannot override globally reserved Node namespaces (e.g. admin/superadmin)' });

    const newRole = await Role.create({ name, org_id: targetOrg });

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
    const role = await Role.findByPk(req.params.id);
    if (!role) return res.status(404).json({ error: 'Role abstraction absent from database' });
    if (role.org_id === null) return res.status(403).json({ error: 'System block: Cannot structurally modify global master roles directly.' });

    if (name) role.name = name;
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
    const role = await Role.findByPk(req.params.id);
    if (!role) return res.status(404).json({ error: 'Role extraction absent.' });
    if (role.org_id === null) return res.status(403).json({ error: 'Cannot physically destroy global architecture roots.' });

    await role.destroy();
    res.json({ message: 'Role limits shredded completely from DB.' });
  } catch (err: any) { res.status(500).json({ error: err.message }); }
};

export {}; // Enforces module scope

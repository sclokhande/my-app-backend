const { Organization } = require('../models');
import { getTenantInstance } from '../config/tenantManager';
import crypto from 'crypto';

export const getOrgs = async (req: any, res: any) => {
  const whereClause: any = { is_deleted: false };
  if (!req.permissions?.includes('view_orgs') && req.permissions?.includes('view_own_org')) {
    whereClause.id = req.org_id;
  }
  const orgs = await Organization.findAll({ where: whereClause }); 
  const { GlobalUser } = require('../models');
  const allMasterUsers = await GlobalUser.findAll({ attributes: ['id', 'username'] });
  const userMap = allMasterUsers.reduce((acc: any, u: any) => {
    acc[u.id] = u.username;
    return acc;
  }, {});

  const formatted = orgs.map((o: any) => {
    const orgJson = o.toJSON();
    return {
      ...orgJson,
      created_by_name: userMap[orgJson.created_by] || 'System',
      updated_by_name: userMap[orgJson.updated_by] || 'System'
    };
  });

  res.json(formatted);
};

export const createOrg = async (req: any, res: any) => {
  const { name, email, phone, address } = req.body;
  const tenantDbHash = `db_tenant_${crypto.randomBytes(4).toString('hex')}`;
  try {
    const org = await Organization.create({ 
      name, 
      tenant_db_name: tenantDbHash, 
      email, 
      phone, 
      address,
      primary_color: req.body.primary_color || '#4f46e5',
      primary_hover: req.body.primary_hover || '#4338ca',
      secondary_color: req.body.secondary_color || '#818cf8',
      created_by: req.userId,
      updated_by: req.userId
    });
    // This command elegantly pre-spins the massive isolated Postgres Database instantly
    await getTenantInstance(tenantDbHash);
    res.status(201).json({ id: org.id, name: org.name });
  } catch (err: any) {
    if (err.name === 'SequelizeUniqueConstraintError') return res.status(400).json({ error: 'An organization with this name already exists in the matrix.' });
    res.status(500).json({ error: err.message });
  }
};

export const updateOrg = async (req: any, res: any) => {
  const { name, email, phone, address, tenant_db_name, primary_color, primary_hover, secondary_color } = req.body;
  try {
    if (!req.permissions?.includes('update_org') && req.permissions?.includes('update_own_org')) {
      if (parseInt(req.params.id) !== parseInt(req.org_id)) {
        return res.status(403).json({ error: 'Permission denied: Cannot update other organizations.' });
      }
    }

    await Organization.update(
      { name, email, phone, address, tenant_db_name, primary_color, primary_hover, secondary_color, updated_by: req.userId }, 
      { where: { id: req.params.id } }
    );
    res.json({ message: 'Global Organization details synced' });
  } catch (err: any) { res.status(500).json({ error: err.message }); }
};

export const deleteOrg = async (req: any, res: any) => {
  try {
    if (parseInt(req.params.id) === 1) return res.status(403).json({ error: 'Cannot destroy master target' });
    const org = await Organization.findOne({ where: { id: req.params.id, is_deleted: false } });
    if (!org) return res.status(404).json({ error: 'Org mapping absent or deleted' });
    // Perform soft delete
    await org.update({ is_deleted: true, updated_by: req.userId });
    res.json({ message: 'Organization soft-deleted successfully' });
  } catch (err: any) { res.status(500).json({ error: err.message }); }
};

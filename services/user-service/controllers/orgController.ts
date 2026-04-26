const { Organization } = require('../models');
import { getTenantInstance } from '../config/tenantManager';
import crypto from 'crypto';

export const getOrgs = async (req: any, res: any) => {
  const orgs = await Organization.findAll(); 
  res.json(orgs);
};

export const createOrg = async (req: any, res: any) => {
  const { name, email, phone, address } = req.body;
  const tenantDbHash = `db_tenant_${crypto.randomBytes(4).toString('hex')}`;
  try {
    const org = await Organization.create({ name, tenant_db_name: tenantDbHash, email, phone, address });
    // This command elegantly pre-spins the massive isolated Postgres Database instantly
    await getTenantInstance(tenantDbHash);
    res.status(201).json({ id: org.id, name: org.name });
  } catch (err: any) {
    if (err.name === 'SequelizeUniqueConstraintError') return res.status(400).json({ error: 'An organization with this name already exists in the matrix.' });
    res.status(500).json({ error: err.message });
  }
};

export const updateOrg = async (req: any, res: any) => {
  const { name, email, phone, address } = req.body;
  try {
    await Organization.update({ name, email, phone, address }, { where: { id: req.params.id } });
    res.json({ message: 'Global Organization details synced' });
  } catch (err: any) { res.status(500).json({ error: err.message }); }
};

export const deleteOrg = async (req: any, res: any) => {
  try {
    if (parseInt(req.params.id) === 1) return res.status(403).json({ error: 'Cannot destroy master target' });
    const org = await Organization.findByPk(req.params.id);
    if (!org) return res.status(404).json({ error: 'Org mapping absent' });

    // In a fully scaled system, we would drop the physical database array: 
    await Organization.destroy({ where: { id: req.params.id } });
    res.json({ message: 'Organization unhooked physically from matrix' });
  } catch (err: any) { res.status(500).json({ error: err.message }); }
};

import crypto from 'crypto';
const { Organization } = require('../models');
import { getTenantInstance } from '../config/tenantManager';

export const createInvitation = async (req: any, res: any) => {
  const { email, role } = req.body;
  const hasGlobalCreate = req.permissions && req.permissions.includes('create_user');
  const targetOrgId = (req.role === 'superadmin' || hasGlobalCreate) && req.body.org_id ? req.body.org_id : req.org_id;

  try {
    const org = await Organization.findOne({ where: { id: targetOrgId, is_deleted: false } });
    if (!org) return res.status(404).json({ error: 'Organization network collapsed.' });

    const tenant = await getTenantInstance(org.tenant_db_name);
    const token = `${targetOrgId}-${crypto.randomBytes(32).toString('hex')}`;

    await tenant.Invitation.create({ 
      token, 
      email, 
      role: role || 'user',
      created_by: req.userId,
      updated_by: req.userId
    });
    res.status(201).json({ token, link: `${process.env.FRONTEND_URL || 'http://localhost:3000'}/signup?token=${token}` });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
};

export const verifyInvitation = async (req: any, res: any) => {
  try {
    const targetOrgId = req.params.token.split('-')[0];
    const org = await Organization.findOne({ where: { id: targetOrgId, is_deleted: false } });
    if (!org) return res.status(404).json({ error: 'Organization network collapsed.' });

    const tenant = await getTenantInstance(org.tenant_db_name);
    const invite = await tenant.Invitation.findOne({ where: { token: req.params.token, is_deleted: false } });

    if (!invite) return res.status(404).json({ error: 'Invitation missing inside target Database.' });
    if (invite.status !== 'pending') return res.status(400).json({ error: 'Invalid invitation status.' });

    res.json({ email: invite.email, role: invite.role, status: invite.status, org_name: org.name });
  } catch (err: any) {
     res.status(500).json({ error: err.message });
  }
};

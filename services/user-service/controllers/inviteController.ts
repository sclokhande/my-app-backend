import crypto from 'crypto';
const { Organization } = require('../models');
import { getTenantInstance } from '../config/tenantManager';

export const createInvitation = async (req: any, res: any) => {
  const { email, role } = req.body;
  const targetOrgId = req.role === 'superadmin' && req.body.org_id ? req.body.org_id : req.org_id;

  try {
    const org = await Organization.findByPk(targetOrgId);
    if (!org) return res.status(404).json({ error: 'Organization network collapsed.' });

    const tenant = await getTenantInstance(org.tenant_db_name);
    const token = `${targetOrgId}-${crypto.randomBytes(32).toString('hex')}`;

    await tenant.Invitation.create({ token, email, role: role || 'user' });
    res.status(201).json({ token, link: `${process.env.FRONTEND_URL || 'http://localhost:3000'}/signup?token=${token}` });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
};

export const verifyInvitation = async (req: any, res: any) => {
  try {
    const targetOrgId = req.params.token.split('-')[0];
    const org = await Organization.findByPk(targetOrgId);
    if (!org) return res.status(404).json({ error: 'Organization network collapsed.' });

    const tenant = await getTenantInstance(org.tenant_db_name);
    const invite = await tenant.Invitation.findOne({ where: { token: req.params.token } });

    if (!invite) return res.status(404).json({ error: 'Invitation missing inside target Database.' });
    if (invite.status !== 'pending') return res.status(400).json({ error: 'Invalid invitation status.' });

    res.json({ email: invite.email, role: invite.role, status: invite.status, org_name: org.name });
  } catch (err: any) {
     res.status(500).json({ error: err.message });
  }
};

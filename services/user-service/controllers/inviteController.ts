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
      created_by: req.globalUserId,
      updated_by: req.globalUserId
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

    const { GlobalUser, Role, Permission } = require('../models');
    const inviterGlobal = await GlobalUser.findOne({ 
      where: { id: invite.created_by, is_deleted: false },
      include: [{ model: Organization, where: { is_deleted: false } }]
    });
    
    if (!inviterGlobal) {
      return res.status(403).json({ error: 'The inviter account is no longer active or has been removed from the global system.' });
    }

    const inviterTenant = await getTenantInstance(inviterGlobal.Organization.tenant_db_name);
    const inviterUser = await inviterTenant.User.findOne({ where: { username: inviterGlobal.username, is_deleted: false } });
    
    if (!inviterUser) {
      return res.status(403).json({ error: 'The inviter user record could not be found in their home organization.' });
    }

    let hasPerm = false;
    if (inviterUser.role === 'superadmin') {
      hasPerm = true;
    } else {
      const inviterRole = await Role.findOne({
        where: { name: inviterUser.role, is_deleted: false },
        include: [{ model: Permission, where: { is_deleted: false } }]
      });
      const perms = inviterRole && inviterRole.Permissions ? inviterRole.Permissions.map((p: any) => p.name) : [];
      if (perms.includes('create_user') || perms.includes('create_org_user')) {
        hasPerm = true;
      }
    }

    if (!hasPerm) return res.status(403).json({ error: 'The user who invited you no longer has permission to create users.' });

    res.json({ email: invite.email, role: invite.role, status: invite.status, org_name: org.name });
  } catch (err: any) {
     res.status(500).json({ error: err.message });
  }
};

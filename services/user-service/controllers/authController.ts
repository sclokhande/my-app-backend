import { Op } from 'sequelize';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import crypto from 'crypto';
const { Organization, GlobalUser, Role, Permission } = require('../models');
import { getTenantInstance } from '../config/tenantManager';

const JWT_SECRET = process.env.JWT_SECRET || 'supersecretkey123';

export const login = async (req: any, res: any) => {
  const { username, password } = req.body;
  try {
    const globalRoute = await GlobalUser.findOne({ where: { username }, include: [Organization] });
    if (!globalRoute) return res.status(401).json({ error: 'Global route collapsed. User unknown.' });

    const org = globalRoute.Organization;
    const tenant = await getTenantInstance(org.tenant_db_name);
    const user = await tenant.User.findOne({ where: { username } });

    if (['suspended', 'deactive', 'deleted'].includes(user.status)) {
      return res.status(403).json({ error: `Account restriction` });
    }

    if (await bcrypt.compare(password, user.password)) {
      // Decode structural permissions dynamically from Master DB tables
      const userRoleObj = await Role.findOne({ where: { name: user.role }, include: [Permission] });
      const rolePermissions = userRoleObj ? userRoleObj.Permissions.map((p: any) => p.name) : [];

      const token = jwt.sign(
        { userId: user.id, username: user.username, role: user.role, org_id: org.id, org_name: org.name, permissions: rolePermissions },
        JWT_SECRET, { expiresIn: '5h' }
      );
      res.status(200).json({ message: 'Dynamic isolation successful!', username: user.username, role: user.role, org_name: org.name, permissions: rolePermissions, token });
    } else {
      res.status(401).json({ error: 'Invalid attempt' });
    }
  } catch (err: any) { res.status(500).json({ error: err.message }); }
};

export const forgotPassword = async (req: any, res: any) => {
  const { username } = req.body;
  try {
    const globalRoute = await GlobalUser.findOne({ where: { username }, include: [Organization] });
    if (!globalRoute) return res.status(404).json({ error: 'Global route unknown' });

    const tenant = await getTenantInstance(globalRoute.Organization.tenant_db_name);
    const user = await tenant.User.findOne({ where: { username } });

    if (user.role === 'superadmin') return res.status(403).json({ error: 'Superadmin reset not permitted blindly' });

    const token = crypto.randomBytes(32).toString('hex');
    await tenant.PasswordReset.create({ user_id: user.id, token, expires_at: new Date(Date.now() + 3600000) });
    res.json({ message: 'Reset token dispatched to tenant securely.', link: `${process.env.FRONTEND_URL || 'http://localhost:3000'}/reset-password?token=${globalRoute.org_id}-${token}` });
  } catch (err: any) { res.status(500).json({ error: err.message }); }
};

export const resetPassword = async (req: any, res: any) => {
  const { token, newPassword } = req.body;
  try {
    const targetOrgId = token.split('-')[0];
    const rawToken = token.split('-').slice(1).join('-');

    const org = await Organization.findByPk(targetOrgId);
    const tenant = await getTenantInstance(org.tenant_db_name);

    const reset = await tenant.PasswordReset.findOne({ where: { token: rawToken, used: false, expires_at: { [Op.gt]: new Date() } } });
    if (!reset) return res.status(400).json({ error: 'Token voided.' });

    const pswd = await bcrypt.hash(newPassword, 10);
    await tenant.User.update({ password: pswd }, { where: { id: reset.user_id } });
    reset.used = true; await reset.save();
    res.json({ message: 'Dynamic isolation updated.' });
  } catch (err: any) { res.status(500).json({ error: err.message }); }
};

export const verifyResetToken = async (req: any, res: any) => {
  try {
    const targetOrgId = req.params.token.split('-')[0];
    const rawToken = req.params.token.split('-').slice(1).join('-');

    const org = await Organization.findByPk(targetOrgId);
    const tenant = await getTenantInstance(org.tenant_db_name);

    const reset = await tenant.PasswordReset.findOne({ where: { token: rawToken, used: false, expires_at: { [Op.gt]: new Date() } } });
    if (!reset) return res.status(400).json({ error: 'Token voided.' });
    res.json({ message: 'Token Validated Securely' });
  } catch (err: any) { res.status(500).json({ error: err.message }); }
};

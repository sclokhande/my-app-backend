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
    const globalRoute = await GlobalUser.findOne({ 
      where: { username, is_deleted: false }, 
      include: [{ model: Organization, where: { is_deleted: false } }] 
    });
    if (!globalRoute) {
      console.warn(`Login attempt for unknown global user: ${username}`);
      return res.status(401).json({ error: 'Global route collapsed. User unknown.' });
    }

    const org = globalRoute.Organization;
    const tenant = await getTenantInstance(org.tenant_db_name);
    const user = await tenant.User.findOne({ where: { username, is_deleted: false } });

    // Lockout Check
    if (user.lock_until && new Date() < new Date(user.lock_until)) {
      return res.status(403).json({ error: `Account locked. Please try again after ${new Date(user.lock_until).toLocaleTimeString()}.` });
    }

    if (['suspended', 'deactive', 'deleted'].includes(user.status)) {
      return res.status(403).json({ error: `Account restriction` });
    }

    if (await bcrypt.compare(password, user.password)) {
      // Reset attempts on success
      await user.update({ login_attempts: 0, lock_until: null });
      
      // Decode structural permissions dynamically from Master DB tables
      const userRoleObj = await Role.findOne({ 
        where: { name: user.role, is_deleted: false }, 
        include: [{ model: Permission, where: { is_deleted: false } }] 
      });
      const rolePermissions = userRoleObj ? userRoleObj.Permissions.map((p: any) => p.name) : [];

      const token = jwt.sign(
        { 
          userId: user.id, 
          globalUserId: globalRoute.id,
          username: user.username, 
          role: user.role, 
          org_id: org.id, 
          org_name: org.name, 
          permissions: rolePermissions 
        },
        JWT_SECRET, { expiresIn: '1h' }
      );
      res.status(200).json({ 
        message: 'Dynamic isolation successful!', 
        userId: user.id,
        orgId: org.id,
        username: user.username, 
        role: user.role, 
        org_name: org.name,
        primary_color: org.primary_color,
        primary_hover: org.primary_hover,
        secondary_color: org.secondary_color,
        logo_url: org.logo_url,
        avatar_url: user.avatar_url,
        permissions: rolePermissions, 
        token 
      });
    } else {
      // Increment attempts on failure
      const attempts = (user.login_attempts || 0) + 1;
      let lockUntil = null;
      if (attempts >= 5) {
        lockUntil = new Date(Date.now() + 15 * 60 * 1000); // 15 minute lock
      }
      await user.update({ login_attempts: attempts, lock_until: lockUntil });
      
      res.status(401).json({ error: attempts >= 5 ? 'Account locked due to multiple failed attempts.' : 'Invalid attempt' });
    }
  } catch (err: any) { res.status(500).json({ error: err.message }); }
};

export const forgotPassword = async (req: any, res: any) => {
  const { username } = req.body;
  try {
    const globalRoute = await GlobalUser.findOne({ 
      where: { username, is_deleted: false }, 
      include: [{ model: Organization, where: { is_deleted: false } }] 
    });
    if (!globalRoute) return res.status(404).json({ error: 'Global route unknown' });

    const tenant = await getTenantInstance(globalRoute.Organization.tenant_db_name);
    const user = await tenant.User.findOne({ where: { username, is_deleted: false } });

    if (user.role === 'superadmin') return res.status(403).json({ error: 'Superadmin reset not permitted blindly' });

    const token = crypto.randomBytes(32).toString('hex');
    await tenant.PasswordReset.create({ 
      user_id: user.id, 
      token, 
      expires_at: new Date(Date.now() + 3600000),
      created_by: user.id,
      updated_by: user.id
    });
    res.json({ message: 'Reset token dispatched to tenant securely.', link: `${process.env.FRONTEND_URL || 'http://localhost:3000'}/reset-password?token=${globalRoute.org_id}-${token}` });
  } catch (err: any) { res.status(500).json({ error: err.message }); }
};

export const resetPassword = async (req: any, res: any) => {
  const { token, newPassword } = req.body;
  try {
    const targetOrgId = token.split('-')[0];
    const rawToken = token.split('-').slice(1).join('-');

    const org = await Organization.findOne({ where: { id: targetOrgId, is_deleted: false } });
    const tenant = await getTenantInstance(org.tenant_db_name);

    const reset = await tenant.PasswordReset.findOne({ where: { token: rawToken, used: false, expires_at: { [Op.gt]: new Date() }, is_deleted: false } });
    if (!reset) return res.status(400).json({ error: 'Token voided.' });

    const pswd = await bcrypt.hash(newPassword, 10);
    await tenant.User.update({ password: pswd, updated_by: reset.user_id }, { where: { id: reset.user_id } });
    reset.used = true; 
    reset.updated_by = reset.user_id;
    await reset.save();
    res.json({ message: 'Dynamic isolation updated.' });
  } catch (err: any) { res.status(500).json({ error: err.message }); }
};

export const verifyResetToken = async (req: any, res: any) => {
  try {
    const targetOrgId = req.params.token.split('-')[0];
    const rawToken = req.params.token.split('-').slice(1).join('-');

    const org = await Organization.findOne({ where: { id: targetOrgId, is_deleted: false } });
    const tenant = await getTenantInstance(org.tenant_db_name);

    const reset = await tenant.PasswordReset.findOne({ where: { token: rawToken, used: false, expires_at: { [Op.gt]: new Date() }, is_deleted: false } });
    if (!reset) return res.status(400).json({ error: 'Token voided.' });
    res.json({ message: 'Token Validated Securely' });
  } catch (err: any) { res.status(500).json({ error: err.message }); }
};

export const refreshToken = async (req: any, res: any) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'No token provided' });
  }

  const token = authHeader.split(' ')[1];
  try {
    const decoded: any = jwt.verify(token, JWT_SECRET);
    
    // Issue a new token with same payload but new expiry
    const newToken = jwt.sign(
      { 
        userId: decoded.userId, 
        username: decoded.username, 
        role: decoded.role, 
        org_id: decoded.org_id, 
        org_name: decoded.org_name, 
        permissions: decoded.permissions 
      },
      JWT_SECRET, { expiresIn: '1h' }
    );

    res.json({ token: newToken });
  } catch (err: any) {
    res.status(401).json({ error: 'Invalid or expired token' });
  }
};

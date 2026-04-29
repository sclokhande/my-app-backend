const { Organization } = require('../models');
import { getTenantInstance } from '../config/tenantManager';

// --- MULTI-TENANT ISOLATION RESOLVER ---
// This extremely powerful middleware intercepts the incoming packet, traces the origin Organization ID, 
// seamlessly connects to their dedicated database array sequentially, and injects pure ORM models.
const tenantResolver = async (req, res, next) => {
  try {
    let targetOrgId = req.org_id;

    // The Master Superadmin or a user with Global permissions can dynamically teleport their connection to manage other databases!
    const globalPerms = [
      'view_user', 'create_user', 'update_user', 'delete_user', 
      'create_role', 'update_role', 'delete_role', 'view_role', 
      'create_permission', 'update_permission', 'view_permission',
      'view_orgs', 'create_orgs', 'update_org', 'delete_orgs'
    ];
    const hasGlobal = req.permissions && globalPerms.some(p => req.permissions.includes(p));

    if (req.role === 'superadmin' || hasGlobal) {
      targetOrgId = req.body?.org_id || req.query?.org_id || req.params?.org_id || req.org_id;
    }

    if (!targetOrgId) {
      return res.status(400).json({ error: 'Cross-Tenant Violation: Organization DB ID missing.' });
    }

    const org = await Organization.findOne({ where: { id: targetOrgId, is_deleted: false } });
    if (!org) return res.status(404).json({ error: 'Organization routing logic not found in Master DB or is deleted' });

    req.tenant = await getTenantInstance(org.tenant_db_name);
    req.resolvedOrgId = org.id;
    next();
  } catch (err) {
    res.status(500).json({ error: 'Tenant pipeline collapse: ' + err.message });
  }
};

export default tenantResolver;

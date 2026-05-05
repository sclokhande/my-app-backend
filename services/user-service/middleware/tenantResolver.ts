const { Organization, Permission } = require('../models');
import { getTenantInstance } from '../config/tenantManager';

// --- MULTI-TENANT ISOLATION RESOLVER ---
const tenantResolver = async (req, res, next) => {
  try {
    let targetOrgId = req.org_id;

    // Fetch global permissions from DB dynamically instead of static array
    const dbGlobalPerms = await Permission.findAll({ where: { is_global: true, is_deleted: false } });
    const globalPermNames = dbGlobalPerms.map((p: any) => p.name);
    
    const hasGlobal = req.permissions && globalPermNames.some(p => req.permissions.includes(p));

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
    req.resolvedOrgName = org.name;
    next();
  } catch (err) {
    res.status(500).json({ error: 'Tenant pipeline collapse: ' + err.message });
  }
};

export default tenantResolver;

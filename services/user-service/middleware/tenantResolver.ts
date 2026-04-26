const { Organization } = require('../models');
import { getTenantInstance } from '../config/tenantManager';

// --- MULTI-TENANT ISOLATION RESOLVER ---
// This extremely powerful middleware intercepts the incoming packet, traces the origin Organization ID, 
// seamlessly connects to their dedicated database array sequentially, and injects pure ORM models.
const tenantResolver = async (req, res, next) => {
  try {
    let targetOrgId = req.org_id;

    // The Master Superadmin can dynamically teleport their connection to manage other databases!
    if (req.role === 'superadmin') {
      targetOrgId = req.body?.org_id || req.query?.org_id || req.params?.org_id || req.org_id;
    }

    if (!targetOrgId) {
      return res.status(400).json({ error: 'Cross-Tenant Violation: Organization DB ID missing.' });
    }

    const org = await Organization.findByPk(targetOrgId);
    if (!org) return res.status(404).json({ error: 'Organization routing logic not found in Master DB' });

    req.tenant = await getTenantInstance(org.tenant_db_name);
    next();
  } catch (err) {
    res.status(500).json({ error: 'Tenant pipeline collapse: ' + err.message });
  }
};

export default tenantResolver;

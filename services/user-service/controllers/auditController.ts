import { Op } from 'sequelize';
const { AuditLog: MasterAuditLog, Organization } = require('../models');
import { getTenantInstance } from '../config/tenantManager';

export const getAuditLogs = async (req: any, res: any) => {
  try {
    const { org_id, username, method, status_code, start_date, end_date, search } = req.query;
    
    let targetOrgId = req.role === 'superadmin' ? (org_id || '0') : req.org_id;

    const where: any = { is_deleted: false };
    if (username) where.username = { [Op.iLike]: `%${username}%` };
    if (method) where.method = method;
    if (status_code) where.status_code = status_code;
    
    if (start_date || end_date) {
      where.created_at = {};
      if (start_date) where.created_at[Op.gte] = new Date(start_date);
      if (end_date) where.created_at[Op.lte] = new Date(end_date);
    }

    if (search) {
      where[Op.or] = [
        { action: { [Op.iLike]: `%${search}%` } },
        { endpoint: { [Op.iLike]: `%${search}%` } },
        { username: { [Op.iLike]: `%${search}%` } }
      ];
    }

    let allLogs: any[] = [];

    if (targetOrgId === '0') {
      // Global Aggregate: Fetch from Master AND all Tenant DBs
      const masterLogs = await MasterAuditLog.findAll({ where, order: [['created_at', 'DESC']], limit: 100 });
      allLogs = masterLogs.map((l: any) => ({ ...l.toJSON(), org_name: 'Global/System' }));

      const orgs = await Organization.findAll({ where: { is_deleted: false } });
      for (const org of orgs) {
        const tenant = await getTenantInstance(org.tenant_db_name);
        const tenantLogs = await tenant.AuditLog.findAll({ where, order: [['created_at', 'DESC']], limit: 100 });
        allLogs = allLogs.concat(tenantLogs.map((l: any) => ({ ...l.toJSON(), org_name: org.name })));
      }
      
      // Sort by timestamp
      allLogs.sort((a, b) => new Date(b.createdAt || b.created_at).getTime() - new Date(a.createdAt || a.created_at).getTime());
    } else {
      // Single Org View
      const org = await Organization.findOne({ where: { id: targetOrgId, is_deleted: false } });
      if (org) {
        const tenant = await getTenantInstance(org.tenant_db_name);
        const logs = await tenant.AuditLog.findAll({ where, order: [['created_at', 'DESC']], limit: 500 });
        allLogs = logs.map((l: any) => ({ ...l.toJSON(), org_name: org.name }));
      } else {
        // Check Master DB for this org_id if not found in tenants (unlikely but safe)
        const logs = await MasterAuditLog.findAll({ where: { ...where, org_id: targetOrgId }, order: [['created_at', 'DESC']], limit: 500 });
        allLogs = logs.map((l: any) => ({ ...l.toJSON(), org_name: 'Unknown/System' }));
      }
    }

    res.json(allLogs.slice(0, 500)); // Return top 500
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
};

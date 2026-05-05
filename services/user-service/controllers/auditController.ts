import { Op } from 'sequelize';
const { AuditLog: MasterAuditLog, Organization } = require('../models');
import { getTenantInstance } from '../config/tenantManager';

import { applyQuery } from '../utils/queryHelper';

export const getAuditLogs = async (req: any, res: any) => {
  try {
    const payload = { ...req.query, ...req.body };
    const { org_id } = payload;
    
    let targetOrgId = req.role === 'superadmin' ? (org_id || '0') : req.org_id;

    const baseWhere: any = { is_deleted: false };
    
    // We'll use applyQuery on MasterAuditLog to get the where/limit/offset/order
    // Note: applyQuery might need to be called per-tenant too, but let's generalize.
    const { where, limit, offset, order } = applyQuery(MasterAuditLog, payload, baseWhere);

    let allLogs: any[] = [];
    let totalCount = 0;

    if (targetOrgId === '0') {
      // Global Aggregate
      const masterLogs = await MasterAuditLog.findAll({ where, order, limit, offset });
      allLogs = masterLogs.map((l: any) => ({ ...l.toJSON(), org_name: 'Global/System' }));
      totalCount += await MasterAuditLog.count({ where });

      const orgs = await Organization.findAll({ where: { is_deleted: false } });
      for (const org of orgs) {
        const tenant = await getTenantInstance(org.tenant_db_name);
        const tenantLogs = await tenant.AuditLog.findAll({ where, order, limit, offset });
        allLogs = allLogs.concat(tenantLogs.map((l: any) => ({ ...l.toJSON(), org_name: org.name })));
        totalCount += await tenant.AuditLog.count({ where });
      }
      
      // Re-sort and re-limit since we aggregated from multiple DBs
      allLogs.sort((a, b) => new Date(b.createdAt || b.created_at).getTime() - new Date(a.createdAt || a.created_at).getTime());
      allLogs = allLogs.slice(0, limit);
    } else {
      // Single Org View
      const org = await Organization.findOne({ where: { id: targetOrgId, is_deleted: false } });
      if (org) {
        const tenant = await getTenantInstance(org.tenant_db_name);
        const { rows, count } = await tenant.AuditLog.findAndCountAll({ where, order, limit, offset });
        allLogs = rows.map((l: any) => ({ ...l.toJSON(), org_name: org.name }));
        totalCount = count;
      } else {
        const { rows, count } = await MasterAuditLog.findAndCountAll({ where: { ...where, org_id: targetOrgId }, order, limit, offset });
        allLogs = rows.map((l: any) => ({ ...l.toJSON(), org_name: 'Unknown/System' }));
        totalCount = count;
      }
    }

    res.json({
      data: allLogs,
      total: totalCount,
      page: Number(payload.page) || 1,
      limit: Number(payload.limit) || 10
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
};

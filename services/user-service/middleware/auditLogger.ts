const { AuditLog: MasterAuditLog, Organization } = require('../models');
import { getTenantInstance } from '../config/tenantManager';

export const auditLogger = async (req: any, res: any, next: any) => {
  const start = Date.now();
  console.log(`[AUDIT] Intercepting: ${req.method} ${req.url}`);

  // Store original end method
  const originalEnd = res.end;

  res.end = async function (chunk: any, encoding: any) {
    const duration = Date.now() - start;
    
    // Call original end
    res.end = originalEnd;
    res.end(chunk, encoding);

    let responseBody: any = {};
    if (chunk) {
      try {
        responseBody = JSON.parse(chunk.toString());
      } catch (e) {
        // Not JSON, ignore
      }
    }

    // Extract user info
    const userId = req.user?.userId || responseBody?.userId || responseBody?.user?.id || responseBody?.id || null;
    const username = req.user?.username || req.body?.username || responseBody?.username || responseBody?.user?.username || null;
    const orgId = req.user?.org_id || req.body?.org_id || responseBody?.orgId || responseBody?.org_id || null;

    // Filter sensitive fields
    const requestData: any = {
      body: { ...req.body },
      query: { ...req.query }
    };
    
    // Add params only if there are any
    if (req.params && Object.keys(req.params).length > 0) {
      requestData.params = { ...req.params };
    }

    const sensitiveFields = ['password', 'token', 'newPassword', 'oldPassword'];
    sensitiveFields.forEach(field => {
      if (requestData.body[field]) requestData.body[field] = '********';
      if (requestData.query[field]) requestData.query[field] = '********';
    });

    const isPayloadEmpty = Object.keys(requestData.body).length === 0 && Object.keys(requestData.query).length === 0 && !requestData.params;

    let rawIp = req.headers['x-forwarded-for'] || req.ip || req.connection.remoteAddress;
    let ipAddress = Array.isArray(rawIp) ? rawIp[0] : rawIp;
    if (typeof ipAddress === 'string') {
      ipAddress = ipAddress.split(',')[0].trim();
      if (ipAddress === '::1') {
        ipAddress = '127.0.0.1';
      } else if (ipAddress.startsWith('::ffff:')) {
        ipAddress = ipAddress.replace('::ffff:', '');
      }
    }

    const auditData = {
      user_id: userId,
      username: username,
      action: `${req.method} ${req.originalUrl}`,
      method: req.method,
      endpoint: req.originalUrl,
      status_code: res.statusCode,
      ip_address: ipAddress || null,
      payload: isPayloadEmpty ? null : requestData,
      response_time: duration
    };

    try {
      if (orgId) {
        const org = await Organization.findOne({ where: { id: orgId, is_deleted: false } });
        if (org) {
          const tenant = await getTenantInstance(org.tenant_db_name);
          await tenant.AuditLog.create(auditData);
          return;
        }
      }
      // Fallback to Master DB if no org context (e.g. system errors, failed login with no org info)
      await MasterAuditLog.create({ ...auditData, org_id: orgId });
    } catch (err) {
      console.error('Audit Log Error:', err);
    }
  };

  next();
};

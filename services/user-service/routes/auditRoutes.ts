import express from 'express';
const router = express.Router();
import * as auditController from '../controllers/auditController';
import { verifyToken, verifyPermission } from '../middleware/auth';

/**
 * @openapi
 * tags:
 *   name: Audit
 *   description: System activity logs and monitoring
 */

/**
 * @openapi
 * /audit:
 *   get:
 *     summary: Retrieve system audit logs with multi-tenant filtering
 *     tags: [Audit]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: org_id
 *         schema: { type: integer }
 *       - in: query
 *         name: username
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Audit logs retrieved
 */
router.get('/', verifyToken, verifyPermission(['view_audit_logs']), auditController.getAuditLogs);
router.post('/list', verifyToken, verifyPermission(['view_audit_logs']), auditController.getAuditLogs);

export default router;

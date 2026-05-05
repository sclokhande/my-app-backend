import express from 'express';
const router = express.Router();
import * as roleController from '../controllers/roleController';
import { verifyToken, verifyPermission } from '../middleware/auth';

/**
 * @openapi
 * tags:
 *   name: Roles
 *   description: Multi-tenant role and permission management
 */

/**
 * @openapi
 * /roles/permissions:
 *   get:
 *     summary: Get all available system permissions
 *     tags: [Roles]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: List of permissions retrieved
 */
router.get('/permissions', verifyToken, verifyPermission(['view_permission', 'create_role', 'update_role']), roleController.getPermissions);
router.post('/permissions', verifyToken, verifyPermission(['create_permission']), roleController.createPermission);

/**
 * @openapi
 * /roles:
 *   get:
 *     summary: Get all roles for the current organization or system-wide
 *     tags: [Roles]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: org_id
 *         schema:
 *           type: integer
 *         description: Filter by specific Organization ID (Superadmin only)
 *     responses:
 *       200:
 *         description: Roles retrieved successfully
 */
router.get('/', verifyToken, verifyPermission(['view_role', 'update_user', 'update_org_user', 'create_user', 'create_org_user']), roleController.getRoles);
router.post('/list', verifyToken, verifyPermission(['view_role', 'update_user', 'update_org_user', 'create_user', 'create_org_user']), roleController.getRoles);
router.get('/all', verifyToken, verifyPermission(['view_role']), roleController.getRoles); // Extra redundancy for UI aggregate views
router.post('/all', verifyToken, verifyPermission(['view_role']), roleController.getRoles);
router.post('/', verifyToken, verifyPermission(['create_role']), roleController.createRole);
router.put('/:id', verifyToken, verifyPermission(['update_role']), roleController.updateRole);
router.delete('/:id', verifyToken, verifyPermission(['delete_role']), roleController.deleteRole);

export default router;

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
router.get('/permissions', verifyToken, roleController.getPermissions);
router.post('/permissions', verifyToken, roleController.createPermission);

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
router.get('/', verifyToken, roleController.getRoles);
router.get('/all', verifyToken, roleController.getRoles); // Extra redundancy for UI aggregate views
router.post('/', verifyToken, verifyPermission('create_user'), roleController.createRole);
router.put('/:id', verifyToken, verifyPermission('update_user'), roleController.updateRole);
router.delete('/:id', verifyToken, verifyPermission('delete_user'), roleController.deleteRole);

export default router;

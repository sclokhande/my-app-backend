import express from 'express';
const router = express.Router();
import * as userController from '../controllers/userController';
import { verifyToken, verifyPermission } from '../middleware/auth';
import tenantResolver from '../middleware/tenantResolver';
import { upload } from '../utils/upload';

/**
 * @openapi
 * tags:
 *   name: Users
 *   description: Global and Tenant-level user management
 */

/**
 * @openapi
 * /users/me:
 *   get:
 *     summary: Retrieve session identity
 *     tags: [Users]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Current user identity
 */
router.get('/me', verifyToken, tenantResolver, userController.getMe);

/**
 * @openapi
 * /users/profile:
 *   put:
 *     summary: Update current user profile
 *     tags: [Users]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Profile updated
 */
router.put('/profile', verifyToken, tenantResolver, upload.single('avatar'), userController.updateProfile);

/**
 * @openapi
 * /users/all:
 *   get:
 *     summary: Aggregate view of all users across all tenant databases
 *     tags: [Users]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Global user cluster retrieved
 */
router.get('/all', verifyToken, verifyPermission(['view_user']), userController.getAllUsersGlobal);
router.post('/all', verifyToken, verifyPermission(['view_user']), userController.getAllUsersGlobal);

/**
 * @openapi
 * /users:
 *   get:
 *     summary: Get users for a specific tenant
 *     tags: [Users]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: org_id
 *         schema: { type: integer }
 *         description: Cross-tenant teleport ID (Superadmin only)
 *     responses:
 *       200:
 *         description: Tenant users list
 */
router.get('/', verifyToken, verifyPermission(['view_user', 'view_org_user', 'update_user', 'update_org_user', 'delete_user', 'delete_org_user']), tenantResolver, userController.getUsers);
router.post('/list', verifyToken, verifyPermission(['view_user', 'view_org_user', 'update_user', 'update_org_user', 'delete_user', 'delete_org_user']), tenantResolver, userController.getUsers);

/**
 * @openapi
 * /users:
 *   post:
 *     summary: Public registration via invite token
 *     tags: [Users]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [username, password, token]
 *             properties:
 *               username: { type: string }
 *               password: { type: string }
 *               name: { type: string }
 *               phone: { type: string }
 *               token: { type: string }
 *     responses:
 *       201:
 *         description: User onboarded to tenant DB
 */
router.post('/', userController.createUser);

/**
 * @openapi
 * /users/{id}/status:
 *   put:
 *     summary: Suspend or activate a tenant user
 *     tags: [Users]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: integer }
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [status]
 *             properties:
 *               status: { type: string, enum: [active, suspended, deactive, deleted] }
 *               org_id: { type: integer }
 *     responses:
 *       200:
 *         description: Status updated
 */
router.put('/:id/status', verifyToken, verifyPermission('active_user'), tenantResolver, userController.updateUserStatus);

/**
 * @openapi
 * /users/{id}:
 *   put:
 *     summary: Update tenant user profile
 *     tags: [Users]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: integer }
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               name: { type: string }
 *               email: { type: string }
 *               phone: { type: string }
 *               role: { type: string }
 *               org_id: { type: integer }
 *     responses:
 *       200:
 *         description: Profile updated
 */
router.put('/:id', verifyToken, verifyPermission(['update_user', 'update_org_user']), upload.single('avatar'), tenantResolver, userController.updateUser);

/**
 * @openapi
 * /users/{id}:
 *   delete:
 *     summary: Delete a tenant user
 *     tags: [Users]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: integer }
 *     responses:
 *       200:
 *         description: User deleted
 */
router.delete('/:id', verifyToken, verifyPermission(['delete_user', 'delete_org_user']), tenantResolver, userController.deleteUser);

export default router;

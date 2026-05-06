import express from 'express';
const router = express.Router();
import * as orgController from '../controllers/orgController';
import { verifyToken, verifyPermission } from '../middleware/auth';
import { upload } from '../utils/upload';

/**
 * @openapi
 * tags:
 *   name: Organizations
 *   description: Tenant orchestration and management
 */

/**
 * @openapi
 * /orgs:
 *   get:
 *     summary: List all organizations in the master matrix
 *     tags: [Organizations]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: List of organizations retrieved
 */
router.get('/', verifyToken, verifyPermission(['view_orgs', 'view_own_org']), orgController.getOrgs);
router.post('/list', verifyToken, verifyPermission(['view_orgs', 'view_own_org']), orgController.getOrgs);

/**
 * @openapi
 * /orgs:
 *   post:
 *     summary: Spin up a new isolated tenant organization
 *     tags: [Organizations]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             required: [name]
 *             properties:
 *               name: { type: string }
 *               email: { type: string }
 *               phone: { type: string }
 *               address: { type: string }
 *               logo: { type: string, format: binary }
 *     responses:
 *       201:
 *         description: Organization created and DB schema initialized
 */
router.post('/', verifyToken, verifyPermission('create_orgs'), upload.single('logo'), orgController.createOrg);

/**
 * @openapi
 * /orgs/{id}:
 *   put:
 *     summary: Update organization metadata
 *     tags: [Organizations]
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
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             properties:
 *               name: { type: string }
 *               email: { type: string }
 *               phone: { type: string }
 *               address: { type: string }
 *               logo: { type: string, format: binary }
 *     responses:
 *       200:
 *         description: Metadata updated
 */
router.put('/:id', verifyToken, verifyPermission(['update_org', 'update_own_org']), upload.single('logo'), orgController.updateOrg);

/**
 * @openapi
 * /orgs/{id}:
 *   delete:
 *     summary: Unhook organization from the system
 *     tags: [Organizations]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: integer }
 *     responses:
 *       200:
 *         description: Organization record destroyed
 */
router.delete('/:id', verifyToken, verifyPermission('delete_orgs'), orgController.deleteOrg);

export default router;

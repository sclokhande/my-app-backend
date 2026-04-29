import express from 'express';
const router = express.Router();
import * as inviteController from '../controllers/inviteController';
import { verifyToken, verifyPermission } from '../middleware/auth';

/**
 * @openapi
 * tags:
 *   name: Invitations
 *   description: User onboarding and invitation tokens
 */

/**
 * @openapi
 * /users/invitations:
 *   post:
 *     summary: Generate a secure invitation token for a new user
 *     tags: [Invitations]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [email]
 *             properties:
 *               email: { type: string }
 *               role: { type: string }
 *               org_id: { type: integer }
 *     responses:
 *       201:
 *         description: Invitation created and link generated
 */
router.post('/invitations', verifyToken, verifyPermission(['create_user', 'create_org_user']), inviteController.createInvitation);

/**
 * @openapi
 * /users/public/invitations/{token}:
 *   get:
 *     summary: Publicly verify an invitation token before signup
 *     tags: [Invitations]
 *     parameters:
 *       - in: path
 *         name: token
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Invitation validated
 *       404:
 *         description: Invalid token
 */
router.get('/public/invitations/:token', inviteController.verifyInvitation);

export default router;

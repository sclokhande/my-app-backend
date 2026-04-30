import express from 'express';
const router = express.Router();
import * as authController from '../controllers/authController';

/**
 * @openapi
 * tags:
 *   name: Auth
 *   description: System access and authentication
 */

/**
 * @openapi
 * /auth/login:
 *   post:
 *     summary: Authenticate a user and receive a JWT
 *     tags: [Auth]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [username, password]
 *             properties:
 *               username: { type: string }
 *               password: { type: string }
 *     responses:
 *       200:
 *         description: Login successful
 *       401:
 *         description: Unauthorized
 */
router.post('/login', authController.login);
router.post('/forgot-password', authController.forgotPassword);
router.post('/reset-password', authController.resetPassword);
router.get('/reset-password/:token', authController.verifyResetToken);
router.get('/refresh-token', authController.refreshToken);

export default router;

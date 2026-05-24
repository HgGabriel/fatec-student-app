/**
 * Notification Routes
 *
 * Endpoints for managing push notification tokens.
 * All routes require JWT authentication.
 *
 * @module routes/notificationRoutes
 */

const express = require('express');
const router = express.Router();
const authMiddleware = require('../middlewares/auth');
const notificationController = require('../controllers/notificationController');

/**
 * POST /api/notifications/register
 * Registers or updates a push notification token for the authenticated user.
 * Idempotent: same token is updated instead of duplicated.
 *
 * Body:
 * - expoPushToken (required): string, Expo push token format
 * - deviceId (optional): string, device identifier
 *
 * Returns: { message, token: { id, expoPushToken, deviceId } }
 */
router.post('/register', authMiddleware, notificationController.registerToken);

/**
 * DELETE /api/notifications/register/:tokenId
 * Deletes a specific push notification token.
 * Called during logout to unregister the device.
 *
 * Params:
 * - tokenId: MongoDB ObjectId of the notification token
 *
 * Returns: { message }
 */
router.delete('/register/:tokenId', authMiddleware, notificationController.deleteToken);

module.exports = router;

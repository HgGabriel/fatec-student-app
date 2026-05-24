/**
 * Message Routes
 *
 * Endpoints for 1:1 student-teacher messaging within subject context.
 * All routes require JWT authentication.
 *
 * @module routes/messageRoutes
 */

const express = require('express');
const router = express.Router();
const authMiddleware = require('../middlewares/auth');
const messageController = require('../controllers/messageController');

/**
 * GET /api/messages
 * Retrieves the message thread between authenticated user and another user for a subject.
 *
 * Query params:
 * - withUser (required): User ID to fetch thread with
 * - subject (required): Subject ID for thread context
 *
 * Returns: { thread: Message[] }
 */
router.get('/', authMiddleware, messageController.getThread);

/**
 * POST /api/messages
 * Creates a new message from authenticated user to recipient.
 * Automatically sends push notification to recipient.
 *
 * Body:
 * - recipient (required): User ID of message recipient
 * - subject (required): Subject ID for context
 * - content (required): Message content (max 2000 chars)
 *
 * Returns: { message, data: Message }
 */
router.post('/', authMiddleware, messageController.createMessage);

/**
 * PATCH /api/messages/:id/read
 * Marks a message as read by setting readAt timestamp.
 *
 * Params:
 * - id: MongoDB ObjectId of the message
 *
 * Returns: { message, data: Message }
 */
router.patch('/:id/read', authMiddleware, messageController.markAsRead);

module.exports = router;

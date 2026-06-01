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
const rateLimit = require('express-rate-limit');
const authMiddleware = require('../middlewares/auth');
const messageController = require('../controllers/messageController');

// S7: Rate limiting for message creation — 30 requests per minute per user
const messageRateLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  max: 30,
  keyGenerator: (req) => req.user.id,
  message: {
    message: 'Limite de mensagens atingido. Tente novamente em 1 minuto.',
  },
  standardHeaders: true,
  legacyHeaders: false,
});

/**
 * GET /api/messages/threads
 * Lists all conversation threads for the authenticated user.
 * Returns threads grouped by (counterparty, subject) with last message and unread count.
 *
 * Returns: { threads: Thread[] }
 */
router.get('/threads', authMiddleware, messageController.getThreads);

/**
 * GET /api/messages/conversations
 * Lists conversation entries for the authenticated student, pre-loading ALL teachers
 * derived from enrolled subjects — even when no message has been exchanged yet.
 * Existing message metadata (last message, unread count) is merged in.
 *
 * Returns: { conversations: Conversation[] }
 */
router.get('/conversations', authMiddleware, messageController.getConversations);

/**
 * GET /api/messages
 * Retrieves the message thread between authenticated user and another user for a subject.
 *
 * Query params:
 * - withUser (required): User ID to fetch thread with
 * - subject (required): Subject ID for thread context
 * - limit (optional): Max messages to return (default 50, max 100)
 * - before (optional): ISO date cursor for pagination
 *
 * Returns: { thread: Message[], hasMore: boolean }
 */
router.get('/', authMiddleware, messageController.getThread);

/**
 * POST /api/messages
 * Creates a new message from authenticated user to recipient.
 * Automatically sends push notification to recipient.
 * Rate limited to 30 messages per minute per user.
 *
 * Body:
 * - recipient (required): User ID of message recipient
 * - subject (required): Subject ID for context
 * - content (required): Message content (max 2000 chars)
 *
 * Returns: { message, data: Message }
 */
router.post('/', authMiddleware, messageRateLimiter, messageController.createMessage);

/**
 * PATCH /api/messages/:id/read
 * Marks a message as read by setting readAt timestamp.
 * Only the message recipient can mark it as read.
 *
 * Params:
 * - id: MongoDB ObjectId of the message
 *
 * Returns: { message, data: { id, readAt } }
 */
router.patch('/:id/read', authMiddleware, messageController.markAsRead);

module.exports = router;

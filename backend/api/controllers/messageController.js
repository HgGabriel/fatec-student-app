/**
 * Message Controller
 *
 * Handles CRUD operations for 1:1 student-teacher messages within subject context.
 *
 * @module controllers/messageController
 */

const mongoose = require('mongoose');
const Message = require('../models/Message');
const User = require('../models/User');
const Subject = require('../models/Subject');
const { sendPushTo } = require('./notificationController');

/**
 * Aggregates message threads for a user, grouped by (counterparty, subject).
 * Shared by getThreads and getConversations to avoid duplicating the pipeline (S15).
 *
 * @param {string} currentUserId - Authenticated user's id
 * @returns {Promise<Array>} Thread summaries: { userId, userName, userEmail, subjectId, subjectName, lastMessage, lastMessageTime, unreadCount }
 */
async function aggregateThreads(currentUserId) {
  const userId = new mongoose.Types.ObjectId(currentUserId);

  return Message.aggregate([
    // Match messages where current user is sender or recipient
    {
      $match: {
        $or: [{ sender: userId }, { recipient: userId }],
      },
    },
    // Sort by newest first for $first
    { $sort: { createdAt: -1 } },
    // Determine the counterparty
    {
      $addFields: {
        counterparty: {
          $cond: {
            if: { $eq: ['$sender', userId] },
            then: '$recipient',
            else: '$sender',
          },
        },
      },
    },
    // Group by (counterparty, subject)
    {
      $group: {
        _id: {
          counterparty: '$counterparty',
          subject: '$subject',
        },
        lastMessage: { $first: '$content' },
        lastMessageTime: { $first: '$createdAt' },
        lastMessageId: { $first: '$_id' },
        unreadCount: {
          $sum: {
            $cond: {
              if: {
                $and: [
                  { $eq: ['$recipient', userId] },
                  { $eq: ['$readAt', null] },
                ],
              },
              then: 1,
              else: 0,
            },
          },
        },
      },
    },
    // Sort threads by most recent message
    { $sort: { lastMessageTime: -1 } },
    // Populate counterparty user info
    {
      $lookup: {
        from: 'users',
        localField: '_id.counterparty',
        foreignField: '_id',
        as: 'counterpartyInfo',
      },
    },
    { $unwind: '$counterpartyInfo' },
    // Populate subject info
    {
      $lookup: {
        from: 'subjects',
        localField: '_id.subject',
        foreignField: '_id',
        as: 'subjectInfo',
      },
    },
    { $unwind: '$subjectInfo' },
    // Project final shape
    {
      $project: {
        _id: 0,
        userId: '$_id.counterparty',
        userName: '$counterpartyInfo.nome',
        userEmail: '$counterpartyInfo.email',
        subjectId: '$_id.subject',
        subjectName: '$subjectInfo.nome',
        lastMessage: { $substrCP: ['$lastMessage', 0, 80] },
        lastMessageTime: 1,
        unreadCount: 1,
      },
    },
  ]);
}

/**
 * Formats a populated Message document into a consistent DTO.
 * Avoids duplicating the same mapping in multiple endpoints (S15).
 *
 * @param {Object} msg - Populated Message document
 * @returns {Object} Formatted message DTO
 */
function formatMessage(msg) {
  return {
    id: msg._id,
    sender: {
      id: msg.sender._id,
      nome: msg.sender.nome,
      email: msg.sender.email,
    },
    recipient: {
      id: msg.recipient._id,
      nome: msg.recipient.nome,
      email: msg.recipient.email,
    },
    subject: {
      id: msg.subject._id,
      nome: msg.subject.nome,
    },
    content: msg.content,
    readAt: msg.readAt,
    createdAt: msg.createdAt,
  };
}

/**
 * Retrieves the message thread between two users for a specific subject.
 * Returns messages ordered by creation time (ascending).
 * Supports cursor-based pagination via `limit` and `before` query params (S4).
 *
 * @async
 * @function getThread
 * @param {Object} req - Express request object
 * @param {string} req.query.withUser - User ID to fetch thread with
 * @param {string} req.query.subject - Subject ID for thread context
 * @param {number} [req.query.limit=50] - Max messages to return
 * @param {string} [req.query.before] - Cursor: return messages created before this ISO date
 * @param {Object} res - Express response object
 * @returns {Promise<void>} Returns array of messages or error
 */
exports.getThread = async (req, res) => {
  try {
    const { withUser, subject, before } = req.query;
    const limit = Math.min(parseInt(req.query.limit, 10) || 50, 100);
    const currentUserId = req.user.id;

    if (!withUser || !subject) {
      return res.status(400).json({
        message: 'withUser e subject são obrigatórios',
      });
    }

    // Build query: messages between current user and withUser for this subject
    const filter = {
      subject,
      $or: [
        { sender: currentUserId, recipient: withUser },
        { sender: withUser, recipient: currentUserId },
      ],
    };

    // S4: Cursor-based pagination — fetch messages before a given timestamp
    if (before) {
      filter.createdAt = { $lt: new Date(before) };
    }

    const messages = await Message.find(filter)
      .populate('sender', 'nome email')
      .populate('recipient', 'nome email')
      .populate('subject', 'nome codigo')
      .sort({ createdAt: -1 })
      .limit(limit);

    // Return in ascending order for display
    messages.reverse();

    res.json({
      thread: messages.map(formatMessage),
      hasMore: messages.length === limit,
    });
  } catch (err) {
    console.error('Erro ao buscar thread:', err.message);
    res.status(500).json({
      message: 'Erro ao buscar thread',
      error: err.message,
    });
  }
};

/**
 * Lists message threads (conversations) for the authenticated user.
 * Aggregates by (counterparty, subject) with last message and unread count (B10).
 *
 * @async
 * @function getThreads
 * @param {Object} req - Express request object
 * @param {Object} res - Express response object
 * @returns {Promise<void>} Returns array of thread summaries
 */
exports.getThreads = async (req, res) => {
  try {
    const threads = await aggregateThreads(req.user.id);
    res.json({ threads });
  } catch (err) {
    console.error('Erro ao listar threads:', err.message);
    res.status(500).json({
      message: 'Erro ao listar threads',
      error: err.message,
    });
  }
};

/**
 * Lists conversation entries for the authenticated student, pre-loading ALL
 * teachers derived from enrolled subjects — even with zero messages exchanged.
 *
 * For each enrolled subject (any status) whose subject has a professor, emits one
 * conversation (professor + subject). Existing message metadata (last message,
 * unread count) is left-joined; subjects without messages return empty defaults.
 * Threads with a counterparty/subject not in the roster are unioned in so no
 * existing history is ever hidden.
 *
 * @async
 * @function getConversations
 * @param {Object} req - Express request object with authenticated user
 * @param {Object} res - Express response object
 * @returns {Promise<void>} Returns { conversations: Conversation[] }
 */
exports.getConversations = async (req, res) => {
  try {
    const currentUserId = req.user.id;

    // Load the authenticated student with enrolled subjects + each subject's professor
    const student = await User.findById(currentUserId).populate({
      path: 'materias.materia',
      populate: { path: 'professor', select: 'nome email' },
    });

    if (!student) {
      return res.status(404).json({ message: 'Aluno não encontrado.' });
    }

    // Message metadata keyed by `${counterpartyId}_${subjectId}`
    const threads = await aggregateThreads(currentUserId);
    const threadMap = new Map(
      threads.map((t) => [`${t.userId}_${t.subjectId}`, t])
    );

    // Build roster from enrolled subjects (all statuses), deduped by (prof, subject)
    const conversations = [];
    const seen = new Set();

    (student.materias || []).forEach((mm) => {
      const subject = mm.materia;
      const professor = subject && subject.professor;
      if (!subject || !professor) return;

      const userId = professor._id.toString();
      const subjectId = subject._id.toString();
      const key = `${userId}_${subjectId}`;
      if (seen.has(key)) return;
      seen.add(key);

      const thread = threadMap.get(key);
      conversations.push({
        userId,
        userName: professor.nome,
        userEmail: professor.email,
        subjectId,
        subjectName: subject.nome,
        lastMessage: thread ? thread.lastMessage : '',
        lastMessageTime: thread ? thread.lastMessageTime : null,
        unreadCount: thread ? thread.unreadCount : 0,
      });
    });

    // Union: include existing threads not covered by the roster so no history is hidden
    threads.forEach((t) => {
      const key = `${t.userId}_${t.subjectId}`;
      if (seen.has(key)) return;
      seen.add(key);
      conversations.push({
        userId: t.userId.toString(),
        userName: t.userName,
        userEmail: t.userEmail,
        subjectId: t.subjectId.toString(),
        subjectName: t.subjectName,
        lastMessage: t.lastMessage,
        lastMessageTime: t.lastMessageTime,
        unreadCount: t.unreadCount,
      });
    });

    // Sort: unread first, then most recent message (null last), then professor name
    conversations.sort((a, b) => {
      if (b.unreadCount !== a.unreadCount) return b.unreadCount - a.unreadCount;
      const ta = a.lastMessageTime ? new Date(a.lastMessageTime).getTime() : 0;
      const tb = b.lastMessageTime ? new Date(b.lastMessageTime).getTime() : 0;
      if (tb !== ta) return tb - ta;
      return a.userName.localeCompare(b.userName);
    });

    res.json({ conversations });
  } catch (err) {
    console.error('Erro ao listar conversas:', err.message);
    res.status(500).json({
      message: 'Erro ao listar conversas',
      error: err.message,
    });
  }
};

/**
 * Checks whether a user may message another one about a subject:
 * - an admin may message anyone;
 * - the subject's professor and a student enrolled in it may message each other;
 * - anyone may reply to a person who already wrote to them about that subject.
 *
 * @param {string} senderId - Authenticated user's id
 * @param {string} recipientId - Recipient user id
 * @param {Object} subject - Subject document with `_id` and `professor`
 * @returns {Promise<boolean>}
 */
async function canMessage(senderId, recipientId, subject) {
  const professorId = subject.professor?.toString();
  const studentId = { [senderId]: recipientId, [recipientId]: senderId }[professorId];

  if (studentId && (await User.exists({ _id: studentId, role: 'aluno', 'materias.materia': subject._id }))) {
    return true;
  }
  if (await User.exists({ _id: senderId, role: 'admin' })) return true;

  return !!(await Message.exists({ sender: recipientId, recipient: senderId, subject: subject._id }));
}

/**
 * Creates a new message from the authenticated user to a recipient.
 * Triggers push notification to recipient after successful save.
 *
 * B12: Push payload contains only { type, refId } — no sensitive content.
 *
 * @async
 * @function createMessage
 * @param {Object} req - Express request object with authenticated user
 * @param {string} req.body.recipient - Recipient user ID
 * @param {string} req.body.subject - Subject ID for context
 * @param {string} req.body.content - Message content (max 2000 chars)
 * @param {Object} res - Express response object
 * @returns {Promise<void>} Returns created message or error
 */
exports.createMessage = async (req, res) => {
  try {
    const { recipient, subject, content } = req.body;
    const currentUserId = req.user.id;

    // Validate required fields
    if (!recipient || !subject || !content) {
      return res.status(400).json({
        message: 'recipient, subject e content são obrigatórios',
      });
    }

    if (![recipient, subject].every((id) => typeof id === 'string' && mongoose.isObjectIdOrHexString(id))) {
      return res.status(400).json({ message: 'recipient e subject devem ser IDs válidos' });
    }

    // Prevent self-messaging
    if (recipient.toLowerCase() === currentUserId) {
      return res.status(400).json({
        message: 'Você não pode enviar mensagens para si mesmo',
      });
    }

    const subjectDoc = await Subject.findById(subject).select('professor');
    if (!subjectDoc) {
      return res.status(400).json({ message: 'Disciplina não existe' });
    }

    if (!(await canMessage(currentUserId, recipient.toLowerCase(), subjectDoc))) {
      return res.status(403).json({
        message: 'Acesso negado. Mensagens são entre o professor e os alunos da disciplina',
      });
    }

    // Create message
    const message = new Message({
      sender: currentUserId,
      recipient,
      subject,
      content,
    });

    await message.save();

    // Populate references for response
    await message.populate('sender', 'nome email');
    await message.populate('recipient', 'nome email');
    await message.populate('subject', 'nome codigo');

    // B12: Send push notification with only { type, refId } — no title/body with sensitive content
    sendPushTo(recipient, {
      type: 'message',
      refId: message._id.toString(),
    }).catch((err) => console.error('🔔 [PUSH] Error sending push:', err.message));

    res.status(201).json({
      message: 'Mensagem enviada com sucesso',
      data: formatMessage(message),
    });
  } catch (err) {
    console.error('Erro ao criar mensagem:', err.message);
    if (err.name === 'ValidationError') {
      return res.status(400).json({
        message: 'Erro de validação',
        error: err.message,
      });
    }
    res.status(500).json({
      message: 'Erro ao criar mensagem',
      error: err.message,
    });
  }
};

/**
 * Marks a message as read by updating its readAt timestamp.
 *
 * Security: only the recipient can mark a message as read (B3).
 * Response returns only { id, readAt } to minimize data exposure (S14).
 *
 * @async
 * @function markAsRead
 * @param {Object} req - Express request object
 * @param {string} req.params.id - Message ID
 * @param {Object} res - Express response object
 * @returns {Promise<void>} Returns updated message ID and readAt or error
 */
exports.markAsRead = async (req, res) => {
  try {
    const { id } = req.params;

    // B3: Only the recipient can mark a message as read
    const message = await Message.findOneAndUpdate(
      { _id: id, recipient: req.user.id },
      { readAt: new Date() },
      { new: true }
    );

    if (!message) {
      return res.status(404).json({
        message: 'Mensagem não encontrada',
      });
    }

    // S14: Return only { id, readAt } to minimize data exposure
    res.json({
      message: 'Mensagem marcada como lida',
      data: {
        id: message._id,
        readAt: message.readAt,
      },
    });
  } catch (err) {
    console.error('Erro ao marcar como lida:', err.message);
    res.status(500).json({
      message: 'Erro ao marcar como lida',
      error: err.message,
    });
  }
};

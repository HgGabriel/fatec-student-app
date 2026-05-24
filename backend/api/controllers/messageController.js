/**
 * Message Controller
 *
 * Handles CRUD operations for 1:1 student-teacher messages within subject context.
 *
 * @module controllers/messageController
 */

const Message = require('../models/Message');
const { sendPushTo } = require('./notificationController');

/**
 * Retrieves the message thread between two users for a specific subject.
 * Returns messages ordered by creation time (ascending).
 *
 * @async
 * @function getThread
 * @param {Object} req - Express request object
 * @param {string} req.query.withUser - User ID to fetch thread with
 * @param {string} req.query.subject - Subject ID for thread context
 * @param {Object} res - Express response object
 * @returns {Promise<void>} Returns array of messages or error
 */
exports.getThread = async (req, res) => {
  try {
    const { withUser, subject } = req.query;
    const currentUserId = req.user.id;

    if (!withUser || !subject) {
      return res.status(400).json({
        message: 'withUser e subject são obrigatórios',
      });
    }

    // Fetch messages between current user and withUser for this subject
    // in both directions (sender OR recipient can be current user)
    const messages = await Message.find({
      subject,
      $or: [
        { sender: currentUserId, recipient: withUser },
        { sender: withUser, recipient: currentUserId },
      ],
    })
      .populate('sender', 'nome email')
      .populate('recipient', 'nome email')
      .populate('subject', 'nome codigo')
      .sort({ createdAt: 1 });

    res.json({
      thread: messages.map((msg) => ({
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
      })),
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
 * Creates a new message from the authenticated user to a recipient.
 * Triggers push notification to recipient after successful save.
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

    // Prevent self-messaging
    if (recipient === currentUserId) {
      return res.status(400).json({
        message: 'Você não pode enviar mensagens para si mesmo',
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

    // Send push notification to recipient (fire-and-forget)
    sendPushTo(recipient, {
      type: 'message',
      refId: message._id.toString(),
      title: `Nova mensagem de ${message.sender.nome}`,
      body: content.substring(0, 50),
    }).catch((err) => console.error('Error sending push:', err.message));

    res.status(201).json({
      message: 'Mensagem enviada com sucesso',
      data: {
        id: message._id,
        sender: {
          id: message.sender._id,
          nome: message.sender.nome,
          email: message.sender.email,
        },
        recipient: {
          id: message.recipient._id,
          nome: message.recipient.nome,
          email: message.recipient.email,
        },
        subject: {
          id: message.subject._id,
          nome: message.subject.nome,
        },
        content: message.content,
        readAt: message.readAt,
        createdAt: message.createdAt,
      },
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
 * @async
 * @function markAsRead
 * @param {Object} req - Express request object
 * @param {string} req.params.id - Message ID
 * @param {Object} res - Express response object
 * @returns {Promise<void>} Returns updated message or error
 */
exports.markAsRead = async (req, res) => {
  try {
    const { id } = req.params;

    // Find message and update readAt if not already read
    const message = await Message.findByIdAndUpdate(
      id,
      { readAt: new Date() },
      { new: true, runValidators: true }
    )
      .populate('sender', 'nome email')
      .populate('recipient', 'nome email')
      .populate('subject', 'nome codigo');

    if (!message) {
      return res.status(404).json({
        message: 'Mensagem não encontrada',
      });
    }

    res.json({
      message: 'Mensagem marcada como lida',
      data: {
        id: message._id,
        sender: {
          id: message.sender._id,
          nome: message.sender.nome,
          email: message.sender.email,
        },
        recipient: {
          id: message.recipient._id,
          nome: message.recipient.nome,
          email: message.recipient.email,
        },
        subject: {
          id: message.subject._id,
          nome: message.subject.nome,
        },
        content: message.content,
        readAt: message.readAt,
        createdAt: message.createdAt,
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

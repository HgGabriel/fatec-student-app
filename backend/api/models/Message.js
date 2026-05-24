/**
 * Message model schema definition for student-teacher messaging.
 *
 * Represents 1:1 messages between users within a subject context.
 *
 * Includes:
 * - Sender and recipient references to User
 * - Subject context reference to Subject
 * - Content with max length validation
 * - Optional read timestamp
 * - Automatic timestamps
 * - Referential integrity validation via pre-save hooks
 *
 * @module models/Message
 *
 * @typedef {Object} Message
 * @property {mongoose.Types.ObjectId} sender - Reference to User (sender)
 * @property {mongoose.Types.ObjectId} recipient - Reference to User (recipient)
 * @property {mongoose.Types.ObjectId} subject - Reference to Subject (context)
 * @property {string} content - Message content (max 2000 chars, required)
 * @property {Date} [readAt] - Timestamp when recipient read the message
 * @property {Date} createdAt - Creation timestamp
 * @property {Date} updatedAt - Last update timestamp
 */

const mongoose = require('mongoose');

const messageSchema = new mongoose.Schema({
  sender: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: [true, 'Remetente é obrigatório'],
  },
  recipient: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: [true, 'Destinatário é obrigatório'],
  },
  subject: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Subject',
    required: [true, 'Disciplina de contexto é obrigatória'],
  },
  content: {
    type: String,
    required: [true, 'Conteúdo é obrigatório'],
    maxlength: [2000, 'Mensagem não pode exceder 2000 caracteres'],
    trim: true,
  },
  readAt: {
    type: Date,
    default: null,
  },
}, { timestamps: true });

// Validates referential integrity before saving
messageSchema.pre('save', async function (next) {
  try {
    // Validate sender only on new documents or when modified
    if (this.isNew || this.isModified('sender')) {
      const User = require('./User');
      const count = await User.countDocuments({ _id: this.sender });
      if (count === 0) {
        const err = new Error('Remetente não existe');
        err.statusCode = 400;
        return next(err);
      }
    }

    // Validate recipient only on new documents or when modified
    if (this.isNew || this.isModified('recipient')) {
      const User = require('./User');
      const count = await User.countDocuments({ _id: this.recipient });
      if (count === 0) {
        const err = new Error('Destinatário não existe');
        err.statusCode = 400;
        return next(err);
      }
    }

    // Validate subject only on new documents or when modified
    if (this.isNew || this.isModified('subject')) {
      const Subject = require('./Subject');
      const count = await Subject.countDocuments({ _id: this.subject });
      if (count === 0) {
        const err = new Error('Disciplina não existe');
        err.statusCode = 400;
        return next(err);
      }
    }

    next();
  } catch (err) {
    next(err);
  }
});

// Index for efficient thread queries: get all messages between sender/recipient for a subject
messageSchema.index({ sender: 1, recipient: 1, subject: 1, createdAt: -1 });

// S3: Complementary index for the other direction of the $or query in getThread
messageSchema.index({ recipient: 1, sender: 1, subject: 1, createdAt: -1 });

// Index for getting unread messages for a user
messageSchema.index({ recipient: 1, readAt: 1 });

module.exports = mongoose.model('Message', messageSchema);

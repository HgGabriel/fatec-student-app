/**
 * NotificationToken model schema definition for Expo push notifications.
 *
 * Stores push notification tokens per device, allowing users to receive
 * notifications on multiple devices simultaneously.
 *
 * Includes:
 * - Reference to User
 * - Unique Expo push token per device
 * - Device ID for tracking
 * - Automatic timestamps
 *
 * @module models/NotificationToken
 *
 * @typedef {Object} NotificationToken
 * @property {mongoose.Types.ObjectId} user - Reference to User
 * @property {string} expoPushToken - Unique Expo push token (format: ExponentPushToken[...])
 * @property {string} [deviceId] - Unique device identifier
 * @property {Date} createdAt - Creation timestamp
 * @property {Date} updatedAt - Last update timestamp
 */

const mongoose = require('mongoose');

const notificationTokenSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: [true, 'User é obrigatório'],
  },
  expoPushToken: {
    type: String,
    required: [true, 'Expo push token é obrigatório'],
  },
  deviceId: {
    type: String,
  },
}, { timestamps: true });

// Validates user reference before saving
notificationTokenSchema.pre('save', async function (next) {
  try {
    if (this.isModified('user') && this.user) {
      const User = require('./User');
      const count = await User.countDocuments({ _id: this.user });
      if (count === 0) {
        const err = new Error('Usuário não existe');
        err.statusCode = 400;
        return next(err);
      }
    }
    next();
  } catch (err) {
    next(err);
  }
});

// N5: Declare indexes explicitly via .index() for project consistency
// S2: Index on user for efficient sendPushTo queries
notificationTokenSchema.index({ user: 1 });
notificationTokenSchema.index({ expoPushToken: 1 }, { unique: true });

module.exports = mongoose.model('NotificationToken', notificationTokenSchema);

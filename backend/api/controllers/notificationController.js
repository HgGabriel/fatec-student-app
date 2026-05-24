/**
 * Notification Controller
 *
 * Handles registration and deletion of push notification tokens,
 * and provides helper functions to send push notifications via Expo.
 *
 * @module controllers/notificationController
 */

const NotificationToken = require('../models/NotificationToken');
const axios = require('axios');

const EXPO_PUSH_URL = 'https://exp.host/--/api/v2/push/send';

/**
 * Registers or updates a push notification token for the authenticated user.
 * Token is unique per device; registering the same token again updates
 * the updatedAt timestamp instead of duplicating.
 *
 * @async
 * @function registerToken
 * @param {Object} req - Express request object with user.id from auth middleware
 * @param {string} req.body.expoPushToken - Expo push token (format: ExponentPushToken[...])
 * @param {string} [req.body.deviceId] - Optional device identifier
 * @param {Object} res - Express response object
 * @returns {Promise<void>} Returns registered token or error
 */
exports.registerToken = async (req, res) => {
  try {
    const { expoPushToken, deviceId } = req.body;

    if (!expoPushToken) {
      return res.status(400).json({
        message: 'expoPushToken é obrigatório',
      });
    }

    // Idempotent: find and update or create new
    let token = await NotificationToken.findOneAndUpdate(
      { expoPushToken },
      {
        user: req.user.id,
        deviceId,
      },
      { upsert: true, new: true, runValidators: true }
    );

    res.status(201).json({
      message: 'Token registrado com sucesso',
      token: {
        id: token._id,
        expoPushToken: token.expoPushToken,
        deviceId: token.deviceId,
      },
    });
  } catch (err) {
    console.error('Erro ao registrar token:', err.message);
    if (err.name === 'ValidationError') {
      return res.status(400).json({
        message: 'Erro de validação',
        error: err.message,
      });
    }
    res.status(500).json({
      message: 'Erro ao registrar token',
      error: err.message,
    });
  }
};

/**
 * Deletes a push notification token by ID.
 * Called during logout to unregister the device.
 *
 * @async
 * @function deleteToken
 * @param {Object} req - Express request object with tokenId in params
 * @param {string} req.params.tokenId - Token ID to delete
 * @param {Object} res - Express response object
 * @returns {Promise<void>} Returns success or error
 */
exports.deleteToken = async (req, res) => {
  try {
    const { tokenId } = req.params;

    const result = await NotificationToken.findByIdAndDelete(tokenId);

    if (!result) {
      return res.status(404).json({
        message: 'Token não encontrado',
      });
    }

    res.json({
      message: 'Token removido com sucesso',
    });
  } catch (err) {
    console.error('Erro ao deletar token:', err.message);
    res.status(500).json({
      message: 'Erro ao deletar token',
      error: err.message,
    });
  }
};

/**
 * Helper function to send push notification to a user.
 * Fetches all tokens for the user and sends via Expo Push API.
 * Non-blocking: logs errors but does not throw.
 *
 * @async
 * @function sendPushTo
 * @param {string} userId - User ID (ObjectId as string)
 * @param {Object} payload - Notification payload
 * @param {string} payload.type - Notification type (e.g., 'activity', 'message', 'grade')
 * @param {string} [payload.refId] - Reference ID for the notification context
 * @param {string} [payload.title] - Optional notification title
 * @param {string} [payload.body] - Optional notification body
 * @returns {Promise<void>} Fire-and-forget; errors logged to console
 */
exports.sendPushTo = async (userId, payload) => {
  try {
    const tokens = await NotificationToken.find({ user: userId });

    if (tokens.length === 0) {
      console.log(`No push tokens found for user ${userId}`);
      return;
    }

    const pushPayload = {
      to: tokens.map((t) => t.expoPushToken),
      data: {
        type: payload.type,
        refId: payload.refId,
      },
    };

    // Add optional title/body for display
    if (payload.title) pushPayload.title = payload.title;
    if (payload.body) pushPayload.body = payload.body;

    const response = await axios.post(EXPO_PUSH_URL, pushPayload);
    console.log(`Push notification sent to user ${userId}:`, response.data);
  } catch (err) {
    console.error(`Error sending push to user ${userId}:`, err.message);
  }
};

/**
 * Notification Controller
 *
 * Handles registration and deletion of push notification tokens,
 * and provides helper functions to send push notifications via Expo.
 *
 * @module controllers/notificationController
 */

const NotificationToken = require('../models/NotificationToken');
const User = require('../models/User');
const axios = require('axios');

const EXPO_PUSH_URL = 'https://exp.host/--/api/v2/push/send';

/**
 * Validates Expo push token format.
 * Accepts ExponentPushToken[...] or ExpoPushToken[...].
 *
 * @param {string} token - Token to validate
 * @returns {boolean} True if valid format
 */
function isValidExpoPushToken(token) {
  return /^Expo(nent)?PushToken\[.+\]$/.test(token);
}

/**
 * Registers or updates a push notification token for the authenticated user.
 * Token is unique per device; registering the same token again updates
 * the updatedAt timestamp instead of duplicating.
 *
 * Security: filters by both expoPushToken AND user to prevent hijacking
 * another user's token (B1). Validates user existence before upsert (B4).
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

    // S6: Validate token format
    if (!isValidExpoPushToken(expoPushToken)) {
      return res.status(400).json({
        message: 'Formato de expoPushToken inválido. Esperado: ExponentPushToken[...] ou ExpoPushToken[...]',
      });
    }

    // B4: Validate user exists before upsert (pre-save hook is bypassed by findOneAndUpdate)
    const userCount = await User.countDocuments({ _id: req.user.id });
    if (userCount === 0) {
      return res.status(400).json({
        message: 'Usuário não existe',
      });
    }

    // B1: Check if token already belongs to another user
    const existingToken = await NotificationToken.findOne({ expoPushToken });
    if (existingToken && existingToken.user.toString() !== req.user.id) {
      return res.status(409).json({
        message: 'Token já registrado por outro usuário',
      });
    }

    // Idempotent: find by token AND user, update or create
    let token = await NotificationToken.findOneAndUpdate(
      { expoPushToken, user: req.user.id },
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
    console.error('🔔 [PUSH] Erro ao registrar token:', err.message);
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
 * Security: only allows deleting tokens owned by the authenticated user (B2).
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

    // B2: Only delete tokens owned by the authenticated user
    const result = await NotificationToken.findOneAndDelete({
      _id: tokenId,
      user: req.user.id,
    });

    if (!result) {
      return res.status(404).json({
        message: 'Token não encontrado',
      });
    }

    res.json({
      message: 'Token removido com sucesso',
    });
  } catch (err) {
    console.error('🔔 [PUSH] Erro ao deletar token:', err.message);
    res.status(500).json({
      message: 'Erro ao deletar token',
      error: err.message,
    });
  }
};

/**
 * Internal helper: resolves all tokens for a user, POSTs to the Expo Push API
 * and cleans up dead tokens (DeviceNotRegistered, S1). Non-blocking.
 *
 * @async
 * @param {string} userId - User ID (ObjectId as string)
 * @param {Object} message - Expo message fields merged with `to` (e.g. { data }, { title, body, data })
 * @returns {Promise<void>} Fire-and-forget; errors logged to console
 */
async function dispatchPush(userId, message) {
  const tokens = await NotificationToken.find({ user: userId });

  if (tokens.length === 0) {
    console.log(`🔔 [PUSH] Nenhum token encontrado para user ${userId}`);
    return;
  }

  const pushPayload = {
    to: tokens.map((t) => t.expoPushToken),
    ...message,
  };

  const response = await axios.post(EXPO_PUSH_URL, pushPayload);
  console.log(`🔔 [PUSH] Notificação enviada para user ${userId}:`, response.data);

  // S1: Cleanup dead tokens (DeviceNotRegistered)
  if (response.data && Array.isArray(response.data.data)) {
    const deadTokenIds = [];
    response.data.data.forEach((ticket, index) => {
      if (
        ticket.status === 'error' &&
        ticket.details &&
        ticket.details.error === 'DeviceNotRegistered'
      ) {
        deadTokenIds.push(tokens[index]._id);
      }
    });

    if (deadTokenIds.length > 0) {
      await NotificationToken.deleteMany({ _id: { $in: deadTokenIds } });
      console.log(`🔔 [PUSH] ${deadTokenIds.length} token(s) morto(s) removido(s) para user ${userId}`);
    }
  }
}

/**
 * Helper function to send push notification to a user.
 * Fetches all tokens for the user and sends via Expo Push API.
 * Non-blocking: logs errors but does not throw.
 *
 * Cleans up dead tokens (DeviceNotRegistered) automatically (S1).
 * Payload follows PRD requirement: only { type, refId } in data (B12).
 *
 * @async
 * @function sendPushTo
 * @param {string} userId - User ID (ObjectId as string)
 * @param {Object} payload - Notification payload
 * @param {string} payload.type - Notification type (e.g., 'activity', 'message', 'grade')
 * @param {string} [payload.refId] - Reference ID for the notification context
 * @returns {Promise<void>} Fire-and-forget; errors logged to console
 */
exports.sendPushTo = async (userId, payload) => {
  try {
    // B12/PRD: Only send { type, refId } in data — no title/body with sensitive content
    await dispatchPush(userId, {
      data: {
        type: payload.type,
        refId: payload.refId,
      },
    });
  } catch (err) {
    console.error(`🔔 [PUSH] Erro ao enviar push para user ${userId}:`, err.message);
  }
};

/**
 * Sends a rich push notification (with visible title/body) to a user.
 *
 * Unlike `sendPushTo` (which intentionally strips title/body per B12), this is
 * meant for trusted server-to-server callers (internal routes / n8n) that need
 * a user-facing notification. Reuses the same dead-token cleanup (S1).
 *
 * @async
 * @function sendRichPushTo
 * @param {string} userId - User ID (ObjectId as string)
 * @param {Object} payload - Notification payload
 * @param {string} payload.title - Visible notification title
 * @param {string} payload.body - Visible notification body
 * @param {Object} [payload.data] - Arbitrary data delivered to the app
 * @returns {Promise<void>} Fire-and-forget; errors logged to console
 */
exports.sendRichPushTo = async (userId, { title, body, data } = {}) => {
  try {
    await dispatchPush(userId, {
      title,
      body,
      data: data || {},
    });
  } catch (err) {
    console.error(`🔔 [PUSH] Erro ao enviar push (rich) para user ${userId}:`, err.message);
  }
};

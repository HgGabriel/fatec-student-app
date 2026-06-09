/**
 * Integration tests for Notification endpoints
 *
 * Tests the push notification token management endpoints including:
 * - Token registration with format validation (S6)
 * - Idempotent registration
 * - Token hijack prevention (B1)
 * - Delete ownership check (B2)
 * - User validation before upsert (B4)
 *
 * Requirements: PRD 06
 */

const request = require('supertest');
const mongoose = require('mongoose');
const jwt = require('jsonwebtoken');
const express = require('express');
const User = require('../../models/User');
const NotificationToken = require('../../models/NotificationToken');
const { jwtSecret } = require('../../config/auth');
const notificationRoutes = require('../../routes/notificationRoutes');
const TestTracker = require('./tracker');

// Create Express app for testing
const app = express();
app.use(express.json());
app.use('/api/notifications', notificationRoutes);

const tracker = new TestTracker();

describe('Notification Integration Tests', () => {
  let testUser1;
  let testUser2;
  let authToken1;
  let authToken2;

  beforeAll(async () => {
    require('dotenv').config({ path: '.env.test' });
    const mongoUri = process.env.MONGODB_URI;
    if (!mongoUri) {
      throw new Error('MONGODB_URI not defined in environment');
    }
    await mongoose.connect(mongoUri);
  });

  afterAll(async () => {
    await tracker.cleanup();
    await mongoose.connection.close();
  });

  beforeEach(async () => {
    await tracker.cleanup();

    testUser1 = tracker.track('User', await User.create({
      role: 'aluno',
      cpf: '11144477735',
      senha: 'senha123',
      ra: '0050482311001',
      nome: 'João Silva Santos',
      email: 'joao.santos@fatec.sp.gov.br',
    }));

    testUser2 = tracker.track('User', await User.create({
      role: 'aluno',
      cpf: '52998224725',
      senha: 'senha123',
      ra: '0050482311002',
      nome: 'Maria Oliveira',
      email: 'maria.oliveira@fatec.sp.gov.br',
    }));

    authToken1 = jwt.sign(
      { user: { id: testUser1._id.toString(), role: testUser1.role } },
      jwtSecret,
      { expiresIn: '1h' }
    );

    authToken2 = jwt.sign(
      { user: { id: testUser2._id.toString(), role: testUser2.role } },
      jwtSecret,
      { expiresIn: '1h' }
    );
  });

  describe('POST /api/notifications/register', () => {
    test('should register a valid push token', async () => {
      const response = await request(app)
        .post('/api/notifications/register')
        .set('Authorization', `Bearer ${authToken1}`)
        .send({ expoPushToken: 'ExponentPushToken[abc123]' })
        .expect(201);

      tracker.track('NotificationToken', response.body.token.id);
      expect(response.body.token).toHaveProperty('id');
      expect(response.body.token.expoPushToken).toBe('ExponentPushToken[abc123]');
    });

    test('should accept ExpoPushToken format', async () => {
      const response = await request(app)
        .post('/api/notifications/register')
        .set('Authorization', `Bearer ${authToken1}`)
        .send({ expoPushToken: 'ExpoPushToken[xyz789]' })
        .expect(201);

      tracker.track('NotificationToken', response.body.token.id);
      expect(response.body.token.expoPushToken).toBe('ExpoPushToken[xyz789]');
    });

    test('should return 400 for missing token', async () => {
      const response = await request(app)
        .post('/api/notifications/register')
        .set('Authorization', `Bearer ${authToken1}`)
        .send({})
        .expect(400);

      expect(response.body.message).toContain('obrigatório');
    });

    test('S6: should return 400 for invalid token format', async () => {
      const response = await request(app)
        .post('/api/notifications/register')
        .set('Authorization', `Bearer ${authToken1}`)
        .send({ expoPushToken: 'not-a-valid-token' })
        .expect(400);

      expect(response.body.message).toContain('Formato');
    });

    test('should be idempotent — re-registering same token updates it', async () => {
      // First registration
      const res1 = await request(app)
        .post('/api/notifications/register')
        .set('Authorization', `Bearer ${authToken1}`)
        .send({ expoPushToken: 'ExponentPushToken[idempotent]', deviceId: 'device1' })
        .expect(201);
      tracker.track('NotificationToken', res1.body.token.id);

      // Second registration with same token
      const response = await request(app)
        .post('/api/notifications/register')
        .set('Authorization', `Bearer ${authToken1}`)
        .send({ expoPushToken: 'ExponentPushToken[idempotent]', deviceId: 'device1-updated' })
        .expect(201);
      tracker.track('NotificationToken', response.body.token.id);

      // Should have only one token in DB
      const count = await NotificationToken.countDocuments({
        expoPushToken: 'ExponentPushToken[idempotent]',
      });
      expect(count).toBe(1);
      expect(response.body.token.deviceId).toBe('device1-updated');
    });

    test('B1: should return 409 when trying to hijack another user token', async () => {
      // User 1 registers a token
      const res1 = await request(app)
        .post('/api/notifications/register')
        .set('Authorization', `Bearer ${authToken1}`)
        .send({ expoPushToken: 'ExponentPushToken[stolen]' })
        .expect(201);
      tracker.track('NotificationToken', res1.body.token.id);

      // User 2 tries to register the same token — should be rejected
      const response = await request(app)
        .post('/api/notifications/register')
        .set('Authorization', `Bearer ${authToken2}`)
        .send({ expoPushToken: 'ExponentPushToken[stolen]' })
        .expect(409);

      expect(response.body.message).toContain('outro usuário');
    });

    test('should allow same user to register multiple tokens (multi-device)', async () => {
      const res1 = await request(app)
        .post('/api/notifications/register')
        .set('Authorization', `Bearer ${authToken1}`)
        .send({ expoPushToken: 'ExponentPushToken[device1]', deviceId: 'phone' })
        .expect(201);
      tracker.track('NotificationToken', res1.body.token.id);

      const res2 = await request(app)
        .post('/api/notifications/register')
        .set('Authorization', `Bearer ${authToken1}`)
        .send({ expoPushToken: 'ExponentPushToken[device2]', deviceId: 'tablet' })
        .expect(201);
      tracker.track('NotificationToken', res2.body.token.id);

      const count = await NotificationToken.countDocuments({ user: testUser1._id });
      expect(count).toBe(2);
    });

    test('B4: should return 400 if user was deleted', async () => {
      // Create a user ID that will be deleted
      const deletedUser = tracker.track('User', await User.create({
        role: 'aluno',
        cpf: '98765432100',
        senha: 'senha123',
        ra: '0050482311003',
        nome: 'Pedro Deletado',
        email: 'pedro.deletado@fatec.sp.gov.br',
      }));

      const deletedToken = jwt.sign(
        { user: { id: deletedUser._id.toString(), role: deletedUser.role } },
        jwtSecret,
        { expiresIn: '1h' }
      );

      // Delete the user
      await User.findByIdAndDelete(deletedUser._id);

      // Try to register token for deleted user
      const response = await request(app)
        .post('/api/notifications/register')
        .set('Authorization', `Bearer ${deletedToken}`)
        .send({ expoPushToken: 'ExponentPushToken[orphan]' })
        .expect(400);

      expect(response.body.message).toContain('não existe');
    });
  });

  describe('DELETE /api/notifications/register/:tokenId', () => {
    test('should delete own token', async () => {
      // Register a token
      const registerRes = await request(app)
        .post('/api/notifications/register')
        .set('Authorization', `Bearer ${authToken1}`)
        .send({ expoPushToken: 'ExponentPushToken[todelete]' })
        .expect(201);

      const tokenId = registerRes.body.token.id;
      tracker.track('NotificationToken', tokenId);

      // Delete it
      await request(app)
        .delete(`/api/notifications/register/${tokenId}`)
        .set('Authorization', `Bearer ${authToken1}`)
        .expect(200);

      // Verify it's gone
      const count = await NotificationToken.countDocuments({ _id: tokenId });
      expect(count).toBe(0);
    });

    test('B2: should return 404 when trying to delete another user token', async () => {
      // User 1 registers a token
      const registerRes = await request(app)
        .post('/api/notifications/register')
        .set('Authorization', `Bearer ${authToken1}`)
        .send({ expoPushToken: 'ExponentPushToken[crossuser]' })
        .expect(201);

      const tokenId = registerRes.body.token.id;
      tracker.track('NotificationToken', tokenId);

      // User 2 tries to delete it — should fail
      await request(app)
        .delete(`/api/notifications/register/${tokenId}`)
        .set('Authorization', `Bearer ${authToken2}`)
        .expect(404);

      // Verify token still exists
      const count = await NotificationToken.countDocuments({ _id: tokenId });
      expect(count).toBe(1);
    });

    test('should return 404 for non-existent token', async () => {
      const fakeId = new mongoose.Types.ObjectId();
      await request(app)
        .delete(`/api/notifications/register/${fakeId}`)
        .set('Authorization', `Bearer ${authToken1}`)
        .expect(404);
    });
  });
});

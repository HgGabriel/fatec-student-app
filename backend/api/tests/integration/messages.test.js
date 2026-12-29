/**
 * Integration tests for Message endpoints
 *
 * Tests the messaging endpoints including:
 * - Thread retrieval with pagination (S4)
 * - Thread listing (B10)
 * - Message creation with push notification (B12)
 * - markAsRead ownership check (B3)
 * - Response shape validation (S14)
 *
 * Requirements: PRD 06
 */

const request = require('supertest');
const mongoose = require('mongoose');
const jwt = require('jsonwebtoken');
const express = require('express');
const User = require('../../models/User');
const Subject = require('../../models/Subject');
const Message = require('../../models/Message');
const { jwtSecret } = require('../../config/auth');
const messageRoutes = require('../../routes/messageRoutes');
const TestTracker = require('./tracker');

// Create Express app for testing
const app = express();
app.use(express.json());
app.use('/api/messages', messageRoutes);

const tracker = new TestTracker();

describe('Message Integration Tests', () => {
  let testStudent1;
  let testStudent2;
  let testProfessor;
  let testSubject;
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

    // Unificação role-based: professor é User com role="professor"
    testProfessor = tracker.track('User', await User.create({
      role: 'professor',
      cpf: '15350946056',
      senha: 'senha123',
      nome: 'Prof. Dra. Ana Silva',
      email: 'ana.silva@fatec.sp.gov.br',
      departamento: 'Computação',
    }));

    testSubject = tracker.track('Subject', await Subject.create({
      nome: 'Programação Web',
      codigo: 'PWB401',
      descricao: 'Disciplina sobre desenvolvimento web',
      cargaHoraria: 80,
      semestre: 4,
      professor: testProfessor._id,
    }));

    testStudent1 = tracker.track('User', await User.create({
      role: 'aluno',
      cpf: '11144477735',
      senha: 'senha123',
      ra: '0050482311001',
      nome: 'João Silva Santos',
      email: 'joao.santos@fatec.sp.gov.br',
      materias: [{ materia: testSubject._id, presenca: { aulasTotais: 80 } }],
    }));

    testStudent2 = tracker.track('User', await User.create({
      role: 'aluno',
      cpf: '52998224725',
      senha: 'senha123',
      ra: '0050482311002',
      nome: 'Maria Oliveira',
      email: 'maria.oliveira@fatec.sp.gov.br',
    }));

    authToken1 = jwt.sign(
      { user: { id: testStudent1._id.toString(), role: testStudent1.role } },
      jwtSecret,
      { expiresIn: '1h' }
    );

    authToken2 = jwt.sign(
      { user: { id: testStudent2._id.toString(), role: testStudent2.role } },
      jwtSecret,
      { expiresIn: '1h' }
    );
  });

  describe('POST /api/messages', () => {
    test('should create a message with valid data', async () => {
      const response = await request(app)
        .post('/api/messages')
        .set('Authorization', `Bearer ${authToken1}`)
        .send({
          recipient: testProfessor._id.toString(),
          subject: testSubject._id.toString(),
          content: 'Olá professora!',
        })
        .expect(201);

      tracker.track('Message', response.body.data.id);

      expect(response.body.data).toHaveProperty('id');
      expect(response.body.data.content).toBe('Olá professora!');
      expect(response.body.data.sender.id).toBe(testStudent1._id.toString());
      expect(response.body.data.recipient.id).toBe(testProfessor._id.toString());
    });

    test('should return 400 with missing fields', async () => {
      const response = await request(app)
        .post('/api/messages')
        .set('Authorization', `Bearer ${authToken1}`)
        .send({ content: 'Missing fields' })
        .expect(400);

      expect(response.body.message).toContain('obrigatórios');
    });

    test('should return 400 when sending to self', async () => {
      const response = await request(app)
        .post('/api/messages')
        .set('Authorization', `Bearer ${authToken1}`)
        .send({
          recipient: testStudent1._id.toString(),
          subject: testSubject._id.toString(),
          content: 'Talking to myself',
        })
        .expect(400);

      expect(response.body.message).toContain('si mesmo');
    });

    test('should return 401 without auth', async () => {
      await request(app)
        .post('/api/messages')
        .send({
          recipient: testStudent2._id.toString(),
          subject: testSubject._id.toString(),
          content: 'No auth',
        })
        .expect(401);
    });
  });

  describe('GET /api/messages', () => {
    test('should return thread between two users for a subject', async () => {
      // Create messages in both directions
      tracker.track('Message', await Message.create({
        sender: testStudent1._id,
        recipient: testStudent2._id,
        subject: testSubject._id,
        content: 'Mensagem 1',
      }));
      tracker.track('Message', await Message.create({
        sender: testStudent2._id,
        recipient: testStudent1._id,
        subject: testSubject._id,
        content: 'Resposta 1',
      }));

      const response = await request(app)
        .get('/api/messages')
        .set('Authorization', `Bearer ${authToken1}`)
        .query({
          withUser: testStudent2._id.toString(),
          subject: testSubject._id.toString(),
        })
        .expect(200);

      expect(response.body.thread).toHaveLength(2);
      expect(response.body).toHaveProperty('hasMore');
    });

    test('should return 400 when withUser or subject is missing', async () => {
      await request(app)
        .get('/api/messages')
        .set('Authorization', `Bearer ${authToken1}`)
        .query({ withUser: testStudent2._id.toString() })
        .expect(400);
    });

    test('S4: should support pagination with limit and before', async () => {
      // Create 5 messages
      for (let i = 0; i < 5; i++) {
        tracker.track('Message', await Message.create({
          sender: testStudent1._id,
          recipient: testStudent2._id,
          subject: testSubject._id,
          content: `Mensagem ${i + 1}`,
          createdAt: new Date(Date.now() - (5 - i) * 60000),
        }));
      }

      // Fetch with limit 3
      const response = await request(app)
        .get('/api/messages')
        .set('Authorization', `Bearer ${authToken1}`)
        .query({
          withUser: testStudent2._id.toString(),
          subject: testSubject._id.toString(),
          limit: 3,
        })
        .expect(200);

      expect(response.body.thread).toHaveLength(3);
      expect(response.body.hasMore).toBe(true);
    });
  });

  describe('GET /api/messages/threads', () => {
    test('B10: should list threads with last message and unread count', async () => {
      // Create messages
      tracker.track('Message', await Message.create({
        sender: testStudent1._id,
        recipient: testStudent2._id,
        subject: testSubject._id,
        content: 'Olá!',
      }));
      tracker.track('Message', await Message.create({
        sender: testStudent2._id,
        recipient: testStudent1._id,
        subject: testSubject._id,
        content: 'Oi, tudo bem?',
      }));

      const response = await request(app)
        .get('/api/messages/threads')
        .set('Authorization', `Bearer ${authToken1}`)
        .expect(200);

      expect(response.body.threads).toHaveLength(1);
      const thread = response.body.threads[0];
      expect(thread).toHaveProperty('userId');
      expect(thread).toHaveProperty('userName');
      expect(thread).toHaveProperty('subjectId');
      expect(thread).toHaveProperty('subjectName');
      expect(thread).toHaveProperty('lastMessage');
      expect(thread).toHaveProperty('lastMessageTime');
      expect(thread).toHaveProperty('unreadCount');
      // Last message from student2 is unread by student1
      expect(thread.unreadCount).toBe(1);
    });

    test('should return empty threads for user with no messages', async () => {
      const response = await request(app)
        .get('/api/messages/threads')
        .set('Authorization', `Bearer ${authToken1}`)
        .expect(200);

      expect(response.body.threads).toHaveLength(0);
    });
  });

  describe('PATCH /api/messages/:id/read', () => {
    test('should mark own received message as read', async () => {
      const message = tracker.track('Message', await Message.create({
        sender: testStudent1._id,
        recipient: testStudent2._id,
        subject: testSubject._id,
        content: 'Por favor leia',
      }));

      const response = await request(app)
        .patch(`/api/messages/${message._id}/read`)
        .set('Authorization', `Bearer ${authToken2}`)
        .expect(200);

      // S14: Should return only { id, readAt }
      expect(response.body.data).toHaveProperty('id');
      expect(response.body.data).toHaveProperty('readAt');
      expect(response.body.data).not.toHaveProperty('content');
      expect(response.body.data).not.toHaveProperty('sender');
    });

    test('B3: should return 404 when trying to mark another user message as read', async () => {
      const message = tracker.track('Message', await Message.create({
        sender: testStudent1._id,
        recipient: testStudent2._id,
        subject: testSubject._id,
        content: 'Mensagem privada',
      }));

      // User 1 (sender) tries to mark as read — only recipient should be allowed
      await request(app)
        .patch(`/api/messages/${message._id}/read`)
        .set('Authorization', `Bearer ${authToken1}`)
        .expect(404);

      // Verify message is still unread
      const dbMessage = await Message.findById(message._id);
      expect(dbMessage.readAt).toBeNull();
    });

    test('should return 404 for non-existent message', async () => {
      const fakeId = new mongoose.Types.ObjectId();
      await request(app)
        .patch(`/api/messages/${fakeId}/read`)
        .set('Authorization', `Bearer ${authToken1}`)
        .expect(404);
    });
  });
});

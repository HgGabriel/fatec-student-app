/**
 * Integration tests for GET /api/messages/conversations
 *
 * Validates that the messaging screen is pre-loaded with ALL teachers derived
 * from the student's enrolled subjects — even with zero messages exchanged —
 * and that existing message metadata (last message, unread count) is merged in.
 *
 * Requirements: PRD 06 (mensageria aluno ↔ professor)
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

const app = express();
app.use(express.json());
app.use('/api/messages', messageRoutes);

const tracker = new TestTracker();

describe('GET /api/messages/conversations', () => {
  let professor1;
  let professor2;
  let subjectA;
  let subjectB;
  let subjectC;
  let student;
  let authToken;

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

    professor1 = tracker.track('User', await User.create({
      role: 'professor',
      cpf: '15350946056',
      senha: 'senha123',
      nome: 'Prof. Dra. Ana Silva',
      email: 'ana.silva@fatec.sp.gov.br',
      departamento: 'Computação',
    }));

    professor2 = tracker.track('User', await User.create({
      role: 'professor',
      cpf: '52998224725',
      senha: 'senha123',
      nome: 'Prof. Carlos Souza',
      email: 'carlos.souza@fatec.sp.gov.br',
      departamento: 'Computação',
    }));

    // professor1 teaches two subjects, professor2 teaches one
    subjectA = tracker.track('Subject', await Subject.create({
      nome: 'Programação Web',
      codigo: 'PWB401',
      descricao: 'Disciplina sobre desenvolvimento web',
      cargaHoraria: 80,
      semestre: 4,
      professor: professor1._id,
    }));

    subjectB = tracker.track('Subject', await Subject.create({
      nome: 'Banco de Dados',
      codigo: 'BDD402',
      descricao: 'Disciplina sobre bancos de dados',
      cargaHoraria: 80,
      semestre: 4,
      professor: professor1._id,
    }));

    subjectC = tracker.track('Subject', await Subject.create({
      nome: 'Cálculo I',
      codigo: 'CAL101',
      descricao: 'Disciplina de cálculo',
      cargaHoraria: 80,
      semestre: 1,
      professor: professor2._id,
    }));

    student = tracker.track('User', await User.create({
      role: 'aluno',
      cpf: '11144477735',
      senha: 'senha123',
      ra: '0050482311001',
      nome: 'João Silva Santos',
      email: 'joao.santos@fatec.sp.gov.br',
      materias: [
        { materia: subjectA._id, presenca: { aulasTotais: 80 } },
        { materia: subjectB._id, presenca: { aulasTotais: 80 } },
        { materia: subjectC._id, presenca: { aulasTotais: 80 } },
      ],
    }));

    authToken = jwt.sign(
      { user: { id: student._id.toString(), role: student.role } },
      jwtSecret,
      { expiresIn: '1h' }
    );
  });

  test('pre-loads one conversation per enrolled subject with zero messages', async () => {
    const response = await request(app)
      .get('/api/messages/conversations')
      .set('Authorization', `Bearer ${authToken}`)
      .expect(200);

    expect(response.body.conversations).toHaveLength(3);
    response.body.conversations.forEach((c) => {
      expect(c).toHaveProperty('userId');
      expect(c).toHaveProperty('userName');
      expect(c).toHaveProperty('subjectId');
      expect(c).toHaveProperty('subjectName');
      expect(c.lastMessage).toBe('');
      expect(c.lastMessageTime).toBeNull();
      expect(c.unreadCount).toBe(0);
    });
  });

  test('creates a distinct conversation per subject for the same professor', async () => {
    const response = await request(app)
      .get('/api/messages/conversations')
      .set('Authorization', `Bearer ${authToken}`)
      .expect(200);

    const prof1Convos = response.body.conversations.filter(
      (c) => c.userId === professor1._id.toString()
    );
    expect(prof1Convos).toHaveLength(2);
    const subjectIds = prof1Convos.map((c) => c.subjectId).sort();
    expect(subjectIds).toEqual(
      [subjectA._id.toString(), subjectB._id.toString()].sort()
    );
  });

  test('merges last message and unread count for existing threads', async () => {
    // professor1 sends a message to the student in subjectA → unread by student
    tracker.track('Message', await Message.create({
      sender: professor1._id,
      recipient: student._id,
      subject: subjectA._id,
      content: 'Pode remarcar a P2?',
    }));

    const response = await request(app)
      .get('/api/messages/conversations')
      .set('Authorization', `Bearer ${authToken}`)
      .expect(200);

    const convoA = response.body.conversations.find(
      (c) => c.subjectId === subjectA._id.toString()
    );
    expect(convoA.lastMessage).toBe('Pode remarcar a P2?');
    expect(convoA.lastMessageTime).not.toBeNull();
    expect(convoA.unreadCount).toBe(1);

    // The other subjects remain empty
    const convoC = response.body.conversations.find(
      (c) => c.subjectId === subjectC._id.toString()
    );
    expect(convoC.lastMessage).toBe('');
    expect(convoC.unreadCount).toBe(0);

    // Conversation with unread should be sorted first
    expect(response.body.conversations[0].subjectId).toBe(subjectA._id.toString());
  });

  test('excludes professors that do not teach the student\'s subjects', async () => {
    // professor with a subject the student is NOT enrolled in
    const otherProf = tracker.track('User', await User.create({
      role: 'professor',
      cpf: '39053344705',
      senha: 'senha123',
      nome: 'Prof. Não Matriculado',
      email: 'outro.prof@fatec.sp.gov.br',
      departamento: 'Computação',
    }));
    tracker.track('Subject', await Subject.create({
      nome: 'Física',
      codigo: 'FIS101',
      descricao: 'Disciplina de física',
      cargaHoraria: 80,
      semestre: 1,
      professor: otherProf._id,
    }));

    const response = await request(app)
      .get('/api/messages/conversations')
      .set('Authorization', `Bearer ${authToken}`)
      .expect(200);

    const userIds = response.body.conversations.map((c) => c.userId);
    expect(userIds).not.toContain(otherProf._id.toString());
    expect(response.body.conversations).toHaveLength(3);
  });

  test('returns 401 without auth', async () => {
    await request(app).get('/api/messages/conversations').expect(401);
  });

  test('returns empty list for a student with no enrolled subjects', async () => {
    const loner = tracker.track('User', await User.create({
      role: 'aluno',
      cpf: '01234567890',
      senha: 'senha123',
      ra: '0050482311099',
      nome: 'Aluno Sem Matérias',
      email: 'sem.materias@fatec.sp.gov.br',
    }));
    const lonerToken = jwt.sign(
      { user: { id: loner._id.toString(), role: loner.role } },
      jwtSecret,
      { expiresIn: '1h' }
    );

    const response = await request(app)
      .get('/api/messages/conversations')
      .set('Authorization', `Bearer ${lonerToken}`)
      .expect(200);

    expect(response.body.conversations).toHaveLength(0);
  });
});

/**
 * Integration tests for StudyPlan endpoints (n8n notifications feature).
 *
 * Cobre:
 * - GET /api/study-plans            — lista escopada ao aluno autenticado
 * - GET /api/study-plans/:id        — detalhe + marca lidoEm + posse (B2-like)
 * - POST /api/internal/notifications/push — validação + envio rico (title/body)
 *
 * O axios é mockado para não chamar a API real do Expo.
 *
 * Requirements: feat/n8n-notifications
 */

const request = require('supertest');
const mongoose = require('mongoose');
const jwt = require('jsonwebtoken');
const express = require('express');

// Mock axios antes de carregar os controllers (Expo Push API)
jest.mock('axios');
const axios = require('axios');

const User = require('../../models/User');
const Subject = require('../../models/Subject');
const StudyPlan = require('../../models/StudyPlan');
const NotificationToken = require('../../models/NotificationToken');
const { jwtSecret } = require('../../config/auth');
const studyPlanRoutes = require('../../routes/studyPlanRoutes');
const internalRoutes = require('../../routes/internalRoutes');
const TestTracker = require('./tracker');

const INTERNAL_TOKEN = 'test-internal-token';

const app = express();
app.use(express.json());
app.use('/api/study-plans', studyPlanRoutes);
app.use('/api/internal', internalRoutes);

const tracker = new TestTracker();

describe('StudyPlan + internal push Integration Tests', () => {
  let student1;
  let student2;
  let professor;
  let subject;
  let authToken1;

  beforeAll(async () => {
    require('dotenv').config({ path: '.env.test' });
    process.env.INTERNAL_TOKEN = INTERNAL_TOKEN;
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
    axios.post.mockReset();

    professor = tracker.track('User', await User.create({
      role: 'professor',
      cpf: '11144477735',
      senha: 'senha123',
      nome: 'Prof. Tester',
      email: 'prof.tester@fatec.sp.gov.br',
      departamento: 'Informática',
    }));

    student1 = tracker.track('User', await User.create({
      role: 'aluno',
      cpf: '52998224725',
      senha: 'senha123',
      ra: '0050482311001',
      nome: 'João Silva Santos',
      email: 'joao.santos@fatec.sp.gov.br',
    }));

    student2 = tracker.track('User', await User.create({
      role: 'aluno',
      cpf: '98765432100',
      senha: 'senha123',
      ra: '0050482311002',
      nome: 'Maria Oliveira',
      email: 'maria.oliveira@fatec.sp.gov.br',
    }));

    subject = tracker.track('Subject', await Subject.create({
      nome: 'Algoritmos',
      codigo: 'ALG101',
      descricao: 'Fundamentos de algoritmos',
      cargaHoraria: 60,
      professor: professor._id,
      semestre: 1,
    }));

    authToken1 = jwt.sign(
      { user: { id: student1._id.toString(), role: student1.role } },
      jwtSecret,
      { expiresIn: '1h' }
    );
  });

  async function makePlan(student, overrides = {}) {
    return tracker.track('StudyPlan', await StudyPlan.create({
      student: student._id,
      subject: subject._id,
      status: 'ATENCAO',
      diagnostico: 'Precisa reforçar fundamentos.',
      topicos: ['Recursão', 'Complexidade'],
      acoes: [{ descricao: 'Resolver 5 exercícios', prazoDias: 7 }],
      cargaHoraria: 5,
      snapshot: { media: 4.5, frequencia: 75, faltas: 5, aulasTotais: 20 },
      modeloIA: 'gemini-test',
      ...overrides,
    }));
  }

  describe('GET /api/study-plans', () => {
    test('lista apenas os planos do aluno autenticado, mais recentes primeiro', async () => {
      await makePlan(student1, { diagnostico: 'antigo', createdAt: new Date('2026-01-01') });
      await makePlan(student1, { diagnostico: 'novo', createdAt: new Date('2026-05-01') });
      await makePlan(student2, { diagnostico: 'de outro aluno' });

      const res = await request(app)
        .get('/api/study-plans')
        .set('Authorization', `Bearer ${authToken1}`)
        .expect(200);

      expect(res.body).toHaveLength(2);
      expect(res.body[0].diagnostico).toBe('novo');
      expect(res.body[0].subject).toHaveProperty('nome', 'Algoritmos');
    });

    test('401 sem JWT', async () => {
      await request(app).get('/api/study-plans').expect(401);
    });
  });

  describe('GET /api/study-plans/:id', () => {
    test('retorna o plano e marca lidoEm na primeira abertura', async () => {
      const plan = await makePlan(student1);
      expect(plan.lidoEm).toBeNull();

      const res = await request(app)
        .get(`/api/study-plans/${plan._id}`)
        .set('Authorization', `Bearer ${authToken1}`)
        .expect(200);

      expect(res.body.lidoEm).not.toBeNull();

      const reloaded = await StudyPlan.findById(plan._id);
      expect(reloaded.lidoEm).not.toBeNull();
    });

    test('404 ao acessar plano de outro aluno', async () => {
      const plan = await makePlan(student2);

      await request(app)
        .get(`/api/study-plans/${plan._id}`)
        .set('Authorization', `Bearer ${authToken1}`)
        .expect(404);
    });

    test('404 para id inexistente', async () => {
      const fakeId = new mongoose.Types.ObjectId();
      await request(app)
        .get(`/api/study-plans/${fakeId}`)
        .set('Authorization', `Bearer ${authToken1}`)
        .expect(404);
    });
  });

  describe('POST /api/study-plans', () => {
    // Matricula student1 na disciplina com notas/frequência conhecidas:
    // média = (4 + 5) / 2 = 4.5 → ATENCAO; frequência = (20 - 5)/20 = 75% → ATENCAO.
    async function enrollStudent1() {
      await User.findByIdAndUpdate(student1._id, {
        materias: [
          {
            materia: subject._id,
            notas: { P1: 4, P2: 5 },
            presenca: { aulasTotais: 20, faltas: 5 },
          },
        ],
      });
    }

    const validBody = {
      subjectCode: 'ALG101',
      diagnostico: 'Reforçar fundamentos de recursão.',
      topicos: ['Recursão', 'Complexidade'],
      acoes: [{ descricao: 'Resolver 5 exercícios', prazoDias: 7 }],
      cargaHoraria: 6,
    };

    test('cria plano com geradoPor=manual e snapshot/status derivados das notas reais', async () => {
      await enrollStudent1();

      const res = await request(app)
        .post('/api/study-plans')
        .set('Authorization', `Bearer ${authToken1}`)
        .send(validBody)
        .expect(201);

      expect(res.body.geradoPor).toBe('manual');
      expect(res.body.status).toBe('ATENCAO');
      expect(res.body.snapshot).toMatchObject({
        media: 4.5,
        frequencia: 75,
        faltas: 5,
        aulasTotais: 20,
      });
      expect(res.body.subject).toHaveProperty('codigo', 'ALG101');
      expect(res.body.diagnostico).toBe(validBody.diagnostico);

      // Persistido e escopado ao aluno autenticado
      const saved = await StudyPlan.find({ student: student1._id });
      tracker.track('StudyPlan', saved);
      expect(saved).toHaveLength(1);
      expect(saved[0].student.toString()).toBe(student1._id.toString());
    });

    test('cria plano com status=OK quando o desempenho do aluno é bom', async () => {
      await User.findByIdAndUpdate(student1._id, {
        materias: [
          {
            materia: subject._id,
            notas: { P1: 8, P2: 9 },
            presenca: { aulasTotais: 20, faltas: 0 },
          },
        ],
      });

      const res = await request(app)
        .post('/api/study-plans')
        .set('Authorization', `Bearer ${authToken1}`)
        .send(validBody)
        .expect(201);

      expect(res.body.geradoPor).toBe('manual');
      expect(res.body.status).toBe('OK');
      expect(res.body.snapshot).toMatchObject({
        media: 8.5,
        frequencia: 100,
        faltas: 0,
        aulasTotais: 20,
      });

      const saved = await StudyPlan.find({ student: student1._id });
      tracker.track('StudyPlan', saved);
      expect(saved).toHaveLength(1);
      expect(saved[0].status).toBe('OK');
    });

    test('403 quando o aluno não está matriculado na disciplina', async () => {
      // student1 sem materias
      await request(app)
        .post('/api/study-plans')
        .set('Authorization', `Bearer ${authToken1}`)
        .send(validBody)
        .expect(403);

      expect(await StudyPlan.countDocuments()).toBe(0);
    });

    test('400 quando faltam campos obrigatórios', async () => {
      await enrollStudent1();
      await request(app)
        .post('/api/study-plans')
        .set('Authorization', `Bearer ${authToken1}`)
        .send({ subjectCode: 'ALG101' })
        .expect(400);
    });

    test('401 sem JWT', async () => {
      await request(app).post('/api/study-plans').send(validBody).expect(401);
    });
  });

  describe('POST /api/internal/notifications/push', () => {
    beforeEach(() => {
      axios.post.mockResolvedValue({ data: { data: [{ status: 'ok' }] } });
    });

    test('401 sem X-Internal-Token', async () => {
      await request(app)
        .post('/api/internal/notifications/push')
        .send({ studentId: student1._id.toString(), title: 't', body: 'b' })
        .expect(401);
    });

    test('400 quando faltam campos obrigatórios', async () => {
      await request(app)
        .post('/api/internal/notifications/push')
        .set('X-Internal-Token', INTERNAL_TOKEN)
        .send({ studentId: student1._id.toString() })
        .expect(400);
    });

    test('404 quando o aluno não existe', async () => {
      const fakeId = new mongoose.Types.ObjectId();
      await request(app)
        .post('/api/internal/notifications/push')
        .set('X-Internal-Token', INTERNAL_TOKEN)
        .send({ studentId: fakeId.toString(), title: 't', body: 'b' })
        .expect(404);
    });

    test('200 e envia push rico com title/body e data normalizado (type=study_plan, refId)', async () => {
      tracker.track('NotificationToken', await NotificationToken.create({
        user: student1._id,
        expoPushToken: 'ExponentPushToken[abc123]',
      }));

      await request(app)
        .post('/api/internal/notifications/push')
        .set('X-Internal-Token', INTERNAL_TOKEN)
        .send({
          studentId: student1._id.toString(),
          title: 'Plano de estudos gerado',
          body: 'Você tem um novo plano para Algoritmos',
          data: { studyPlanId: 'plan-123' },
        })
        .expect(200);

      expect(axios.post).toHaveBeenCalledTimes(1);
      const sentBody = axios.post.mock.calls[0][1];
      expect(sentBody.to).toContain('ExponentPushToken[abc123]');
      expect(sentBody.title).toBe('Plano de estudos gerado');
      expect(sentBody.body).toBe('Você tem um novo plano para Algoritmos');
      expect(sentBody.data).toMatchObject({
        type: 'study_plan',
        studyPlanId: 'plan-123',
        refId: 'plan-123',
      });
    });

    test('200 mesmo sem token registrado (não chama Expo)', async () => {
      await request(app)
        .post('/api/internal/notifications/push')
        .set('X-Internal-Token', INTERNAL_TOKEN)
        .send({ studentId: student1._id.toString(), title: 't', body: 'b' })
        .expect(200);

      expect(axios.post).not.toHaveBeenCalled();
    });
  });
});

/**
 * Integration tests for Activity endpoints
 * 
 * Tests the GET /api/activities endpoint including:
 * - Authentication requirements
 * - Response structure validation
 * - Activity filtering by authenticated student
 * - Subject population
 * - Date formatting
 * 
 * Requirements: 2.2, 7.1, 7.2, 7.3, 7.6
 */

const request = require('supertest');
const mongoose = require('mongoose');
const jwt = require('jsonwebtoken');
const express = require('express');
const User = require('../../models/User');
const Subject = require('../../models/Subject');
const Activity = require('../../models/Activity');
const { jwtSecret } = require('../../config/auth');
const activityRoutes = require('../../routes/activityRoutes');
const TestTracker = require('./tracker');

// Create Express app for testing
const app = express();
app.use(express.json());
app.use('/api/activities', activityRoutes);

const tracker = new TestTracker();

describe('Activity Integration Tests', () => {
  let testStudent1;
  let testStudent2;
  let testProfessor;
  let testSubject;
  let authToken1;
  let authToken2;
  let authTokenProf;

  beforeAll(async () => {
    // Load test environment variables
    require('dotenv').config({ path: '.env.test' });
    
    // Connect to test database
    const mongoUri = process.env.MONGODB_URI;
    if (!mongoUri) {
      throw new Error('MONGODB_URI not defined in environment');
    }
    await mongoose.connect(mongoUri);
  });

  afterAll(async () => {
    // Clean up and close connection
    await tracker.cleanup();
    await mongoose.connection.close();
  });

  beforeEach(async () => {
    // Clear collections before each test
    await tracker.cleanup();

    // Unificação role-based: professor é User com role="professor"
    testProfessor = tracker.track('User', await User.create({
      role: 'professor',
      cpf: '52998224725',
      senha: 'senha123',
      nome: 'Prof. Dra. Ana Silva',
      email: 'ana.silva@fatec.sp.gov.br',
      departamento: 'Computação',
    }));

    // Create test subject
    testSubject = tracker.track('Subject', await Subject.create({
      nome: 'Programação Web',
      codigo: 'PWB401',
      descricao: 'Disciplina sobre desenvolvimento web com tecnologias modernas',
      cargaHoraria: 80,
      semestre: 4,
      professor: testProfessor._id,
    }));

    // Create test students — student1 matriculado na disciplina (matrícula ativa)
    testStudent1 = tracker.track('User', await User.create({
      role: 'aluno',
      cpf: '11144477735', // Valid CPF for testing
      senha: 'senha123',
      ra: '0050482311001',
      nome: 'João Silva Santos',
      email: 'joao.santos@fatec.sp.gov.br',
      materias: [
        { materia: testSubject._id, presenca: { aulasTotais: 80, faltas: 0 } },
      ],
    }));

    testStudent2 = tracker.track('User', await User.create({
      role: 'aluno',
      cpf: '15350946056', // CPF válido matematicamente (calculado pelo algoritmo)
      senha: 'senha123',
      ra: '0050482311002',
      nome: 'Maria Oliveira',
      email: 'maria.oliveira@fatec.sp.gov.br',
    }));

    // Create activities for student 1
    tracker.track('Activity', await Activity.create([
      {
        title: 'Prova P3 - Programação Web',
        type: 'exam',
        date: new Date('2025-12-15'),
        subject: testSubject._id,
        student: testStudent1._id,
        description: 'Prova sobre React e Node.js',
      },
      {
        title: 'Trabalho Final',
        type: 'assignment',
        date: new Date('2025-12-20'),
        subject: testSubject._id,
        student: testStudent1._id,
        description: 'Desenvolvimento de aplicação web completa',
      },
    ]));

    // Create activity for student 2
    tracker.track('Activity', await Activity.create({
      title: 'Apresentação do Projeto',
      type: 'presentation',
      date: new Date('2025-12-18'),
      subject: testSubject._id,
      student: testStudent2._id,
    }));

    // Generate JWT tokens
    const payload1 = {
      user: {
        id: testStudent1._id.toString(),
        role: testStudent1.role,
      },
    };
    authToken1 = jwt.sign(payload1, jwtSecret, { expiresIn: '1h' });

    const payload2 = {
      user: {
        id: testStudent2._id.toString(),
        role: testStudent2.role,
      },
    };
    authToken2 = jwt.sign(payload2, jwtSecret, { expiresIn: '1h' });

    const payloadProf = {
      user: {
        id: testProfessor._id.toString(),
        role: testProfessor.role,
      },
    };
    authTokenProf = jwt.sign(payloadProf, jwtSecret, { expiresIn: '1h' });
  });

  describe('GET /api/activities', () => {
    test('should return 401 without authentication token', async () => {
      const response = await request(app)
        .get('/api/activities')
        .expect(401);

      expect(response.body).toHaveProperty('message');
      expect(response.body.message).toContain('Token');
    });

    test('should return 401 with invalid token', async () => {
      const response = await request(app)
        .get('/api/activities')
        .set('Authorization', 'Bearer invalid-token')
        .expect(401);

      expect(response.body).toHaveProperty('message');
      expect(response.body.message).toContain('inválido');
    });

    test('should return only activities for authenticated student', async () => {
      const response = await request(app)
        .get('/api/activities')
        .set('Authorization', `Bearer ${authToken1}`)
        .expect(200);

      // Student 1 should have 2 activities (Requirement 2.2)
      expect(Array.isArray(response.body)).toBe(true);
      expect(response.body).toHaveLength(2);

      // Verify all activities belong to student 1
      response.body.forEach(activity => {
        expect(activity.title).toMatch(/Prova P3|Trabalho Final/);
      });
    });

    test('should not return activities from other students', async () => {
      const response = await request(app)
        .get('/api/activities')
        .set('Authorization', `Bearer ${authToken2}`)
        .expect(200);

      // Student 2 should have 1 activity
      expect(response.body).toHaveLength(1);
      expect(response.body[0].title).toBe('Apresentação do Projeto');
    });

    test('should return activities with correct structure', async () => {
      const response = await request(app)
        .get('/api/activities')
        .set('Authorization', `Bearer ${authToken1}`)
        .expect(200);

      const activity = response.body[0];

      // Validate response structure (Requirement 7.6)
      expect(activity).toHaveProperty('id');
      expect(activity).toHaveProperty('title');
      expect(activity).toHaveProperty('subject');
      expect(activity).toHaveProperty('date');
      expect(activity).toHaveProperty('type');
      expect(activity).toHaveProperty('description');
    });

    test('should populate subject information correctly', async () => {
      const response = await request(app)
        .get('/api/activities')
        .set('Authorization', `Bearer ${authToken1}`)
        .expect(200);

      const activity = response.body[0];

      // Subject should be populated with name (Requirement 2.2)
      expect(activity.subject).toBe('Programação Web');
    });

    test('should format date correctly', async () => {
      const response = await request(app)
        .get('/api/activities')
        .set('Authorization', `Bearer ${authToken1}`)
        .expect(200);

      const activity = response.body[0];

      // Date should be in YYYY-MM-DD format (Requirement 7.6)
      expect(activity.date).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(activity.date).toBe('2025-12-15');
    });

    test('should return activities sorted by date', async () => {
      const response = await request(app)
        .get('/api/activities')
        .set('Authorization', `Bearer ${authToken1}`)
        .expect(200);

      // Activities should be sorted by date ascending (Requirement 7.2)
      expect(response.body[0].date).toBe('2025-12-15');
      expect(response.body[1].date).toBe('2025-12-20');
    });

    test('should include all activity types', async () => {
      const response = await request(app)
        .get('/api/activities')
        .set('Authorization', `Bearer ${authToken1}`)
        .expect(200);

      const types = response.body.map(a => a.type);
      expect(types).toContain('exam');
      expect(types).toContain('assignment');
    });

    test('should handle student with no activities', async () => {
      // Create new student with no activities
      const newStudent = tracker.track('User', await User.create({
        role: 'aluno',
        cpf: '98765432100', // CPF fictício; validação de formato é feita no controller, não no model
        senha: 'senha123',
        ra: '0050482311003',
        nome: 'Pedro Costa',
        email: 'pedro.costa@fatec.sp.gov.br',
      }));

      const payload = {
        user: {
          id: newStudent._id.toString(),
          role: newStudent.role,
        },
      };
      const token = jwt.sign(payload, jwtSecret, { expiresIn: '1h' });

      const response = await request(app)
        .get('/api/activities')
        .set('Authorization', `Bearer ${token}`)
        .expect(200);

      expect(Array.isArray(response.body)).toBe(true);
      expect(response.body).toHaveLength(0);
    });

    test('should include optional description field', async () => {
      const response = await request(app)
        .get('/api/activities')
        .set('Authorization', `Bearer ${authToken1}`)
        .expect(200);

      const activityWithDescription = response.body.find(
        a => a.title === 'Prova P3 - Programação Web'
      );

      expect(activityWithDescription.description).toBe('Prova sobre React e Node.js');
    });

    test('should handle missing subject gracefully', async () => {
      // Insere diretamente via driver para simular documento órfão pré-existente
      // (bypass do pre-save hook — FK validation bloqueia Activity.create com subject inválido)
      const invalidSubjectId = new mongoose.Types.ObjectId();
      const inserted = await Activity.collection.insertOne({
        title: 'Atividade sem disciplina',
        type: 'exam',
        date: new Date('2025-12-25'),
        subject: invalidSubjectId,
        student: testStudent1._id,
        createdAt: new Date(),
        updatedAt: new Date(),
      });
      tracker.track('Activity', inserted.insertedId);

      const response = await request(app)
        .get('/api/activities')
        .set('Authorization', `Bearer ${authToken1}`)
        .expect(200);

      const activityWithoutSubject = response.body.find(
        a => a.title === 'Atividade sem disciplina'
      );

      expect(activityWithoutSubject).toBeDefined();
      expect(activityWithoutSubject.subject).toBe('Disciplina não encontrada');
    });
  });

  describe('POST /api/activities', () => {
    test('should create activity with valid data', async () => {
      const newActivity = {
        title: 'Nova Prova',
        type: 'exam',
        date: '2025-12-30',
        subject: testSubject._id.toString(),
        description: 'Prova final',
      };

      const response = await request(app)
        .post('/api/activities')
        .set('Authorization', `Bearer ${authToken1}`)
        .send(newActivity)
        .expect(201);

      tracker.track('Activity', response.body.id);

      expect(response.body).toHaveProperty('id');
      expect(response.body.title).toBe('Nova Prova');
      expect(response.body.type).toBe('exam');
      expect(response.body.subject).toBe('Programação Web');
    });

    test('should return 400 with missing required fields', async () => {
      const invalidActivity = {
        title: 'Atividade Incompleta',
        // Missing type, date, subject
      };

      const response = await request(app)
        .post('/api/activities')
        .set('Authorization', `Bearer ${authToken1}`)
        .send(invalidActivity)
        .expect(400);

      expect(response.body).toHaveProperty('message');
      expect(response.body.message).toContain('obrigatórios');
    });

    test('should return 400 with invalid activity type', async () => {
      const invalidActivity = {
        title: 'Atividade Inválida',
        type: 'invalid-type',
        date: '2025-12-30',
        subject: testSubject._id.toString(),
      };

      const response = await request(app)
        .post('/api/activities')
        .set('Authorization', `Bearer ${authToken1}`)
        .send(invalidActivity)
        .expect(400);

      expect(response.body).toHaveProperty('message');
      expect(response.body.message).toContain('inválido');
    });

    test('should return 400 when subject does not exist (FK validation)', async () => {
      const nonExistentSubjectId = new mongoose.Types.ObjectId();
      const newActivity = {
        title: 'Atividade com Disciplina Inexistente',
        type: 'exam',
        date: '2025-12-30',
        subject: nonExistentSubjectId.toString(),
      };

      const response = await request(app)
        .post('/api/activities')
        .set('Authorization', `Bearer ${authToken1}`)
        .send(newActivity)
        .expect(400);

      expect(response.body.message).toBe('Disciplina não existe');
    });
  });

  describe('PUT /api/activities/:id', () => {
    test('should return 400 when updating activity with non-existent subject (FK validation)', async () => {
      const activity = tracker.track('Activity', await Activity.create({
        title: 'Atividade para Update FK',
        type: 'exam',
        date: new Date('2025-12-30'),
        subject: testSubject._id,
        student: testStudent1._id,
      }));

      const response = await request(app)
        .put(`/api/activities/${activity._id}`)
        .set('Authorization', `Bearer ${authToken1}`)
        .send({ subject: new mongoose.Types.ObjectId().toString() })
        .expect(400);

      expect(response.body.message).toBe('Disciplina não existe');
    });
  });

  describe('Atividades da turma (broadcast)', () => {
    test('professor cria atividade da turma (student=null), visível a alunos matriculados', async () => {
      // Professor cria → atividade da turma (sem student no body)
      const created = await request(app)
        .post('/api/activities')
        .set('Authorization', `Bearer ${authTokenProf}`)
        .send({
          title: 'Seminário da Turma',
          type: 'presentation',
          date: '2025-12-22',
          subject: testSubject._id.toString(),
        })
        .expect(201);

      tracker.track('Activity', created.body.id);

      expect(created.body.subject).toBe('Programação Web');

      // Persistida sem dono (student=null)
      const inDb = await Activity.findOne({ title: 'Seminário da Turma' });
      expect(inDb.student).toBeNull();

      // Aluno matriculado vê a atividade da turma + as 2 pessoais dele
      const list = await request(app)
        .get('/api/activities')
        .set('Authorization', `Bearer ${authToken1}`)
        .expect(200);

      const titles = list.body.map((a) => a.title);
      expect(titles).toContain('Seminário da Turma');
      expect(list.body).toHaveLength(3);
    });

    test('aluno NÃO matriculado não vê a atividade da turma', async () => {
      // student2 não está matriculado em testSubject
      tracker.track('Activity', await Activity.create({
        title: 'Aula Extra da Turma',
        type: 'assignment',
        date: new Date('2025-12-23'),
        subject: testSubject._id,
        student: null,
      }));

      const list = await request(app)
        .get('/api/activities')
        .set('Authorization', `Bearer ${authToken2}`)
        .expect(200);

      const titles = list.body.map((a) => a.title);
      expect(titles).not.toContain('Aula Extra da Turma');
      expect(list.body).toHaveLength(1); // apenas a atividade pessoal dele
    });

    test('aluno não pode deletar atividade da turma (403)', async () => {
      const classActivity = tracker.track('Activity', await Activity.create({
        title: 'Atividade da Turma Protegida',
        type: 'exam',
        date: new Date('2025-12-24'),
        subject: testSubject._id,
        student: null,
      }));

      await request(app)
        .delete(`/api/activities/${classActivity._id}`)
        .set('Authorization', `Bearer ${authToken1}`)
        .expect(403);
    });

    test('professor pode deletar atividade da turma', async () => {
      const classActivity = tracker.track('Activity', await Activity.create({
        title: 'Atividade da Turma Removível',
        type: 'exam',
        date: new Date('2025-12-25'),
        subject: testSubject._id,
        student: null,
      }));

      await request(app)
        .delete(`/api/activities/${classActivity._id}`)
        .set('Authorization', `Bearer ${authTokenProf}`)
        .expect(200);

      const inDb = await Activity.findById(classActivity._id);
      expect(inDb).toBeNull();
    });
  });
});

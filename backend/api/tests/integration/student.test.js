/**
 * Integration tests for Student endpoints
 * 
 * Tests the GET /api/student endpoint including:
 * - Response structure validation
 * - Authentication requirements
 * - Aggregate data calculations (average grade, attendance rate)
 * - Field mapping from database to frontend format
 * 
 * Requirements: 1.3, 1.5, 7.1, 7.2, 7.3, 7.6
 */

const request = require('supertest');
const mongoose = require('mongoose');
const jwt = require('jsonwebtoken');
const express = require('express');
const User = require('../../models/User');
const Course = require('../../models/Course');
const Subject = require('../../models/Subject');
const { jwtSecret } = require('../../config/auth');
const studentRoutes = require('../../routes/studentRoutes');
const auth = require('../../middlewares/auth');
const TestTracker = require('./tracker');

// Create Express app for testing
const app = express();
app.use(express.json());
app.use('/api/student', auth, studentRoutes);

const tracker = new TestTracker();

describe('Student Integration Tests', () => {
  let testStudent;
  let testCourse;
  let testSubject1;
  let testSubject2;
  let authToken;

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

    // Create test course
    testCourse = tracker.track('Course', await Course.create({
      nome: 'Análise e Desenvolvimento de Sistemas',
      codigo: 'ADS',
      descricao: 'Curso de tecnologia focado em desenvolvimento de sistemas',
      duracao: 6,
      materias: [],
    }));

    // Unificação role-based: professor é User com role="professor"
    const prof1 = tracker.track('User', await User.create({
      role: 'professor',
      cpf: '52998224725',
      senha: 'senha123',
      nome: 'Prof. Dr. Carlos Mendes',
      email: 'carlos.mendes@fatec.sp.gov.br',
      departamento: 'Computação',
    }));
    const prof2 = tracker.track('User', await User.create({
      role: 'professor',
      cpf: '15350946056',
      senha: 'senha123',
      nome: 'Prof. Dra. Ana Silva',
      email: 'ana.silva@fatec.sp.gov.br',
      departamento: 'Computação',
    }));

    // Create test subjects
    testSubject1 = tracker.track('Subject', await Subject.create({
      nome: 'Banco de Dados',
      codigo: 'BDD301',
      descricao: 'Disciplina sobre modelagem e gerenciamento de bancos de dados',
      cargaHoraria: 80,
      semestre: 3,
      professor: prof1._id,
    }));

    testSubject2 = tracker.track('Subject', await Subject.create({
      nome: 'Programação Web',
      codigo: 'PWB401',
      descricao: 'Disciplina sobre desenvolvimento web com tecnologias modernas',
      cargaHoraria: 80,
      semestre: 4,
      professor: prof2._id,
    }));

    // Create test student with grades and attendance
    testStudent = tracker.track('User', await User.create({
      role: 'aluno',
      cpf: '11144477735', // Valid CPF for testing
      senha: 'senha123',
      ra: '0050482311001',
      nome: 'João Silva Santos',
      email: 'joao.santos@fatec.sp.gov.br',
      curso: testCourse._id,
      fotoPerfil: 'https://example.com/photo.jpg',
      materias: [
        {
          materia: testSubject1._id,
          notas: {
            P1: 8.5,
            P2: 7.0,
            T: 9.0,
            P3: null,
          },
          presenca: {
            aulasTotais: 40,
            faltas: 3,
          },
        },
        {
          materia: testSubject2._id,
          notas: {
            P1: 9.0,
            P2: 8.5,
            T: null,
            P3: 7.5,
          },
          presenca: {
            aulasTotais: 40,
            faltas: 2,
          },
        },
      ],
    }));

    // Generate JWT token for authentication
    const payload = {
      user: {
        id: testStudent._id.toString(),
        role: testStudent.role,
      },
    };
    authToken = jwt.sign(payload, jwtSecret, { expiresIn: '1h' });
  });

  describe('GET /api/student', () => {
    test('should return 401 without authentication token', async () => {
      const response = await request(app)
        .get('/api/student')
        .expect(401);

      expect(response.body).toHaveProperty('message');
      expect(response.body.message).toContain('Token');
    });

    test('should return 401 with invalid token', async () => {
      const response = await request(app)
        .get('/api/student')
        .set('Authorization', 'Bearer invalid-token')
        .expect(401);

      expect(response.body).toHaveProperty('message');
      expect(response.body.message).toContain('inválido');
    });

    test('should return student data with correct structure', async () => {
      const response = await request(app)
        .get('/api/student')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      // Validate response structure (Requirement 1.5, 7.6)
      expect(response.body).toHaveProperty('name');
      expect(response.body).toHaveProperty('ra');
      expect(response.body).toHaveProperty('email');
      expect(response.body).toHaveProperty('profilePhoto');
      expect(response.body).toHaveProperty('courseProgress');
      expect(response.body).toHaveProperty('courseName');
      expect(response.body).toHaveProperty('averageGrade');
      expect(response.body).toHaveProperty('attendanceRate');
      expect(response.body).toHaveProperty('totalAbsences');
      expect(response.body).toHaveProperty('totalSubjects');
      expect(response.body).toHaveProperty('subjects');
      expect(Array.isArray(response.body.subjects)).toBe(true);
    });

    test('should map database fields to frontend format correctly', async () => {
      const response = await request(app)
        .get('/api/student')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      // Validate field mapping (Requirement 1.5)
      expect(response.body.name).toBe('João Silva Santos');
      expect(response.body.ra).toBe('0050482311001');
      expect(response.body.email).toBe('joao.santos@fatec.sp.gov.br');
      expect(response.body.profilePhoto).toBe('https://example.com/photo.jpg');
      // PRD 04: courseProgress agora é calculado on-the-fly como
       // round(materiasComP1+P2+P3 / total * 100). Dos dois subjects de teste,
       // apenas o segundo (P1, P2, P3 não-nulos) é "completo" → 1/2 = 50%.
      expect(response.body.courseProgress).toBe(50);
      expect(response.body.courseName).toBe('Análise e Desenvolvimento de Sistemas');
      expect(response.body.totalSubjects).toBe(2);
    });

    test('should calculate average grade correctly', async () => {
      const response = await request(app)
        .get('/api/student')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      // Expected calculation (Requirement 1.3):
      // Subject 1: P1=8.5, P2=7.0, T=9.0 (3 grades)
      // Subject 2: P1=9.0, P2=8.5, P3=7.5 (3 grades)
      // Total: (8.5 + 7.0 + 9.0 + 9.0 + 8.5 + 7.5) / 6 = 49.5 / 6 = 8.25
      expect(response.body.averageGrade).toBe(8.25);
    });

    test('should calculate attendance rate correctly', async () => {
      const response = await request(app)
        .get('/api/student')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      // Expected calculation (Requirement 1.3):
      // Total classes: 40 + 40 = 80
      // Total absences: 3 + 2 = 5
      // Attendance rate: ((80 - 5) / 80) * 100 = 93.75%
      expect(response.body.attendanceRate).toBe(93.75);
      expect(response.body.totalAbsences).toBe(5);
    });

    test('should return subjects with correct structure', async () => {
      const response = await request(app)
        .get('/api/student')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(response.body.subjects).toHaveLength(2);

      const subject = response.body.subjects[0];
      expect(subject).toHaveProperty('subject');
      expect(subject.subject).toHaveProperty('name');
      expect(subject.subject).toHaveProperty('code');
      expect(subject).toHaveProperty('grades');
      expect(subject.grades).toHaveProperty('P1');
      expect(subject.grades).toHaveProperty('P2');
      expect(subject.grades).toHaveProperty('T');
      expect(subject.grades).toHaveProperty('P3');
      expect(subject).toHaveProperty('attendance');
      expect(subject.attendance).toHaveProperty('totalClasses');
      expect(subject.attendance).toHaveProperty('absences');
      expect(subject).toHaveProperty('professor');
    });

    test('should populate subject details correctly', async () => {
      const response = await request(app)
        .get('/api/student')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      const bankoDeDados = response.body.subjects.find(
        s => s.subject.code === 'BDD301'
      );

      expect(bankoDeDados).toBeDefined();
      expect(bankoDeDados.subject.name).toBe('Banco de Dados');
      expect(bankoDeDados.subject.code).toBe('BDD301');
      expect(bankoDeDados.professor).toBe('Prof. Dr. Carlos Mendes');
      expect(bankoDeDados.grades.P1).toBe(8.5);
      expect(bankoDeDados.grades.P2).toBe(7.0);
      expect(bankoDeDados.grades.T).toBe(9.0);
      expect(bankoDeDados.grades.P3).toBeNull();
      expect(bankoDeDados.attendance.totalClasses).toBe(40);
      expect(bankoDeDados.attendance.absences).toBe(3);
    });

    test('should handle student with no grades correctly', async () => {
      // Create student with no grades
      const studentNoGrades = tracker.track('User', await User.create({
        role: 'aluno',
        cpf: '39053344705', // Valid CPF for testing
        senha: 'senha123',
        ra: '0050482311002',
        nome: 'Maria Oliveira',
        email: 'maria.oliveira@fatec.sp.gov.br',
        curso: testCourse._id,
        fotoPerfil: '',
        materias: [],
      }));

      const payload = {
        user: {
          id: studentNoGrades._id.toString(),
          role: studentNoGrades.role,
        },
      };
      const token = jwt.sign(payload, jwtSecret, { expiresIn: '1h' });

      const response = await request(app)
        .get('/api/student')
        .set('Authorization', `Bearer ${token}`)
        .expect(200);

      expect(response.body.averageGrade).toBe(0);
      expect(response.body.attendanceRate).toBe(0);
      expect(response.body.totalAbsences).toBe(0);
      expect(response.body.totalSubjects).toBe(0);
    });

    test('should exclude sensitive fields from response', async () => {
      const response = await request(app)
        .get('/api/student')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      // Should not include sensitive fields (Requirement 7.6)
      expect(response.body).not.toHaveProperty('senha');
      expect(response.body).not.toHaveProperty('cpf');
      expect(response.body).not.toHaveProperty('password');
    });
  });

  describe('GET /api/student/:id', () => {
    let adminToken;

    beforeEach(async () => {
      const admin = tracker.track('User', await User.create({
        role: 'admin',
        cpf: '86288366757',
        senha: 'password123',
        nome: 'Admin Teste',
        email: 'admin.teste@fatec.sp.gov.br',
      }));
      adminToken = jwt.sign({ user: { id: admin._id.toString() } }, jwtSecret, { expiresIn: '1h' });
    });

    test('should return student details by ID', async () => {
      const response = await request(app)
        .get(`/api/student/${testStudent._id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      expect(response.body._id).toBe(testStudent._id.toString());
      expect(response.body.nome).toBe('João Silva Santos');
      expect(response.body.curso._id).toBe(testCourse._id.toString());
      expect(response.body.materias).toHaveLength(2);
      expect(response.body.materias[0].materia.nome).toBe('Banco de Dados');
    });

    test('should return professor details with departamento and subjectsTaught', async () => {
      const profUser = tracker.track('User', await User.create({
        role: 'professor',
        cpf: '12345678909',
        senha: 'password123',
        nome: 'Professor Teste',
        email: 'prof.teste@fatec.sp.gov.br',
        departamento: 'Eletrônica',
      }));

      // Subject lecionada por este professor
      tracker.track('Subject', await Subject.create({
        nome: 'Eletrônica Digital',
        codigo: 'ELD201',
        descricao: 'Fundamentos de eletrônica digital',
        cargaHoraria: 60,
        semestre: 2,
        professor: profUser._id,
      }));

      const response = await request(app)
        .get(`/api/student/${profUser._id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      expect(response.body._id).toBe(profUser._id.toString());
      expect(response.body.role).toBe('professor');
      expect(response.body.departamento).toBe('Eletrônica');
      expect(response.body).toHaveProperty('subjectsTaught');
      expect(Array.isArray(response.body.subjectsTaught)).toBe(true);
      expect(response.body.subjectsTaught).toHaveLength(1);
      expect(response.body.subjectsTaught[0].codigo).toBe('ELD201');
    });

    test('should return 404 for non-existing user', async () => {
      const nonExistingId = new mongoose.Types.ObjectId();
      await request(app)
        .get(`/api/student/${nonExistingId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(404);
    });
  });
});


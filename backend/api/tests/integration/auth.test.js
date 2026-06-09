/**
 * Integration tests for Authentication endpoints
 * 
 * Tests the POST /api/auth/login endpoint including:
 * - Successful login with valid credentials
 * - Failed login with invalid credentials
 * - Input validation (CPF format, required fields)
 * - JWT token generation
 * - Security measures (password hashing)
 * 
 * Requirements: 7.1, 7.3, 7.4, 7.6
 */

const request = require('supertest');
const mongoose = require('mongoose');
const jwt = require('jsonwebtoken');
const express = require('express');
const User = require('../../models/User');
const Course = require('../../models/Course');
const { jwtSecret } = require('../../config/auth');
const authRoutes = require('../../routes/authRoutes');
const TestTracker = require('./tracker');

const tracker = new TestTracker();

// Create Express app for testing
const app = express();
app.use(express.json());
app.use('/api/auth', authRoutes);

describe('Authentication Integration Tests', () => {
  let testCourse;
  let testUser;
  const validCPF = '11144477735'; // Valid CPF for testing
  const validPassword = 'senha123';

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
      descricao: 'Curso de tecnologia',
      duracao: 6,
      materias: [],
    }));

    // Create test user (password will be hashed automatically by the model)
    testUser = tracker.track('User', await User.create({
      role: 'aluno',
      cpf: validCPF,
      senha: validPassword,
      ra: '0050482311001',
      nome: 'João Silva Santos',
      email: 'joao.santos@fatec.sp.gov.br',
      curso: testCourse._id,
      materias: [],
    }));
  });

  describe('POST /api/auth/login', () => {
    test('should login successfully with valid credentials', async () => {
      const response = await request(app)
        .post('/api/auth/login')
        .send({
          cpf: validCPF,
          senha: validPassword,
        })
        .expect(200);

      // Should return a token
      expect(response.body).toHaveProperty('token');
      expect(typeof response.body.token).toBe('string');
      expect(response.body.token.length).toBeGreaterThan(0);
    });

    test('should return valid JWT token that can be decoded', async () => {
      const response = await request(app)
        .post('/api/auth/login')
        .send({
          cpf: validCPF,
          senha: validPassword,
        })
        .expect(200);

      const token = response.body.token;
      
      // Verify token can be decoded
      const decoded = jwt.verify(token, jwtSecret);
      expect(decoded).toHaveProperty('user');
      expect(decoded.user).toHaveProperty('id');
      expect(decoded.user.id).toBe(testUser._id.toString());
    });

    test('should fail with invalid CPF', async () => {
      const response = await request(app)
        .post('/api/auth/login')
        .send({
          cpf: '99999999999', // Invalid CPF (fails validation)
          senha: validPassword,
        })
        .expect(400);

      expect(response.body).toHaveProperty('message');
      expect(response.body.message).toBe('Formato de CPF inválido.');
      expect(response.body).not.toHaveProperty('token');
    });

    test('should fail with invalid password', async () => {
      const response = await request(app)
        .post('/api/auth/login')
        .send({
          cpf: validCPF,
          senha: 'senhaErrada',
        })
        .expect(401);

      expect(response.body).toHaveProperty('message');
      expect(response.body.message).toBe('CPF ou senha inválidos.');
      expect(response.body).not.toHaveProperty('token');
    });

    test('should fail with missing CPF', async () => {
      const response = await request(app)
        .post('/api/auth/login')
        .send({
          senha: validPassword,
        })
        .expect(400);

      expect(response.body).toHaveProperty('message');
      expect(response.body.message).toBe('CPF e senha são obrigatórios.');
    });

    test('should fail with missing password', async () => {
      const response = await request(app)
        .post('/api/auth/login')
        .send({
          cpf: validCPF,
        })
        .expect(400);

      expect(response.body).toHaveProperty('message');
      expect(response.body.message).toBe('CPF e senha são obrigatórios.');
    });

    test('should fail with empty CPF', async () => {
      const response = await request(app)
        .post('/api/auth/login')
        .send({
          cpf: '',
          senha: validPassword,
        })
        .expect(400);

      expect(response.body).toHaveProperty('message');
      expect(response.body.message).toBe('CPF e senha são obrigatórios.');
    });

    test('should fail with empty password', async () => {
      const response = await request(app)
        .post('/api/auth/login')
        .send({
          cpf: validCPF,
          senha: '',
        })
        .expect(400);

      expect(response.body).toHaveProperty('message');
      expect(response.body.message).toBe('CPF e senha são obrigatórios.');
    });

    test('should fail with invalid CPF format', async () => {
      const response = await request(app)
        .post('/api/auth/login')
        .send({
          cpf: '123', // Invalid format
          senha: validPassword,
        })
        .expect(400);

      expect(response.body).toHaveProperty('message');
      expect(response.body.message).toBe('Formato de CPF inválido.');
    });

    test('should fail with CPF containing letters', async () => {
      const response = await request(app)
        .post('/api/auth/login')
        .send({
          cpf: '111.444.777-3A', // Contains letter
          senha: validPassword,
        })
        .expect(400);

      expect(response.body).toHaveProperty('message');
      expect(response.body.message).toBe('Formato de CPF inválido.');
    });

    test('should accept CPF with formatting (dots and dash)', async () => {
      // First create a user with formatted CPF
      tracker.track('User', await User.create({
        role: 'aluno',
        cpf: '111.444.777-35',
        senha: validPassword,
        ra: '0050482311003',
        nome: 'Test User Formatted',
        email: 'test.formatted@fatec.sp.gov.br',
        curso: testCourse._id,
        materias: [],
      }));

      const response = await request(app)
        .post('/api/auth/login')
        .send({
          cpf: '111.444.777-35', // Formatted CPF
          senha: validPassword,
        })
        .expect(200);

      expect(response.body).toHaveProperty('token');
    });

    test('should accept CPF without formatting', async () => {
      const response = await request(app)
        .post('/api/auth/login')
        .send({
          cpf: validCPF, // Unformatted CPF
          senha: validPassword,
        })
        .expect(200);

      expect(response.body).toHaveProperty('token');
    });

    test('should not expose password in any response', async () => {
      // Test successful login
      const successResponse = await request(app)
        .post('/api/auth/login')
        .send({
          cpf: validCPF,
          senha: validPassword,
        })
        .expect(200);

      expect(successResponse.body).not.toHaveProperty('senha');
      expect(successResponse.body).not.toHaveProperty('password');

      // Test failed login
      const failResponse = await request(app)
        .post('/api/auth/login')
        .send({
          cpf: validCPF,
          senha: 'wrongPassword',
        })
        .expect(401);

      expect(failResponse.body).not.toHaveProperty('senha');
      expect(failResponse.body).not.toHaveProperty('password');
    });

    test('should work for different user roles', async () => {
      // Create a professor user (password will be hashed automatically)
      const professorUser = tracker.track('User', await User.create({
        role: 'professor',
        cpf: '52998224725', // Valid CPF
        senha: 'profSenha123',
        ra: '0050482311002',
        nome: 'Prof. Maria Silva',
        email: 'maria.silva@fatec.sp.gov.br',
        curso: testCourse._id,
        departamento: 'Computação',
        materias: [],
      }));

      const response = await request(app)
        .post('/api/auth/login')
        .send({
          cpf: '52998224725',
          senha: 'profSenha123',
        })
        .expect(200);

      expect(response.body).toHaveProperty('token');

      // Verify token contains correct user ID
      const decoded = jwt.verify(response.body.token, jwtSecret);
      expect(decoded.user.id).toBe(professorUser._id.toString());
    });

    test('should generate different tokens for different login sessions', async () => {
      const response1 = await request(app)
        .post('/api/auth/login')
        .send({
          cpf: validCPF,
          senha: validPassword,
        })
        .expect(200);

      // Wait a moment to ensure different timestamp (1 second for JWT iat precision)
      await new Promise(resolve => setTimeout(resolve, 1100));

      const response2 = await request(app)
        .post('/api/auth/login')
        .send({
          cpf: validCPF,
          senha: validPassword,
        })
        .expect(200);

      // Tokens should be different (due to different iat - issued at time)
      expect(response1.body.token).not.toBe(response2.body.token);
    });

    test('should handle case-sensitive password correctly', async () => {
      const response = await request(app)
        .post('/api/auth/login')
        .send({
          cpf: validCPF,
          senha: 'SENHA123', // Different case
        })
        .expect(401);

      expect(response.body.message).toBe('CPF ou senha inválidos.');
    });

    test('should not reveal whether CPF or password is wrong', async () => {
      // Create another user to test with valid CPF but wrong password
      tracker.track('User', await User.create({
        role: 'aluno',
        cpf: '52998224725',
        senha: 'correctPassword',
        ra: '0050482311004',
        nome: 'Another User',
        email: 'another@fatec.sp.gov.br',
        curso: testCourse._id,
        materias: [],
      }));

      // Wrong CPF (but valid format)
      const response1 = await request(app)
        .post('/api/auth/login')
        .send({
          cpf: '12345678909', // Valid CPF format but user doesn't exist
          senha: validPassword,
        })
        .expect(401);

      // Wrong password
      const response2 = await request(app)
        .post('/api/auth/login')
        .send({
          cpf: '52998224725',
          senha: 'wrongPassword',
        })
        .expect(401);

      // Both should return the same generic message for security
      expect(response1.body.message).toBe(response2.body.message);
      expect(response1.body.message).toBe('CPF ou senha inválidos.');
    });
  });
});

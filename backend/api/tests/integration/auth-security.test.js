/**
 * Security integration tests — authentication hardening
 *
 * Covers:
 * (a) GET /api/student/all sem Authorization → 401
 * (b) 6ª tentativa de login inválida → 429 (rate limit)
 * (c) Login com CPF 11111111111 em NODE_ENV=production → 400
 */

const request = require('supertest');
const mongoose = require('mongoose');
const express = require('express');
const User = require('../../models/User');
const Course = require('../../models/Course');
const studentRoutes = require('../../routes/studentRoutes');
const authRoutes = require('../../routes/authRoutes');

// App para testes de rota protegida (auth já está nas rotas)
const studentApp = express();
studentApp.use(express.json());
studentApp.use('/api/student', studentRoutes);

// App compartilhado para teste do backdoor CPF
const authApp = express();
authApp.use(express.json());
authApp.use('/api/auth', authRoutes);

describe('Auth Security Tests', () => {
  const validCPF = '11144477735';

  beforeAll(async () => {
    require('dotenv').config({ path: '.env.test' });
    const mongoUri = process.env.MONGODB_URI;
    if (!mongoUri) throw new Error('MONGODB_URI not defined in environment');
    await mongoose.connect(mongoUri);
  });

  afterAll(async () => {
    await User.deleteMany({});
    await Course.deleteMany({});
    await mongoose.connection.close();
  });

  beforeEach(async () => {
    await User.deleteMany({});
    await Course.deleteMany({});
    await Course.create({
      nome: 'Análise e Desenvolvimento de Sistemas',
      codigo: 'ADS',
      descricao: 'Curso de tecnologia',
      duracao: 6,
      materias: [],
    });
  });

  describe('(a) GET /api/student/all sem token', () => {
    test('deve retornar 401', async () => {
      const res = await request(studentApp)
        .get('/api/student/all')
        .expect(401);
      expect(res.body).toHaveProperty('message');
    });
  });

  describe('(c) Backdoor CPF bloqueado em produção', () => {
    test('retorna 400 para CPF 11111111111 quando NODE_ENV=production', async () => {
      const originalEnv = process.env.NODE_ENV;
      process.env.NODE_ENV = 'production';
      try {
        const res = await request(authApp)
          .post('/api/auth/login')
          .send({ cpf: '11111111111', senha: 'qualquer' })
          .expect(400);
        expect(res.body).toHaveProperty('message');
        expect(res.body.message).toBe('Formato de CPF inválido.');
      } finally {
        process.env.NODE_ENV = originalEnv;
      }
    });
  });

  describe('(b) Rate limit no login', () => {
    let rateLimitApp;

    beforeAll(() => {
      // Módulo isolado para garantir loginLimiter com contador zerado
      jest.isolateModules(() => {
        const e = require('express');
        const freshAuthRoutes = require('../../routes/authRoutes');
        rateLimitApp = e();
        rateLimitApp.use(e.json());
        rateLimitApp.use('/api/auth', freshAuthRoutes);
      });
    });

    test('deve retornar 429 na 6ª tentativa inválida', async () => {
      for (let i = 0; i < 5; i++) {
        await request(rateLimitApp)
          .post('/api/auth/login')
          .send({ cpf: validCPF, senha: 'senhaErrada' });
      }
      const res = await request(rateLimitApp)
        .post('/api/auth/login')
        .send({ cpf: validCPF, senha: 'senhaErrada' })
        .expect(429);
      expect(res.body).toHaveProperty('message');
    });
  });
});

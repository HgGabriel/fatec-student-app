/**
 * Security integration tests — authentication hardening
 *
 * Covers:
 * (a) GET /api/student/all sem Authorization → 401
 * (b) 6ª tentativa de login inválida → 429 (rate limit)
 * (c) Login com CPF 11111111111 em NODE_ENV=production → 400
 * (d) Login de admin → token → GET /api/student/all → 200 (caminho positivo)
 * (e) Limite de login vale para o CPF, qualquer que seja a pontuação
 */

const request = require('supertest');
const mongoose = require('mongoose');
const express = require('express');
const User = require('../../models/User');
const Course = require('../../models/Course');
const studentRoutes = require('../../routes/studentRoutes');
const authRoutes = require('../../routes/authRoutes');
const authController = require('../../controllers/authController');
const TestTracker = require('./tracker');

const tracker = new TestTracker();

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
    await tracker.cleanup();
    await mongoose.connection.close();
  });

  beforeEach(async () => {
    await tracker.cleanup();
    tracker.track('Course', await Course.create({
      nome: 'Análise e Desenvolvimento de Sistemas',
      codigo: 'ADS',
      descricao: 'Curso de tecnologia',
      duracao: 6,
      materias: [],
    }));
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
    /**
     * Caso A: NODE_ENV=production → CPF 11111111111 deve ser rejeitado pelo validador
     * (o ramo isTestCpf não é ativado, então o algoritmo de dígito verificador rejeita).
     *
     * Caso B: NODE_ENV=development → CPF 11111111111 bypassa a validação de formato
     * (isTestCpf=true) e chega na busca no banco, retornando 401 "CPF ou senha inválidos"
     * porque o usuário não existe — prova que o ramo isTestCpf realmente foi ativado.
     * Se o backdoor não estivesse protegido, caso A retornaria 401 em vez de 400.
     */
    test('Caso A: retorna 400 para CPF 11111111111 quando NODE_ENV=production', async () => {
      const originalEnv = process.env.NODE_ENV;
      process.env.NODE_ENV = 'production';
      try {
        const res = await request(authApp)
          .post('/api/auth/login')
          .send({ cpf: '11111111111', senha: 'qualquer' })
          .expect(400);
        expect(res.body.message).toBe('Formato de CPF inválido.');
      } finally {
        process.env.NODE_ENV = originalEnv;
      }
    });

    test('Caso B: retorna 401 para CPF 11111111111 quando NODE_ENV=development (bypass de formato ativado, usuário inexistente)', async () => {
      // Garante que nenhum usuário com CPF 11111111111 existe
      await User.deleteMany({ cpf: '11111111111' });

      const originalEnv = process.env.NODE_ENV;
      process.env.NODE_ENV = 'development';
      try {
        // isTestCpf=true → validação de formato ignorada → busca no banco → 401
        // Se isTestCpf não funcionasse, o CPF passaria pelo validador e retornaria 400
        const res = await request(authApp)
          .post('/api/auth/login')
          .send({ cpf: '11111111111', senha: 'qualquer' })
          .expect(401);
        expect(res.body.message).toBe('CPF ou senha inválidos.');
      } finally {
        process.env.NODE_ENV = originalEnv;
      }
    });
  });

  describe('(b) Rate limit no login', () => {
    /**
     * Em `NODE_ENV=test` (padrão do Jest), `authRoutes` substitui o `loginLimiter` por
     * passthrough — para evitar 429 em suítes que disparam vários `/api/auth/login`.
     * Para este teste específico precisamos do limiter REAL.
     *
     * Solução: `authRoutes` exporta `createLoginLimiter()`, uma factory que constrói uma
     * instância nova do limiter (com store em memória zerado). Aqui montamos um app
     * dedicado que une essa instância nova ao `authController.login` real — preservando
     * a conexão Mongoose já estabelecida pelo `beforeAll` da suite (i.e. sem
     * `jest.isolateModules`, que criava um mongoose paralelo desconectado).
     */
    let rateLimitApp;

    beforeAll(() => {
      const testLimiter = authRoutes.createLoginLimiter();
      rateLimitApp = express();
      rateLimitApp.use(express.json());
      rateLimitApp.post('/api/auth/login', testLimiter, authController.login);
      // Sem `afterAll` necessário: nenhuma conexão HTTP é aberta
      // (supertest usa http.createServer interno e limpa automaticamente)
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

    test('(e) trocar a pontuação do CPF não zera o contador', async () => {
      const app = express();
      app.use(express.json());
      app.post('/api/auth/login', authRoutes.createLoginLimiter(), authController.login);

      const formatos = ['11144477735', '111.444.777-35', '111 444 777 35', '111-444-777-35', '111.44477735'];
      for (const cpf of formatos) {
        await request(app).post('/api/auth/login').send({ cpf, senha: 'senhaErrada' }).expect(401);
      }
      await request(app).post('/api/auth/login').send({ cpf: '11144477.735', senha: 'senhaErrada' }).expect(429);
    });
  });

  describe('(d) Rota autenticada — caminho positivo', () => {
    /**
     * Garante que uma regressão que quebre o middleware `auth` (ex.: erro de import)
     * seja detectada — os casos negativos (a), (b), (c) passariam mesmo sem o middleware.
     */
    test('login válido → token → GET /api/student/all → 200', async () => {
      const senhaPlana = 'Senha@Teste123';

      // Cria usuário; o pre-save hook do User model faz o hash da senha automaticamente
      tracker.track('User', await User.create({
        nome: 'Admin Positivo',
        cpf: validCPF,
        senha: senhaPlana,
        email: 'admin.positivo@fatec.sp.gov.br',
        role: 'admin',
      }));

      // Login — authApp não recebeu requisições com validCPF nesta suite, contador zerado
      const loginRes = await request(authApp)
        .post('/api/auth/login')
        .send({ cpf: validCPF, senha: senhaPlana })
        .expect(200);

      expect(loginRes.body).toHaveProperty('token');
      const { token } = loginRes.body;

      // Rota autenticada — middleware auth deve aceitar o token e retornar 200
      const res = await request(studentApp)
        .get('/api/student/all')
        .set('Authorization', `Bearer ${token}`)
        .expect(200);

      expect(Array.isArray(res.body.data)).toBe(true);
      expect(res.body.pagination).toBeDefined();
    });
  });
});

const request = require('supertest');
const mongoose = require('mongoose');
const jwt = require('jsonwebtoken');
const app = require('../../server');
const Course = require('../../models/Course');
const Subject = require('../../models/Subject');
const User = require('../../models/User');
const { jwtSecret } = require('../../config/auth');

describe('Course API Tests', () => {
  let authToken;

  beforeAll(async () => {
    // Conectar ao banco de dados de teste
    if (mongoose.connection.readyState === 0) {
      await mongoose.connect(process.env.MONGODB_URI);
    }

    // Criar usuário admin e gerar JWT para rotas protegidas
    await User.deleteMany({ cpf: '11144477735' });
    const admin = await User.create({
      role: 'admin',
      cpf: '11144477735',
      senha: 'senha123',
      nome: 'Admin Teste',
      email: 'admin.teste@fatec.sp.gov.br',
    });
    authToken = jwt.sign(
      { user: { id: admin._id.toString(), role: 'admin' } },
      jwtSecret,
      { expiresIn: '1h' }
    );
  });

  afterAll(async () => {
    // Limpar e fechar conexão
    await Course.deleteMany({});
    await Subject.deleteMany({});
    await User.deleteMany({ cpf: '11144477735' });
    await mongoose.connection.close();
  });

  beforeEach(async () => {
    // Limpar cursos antes de cada teste
    await Course.deleteMany({});
  });

  describe('GET /api/courses', () => {
    it('deve retornar todos os cursos', async () => {
      // Criar alguns cursos de teste
      await Course.create([
        {
          nome: 'Análise e Desenvolvimento de Sistemas',
          codigo: 'ADS001',
          duracao: 6,
          descricao: 'Curso de tecnologia',
          materias: []
        },
        {
          nome: 'Gestão Empresarial',
          codigo: 'GE001',
          duracao: 4,
          descricao: 'Curso de gestão',
          materias: []
        }
      ]);

      const response = await request(app)
        .get('/api/courses')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(Array.isArray(response.body)).toBe(true);
      expect(response.body.length).toBe(2);
      expect(response.body[0].nome).toBeTruthy();
      expect(response.body[0].codigo).toBeTruthy();
    });

    it('deve retornar array vazio quando não há cursos', async () => {
      const response = await request(app)
        .get('/api/courses')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(Array.isArray(response.body)).toBe(true);
      expect(response.body.length).toBe(0);
    });
  });

  describe('POST /api/courses', () => {
    it('deve criar um novo curso com sucesso', async () => {
      const courseData = {
        nome: 'Análise e Desenvolvimento de Sistemas',
        codigo: 'ADS001',
        duracao: 6,
        descricao: 'Curso de tecnologia focado em desenvolvimento de software',
        materias: []
      };

      const response = await request(app)
        .post('/api/courses')
        .set('Authorization', `Bearer ${authToken}`)
        .send(courseData)
        .expect(201);

      expect(response.body.message).toBe('Curso criado com sucesso.');

      // Verificar se o curso foi salvo no banco
      const course = await Course.findOne({ codigo: 'ADS001' });
      expect(course).toBeTruthy();
      expect(course.nome).toBe(courseData.nome);
    });

    it('deve retornar erro 400 quando campos obrigatórios estão faltando', async () => {
      const incompleteCourseData = {
        nome: 'Curso Incompleto',
        codigo: 'INC001'
        // Faltando duracao, descricao e materias
      };

      const response = await request(app)
        .post('/api/courses')
        .set('Authorization', `Bearer ${authToken}`)
        .send(incompleteCourseData)
        .expect(400);

      expect(response.body.message).toBe('Todos os campos são obrigatórios.');
    });

    it('deve retornar 400 ao criar curso com matéria inexistente', async () => {
      const courseData = {
        nome: 'Curso com Matéria Inválida',
        codigo: 'CMI001',
        duracao: 4,
        descricao: 'Teste de integridade referencial',
        materias: [new mongoose.Types.ObjectId()]
      };

      const response = await request(app)
        .post('/api/courses')
        .set('Authorization', `Bearer ${authToken}`)
        .send(courseData)
        .expect(400);

      expect(response.body.message).toBe('Uma ou mais disciplinas não existem');
    });

    it('deve criar curso com matéria existente com sucesso', async () => {
      const subject = await Subject.create({
        nome: 'Algoritmos e Estrutura de Dados',
        codigo: 'AED101',
        descricao: 'Fundamentos de algoritmos',
        cargaHoraria: 80,
        semestre: 1,
        professor: { nome: 'Prof. Carlos Lima', email: 'carlos.lima@fatec.sp.gov.br' }
      });

      const courseData = {
        nome: 'Tecnologia em Banco de Dados',
        codigo: 'TBD001',
        duracao: 6,
        descricao: 'Curso de banco de dados',
        materias: [subject._id]
      };

      const response = await request(app)
        .post('/api/courses')
        .set('Authorization', `Bearer ${authToken}`)
        .send(courseData)
        .expect(201);

      expect(response.body.message).toBe('Curso criado com sucesso.');
    });

    it('deve retornar erro 400 quando o curso já existe', async () => {
      const courseData = {
        nome: 'Gestão Empresarial',
        codigo: 'GE001',
        duracao: 4,
        descricao: 'Curso de gestão e administração',
        materias: []
      };

      // Criar o curso pela primeira vez
      await request(app)
        .post('/api/courses')
        .set('Authorization', `Bearer ${authToken}`)
        .send(courseData)
        .expect(201);

      // Tentar criar o mesmo curso novamente
      const response = await request(app)
        .post('/api/courses')
        .set('Authorization', `Bearer ${authToken}`)
        .send(courseData)
        .expect(400);

      expect(response.body.message).toBe('Curso já existe.');
    });
  });
});

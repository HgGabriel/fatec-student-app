/**
 * Autorização por papel nas rotas de administração.
 *
 * Cobre:
 * - /api/admin: 401 sem token, 403 para aluno e professor, sucesso para admin
 * - POST/PUT/DELETE /api/student: 401 sem token, 403 para quem não é admin
 * - papel lido do banco, não do token
 * - scripts/create-admin.js: criação do primeiro admin
 */

const request = require('supertest');
const mongoose = require('mongoose');
const express = require('express');
const jwt = require('jsonwebtoken');
const User = require('../../models/User');
const adminRoutes = require('../../routes/adminRoutes');
const studentRoutes = require('../../routes/studentRoutes');
const { createFirstAdmin } = require('../../scripts/create-admin');
const TestTracker = require('./tracker');

const tracker = new TestTracker();

const app = express();
app.use(express.json());
app.use('/api/admin', adminRoutes);
app.use('/api/student', studentRoutes);

// CPFs fictícios com dígito verificador válido
const CPF = {
  admin: '52998224725',
  professor: '39053344705',
  aluno: '15350946056',
  novo: '86288366757',
};

const novoAdmin = {
  nome: 'Admin Novo',
  cpf: CPF.novo,
  email: 'admin.novo@example.com',
  senha: 'senha-de-teste',
};

describe('Autorização de administrador', () => {
  let usuarios;
  let tokens;

  const tokenDe = (user, claims = {}) =>
    jwt.sign({ user: { id: user._id.toString(), ...claims } }, require('../../config/auth').jwtSecret, {
      expiresIn: '1h',
    });

  const limpar = async () => {
    await User.deleteMany({ cpf: { $in: Object.values(CPF) } });
    await tracker.cleanup();
  };

  beforeAll(async () => {
    require('dotenv').config({ path: '.env.test' });
    const mongoUri = process.env.MONGODB_URI;
    if (!mongoUri) throw new Error('MONGODB_URI not defined in environment');
    await mongoose.connect(mongoUri);
    await User.init();
  });

  afterAll(async () => {
    await limpar();
    await mongoose.connection.close();
  });

  beforeEach(async () => {
    await limpar();
    const criar = (role, extra = {}) =>
      User.create({
        nome: `Teste ${role}`,
        cpf: CPF[role],
        email: `${role}.autorizacao@example.com`,
        senha: 'senha-de-teste',
        role,
        ...extra,
      });

    usuarios = {
      admin: await criar('admin'),
      professor: await criar('professor', { departamento: 'Computação' }),
      aluno: await criar('aluno', { ra: 'RA-AUTORIZACAO' }),
    };
    tokens = Object.fromEntries(Object.entries(usuarios).map(([papel, u]) => [papel, tokenDe(u)]));
  });

  const rotas = [
    ['POST /api/admin', () => request(app).post('/api/admin').send(novoAdmin)],
    ['DELETE /api/admin', () => request(app).delete('/api/admin').send({ cpf: CPF.admin })],
    ['POST /api/student', () => request(app).post('/api/student').send({ ...novoAdmin, role: 'admin' })],
    ['PUT /api/student/:id', () => request(app).put(`/api/student/${usuarios.aluno._id}`).send({ role: 'admin' })],
    ['DELETE /api/student/:id', () => request(app).delete(`/api/student/${usuarios.professor._id}`)],
  ];

  const nadaMudou = async () => {
    expect(await User.countDocuments({ cpf: CPF.novo })).toBe(0);
    for (const papel of ['admin', 'professor', 'aluno']) {
      const user = await User.findById(usuarios[papel]._id);
      expect(user?.role).toBe(papel);
    }
  };

  describe.each(rotas)('%s', (_nome, chamar) => {
    test('retorna 401 sem token', async () => {
      await chamar().expect(401);
      await nadaMudou();
    });

    test('retorna 401 com token inválido', async () => {
      await chamar().set('Authorization', 'Bearer invalido').expect(401);
      await nadaMudou();
    });

    test.each(['aluno', 'professor'])('retorna 403 para %s', async (papel) => {
      await chamar().set('Authorization', `Bearer ${tokens[papel]}`).expect(403);
      await nadaMudou();
    });
  });

  describe('papel lido do banco', () => {
    test('retorna 403 quando o token diz admin e o banco diz aluno', async () => {
      const token = tokenDe(usuarios.aluno, { role: 'admin' });
      await request(app).post('/api/admin').set('Authorization', `Bearer ${token}`).send(novoAdmin).expect(403);
      await nadaMudou();
    });

    test('retorna 401 quando o usuário do token foi excluído', async () => {
      await User.findByIdAndDelete(usuarios.admin._id);
      await request(app)
        .post('/api/admin')
        .set('Authorization', `Bearer ${tokens.admin}`)
        .send(novoAdmin)
        .expect(401);
      expect(await User.countDocuments({ cpf: CPF.novo })).toBe(0);
    });
  });

  describe('como admin', () => {
    const comoAdmin = (req) => req.set('Authorization', `Bearer ${tokens.admin}`);

    test('cria outro admin', async () => {
      await comoAdmin(request(app).post('/api/admin')).send(novoAdmin).expect(201);
      const criado = await User.findOne({ cpf: CPF.novo });
      expect(criado.role).toBe('admin');
    });

    test('retorna 400 sem email', async () => {
      const { email, ...semEmail } = novoAdmin;
      await comoAdmin(request(app).post('/api/admin')).send(semEmail).expect(400);
    });

    test('exclui outro admin com CPF formatado', async () => {
      await comoAdmin(request(app).post('/api/admin')).send(novoAdmin).expect(201);
      await comoAdmin(request(app).delete('/api/admin')).send({ cpf: '862.883.667-57' }).expect(200);
      expect(await User.countDocuments({ cpf: CPF.novo })).toBe(0);
    });

    test('DELETE /api/admin não exclui aluno', async () => {
      await comoAdmin(request(app).delete('/api/admin')).send({ cpf: CPF.aluno }).expect(404);
      await nadaMudou();
    });

    test('altera e exclui um aluno', async () => {
      const url = `/api/student/${usuarios.aluno._id}`;
      await comoAdmin(request(app).put(url)).send({ nome: 'Nome Alterado' }).expect(200);
      expect((await User.findById(usuarios.aluno._id)).nome).toBe('Nome Alterado');
      await comoAdmin(request(app).delete(url)).expect(200);
      expect(await User.findById(usuarios.aluno._id)).toBeNull();
    });
  });

  describe('scripts/create-admin.js', () => {
    test('cria um admin com a senha em hash', async () => {
      await createFirstAdmin(novoAdmin);
      const criado = await User.findOne({ cpf: CPF.novo }).select('+senha');
      expect(criado.role).toBe('admin');
      expect(criado.senha).not.toBe(novoAdmin.senha);
    });

    test('recusa CPF já cadastrado sem alterar o usuário', async () => {
      await expect(createFirstAdmin({ ...novoAdmin, cpf: CPF.aluno })).rejects.toThrow('Já existe');
      await nadaMudou();
    });

    test.each([
      ['dado ausente', { nome: undefined }],
      ['CPF inválido', { cpf: '12345678900' }],
      ['senha curta', { senha: 'admin' }],
    ])('recusa %s', async (_caso, troca) => {
      await expect(createFirstAdmin({ ...novoAdmin, ...troca })).rejects.toThrow();
      await nadaMudou();
    });
  });
});

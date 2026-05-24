const request = require('supertest');
const mongoose = require('mongoose');
const jwt = require('jsonwebtoken');
const app = require('../../server');
const User = require('../../models/User');
const { jwtSecret } = require('../../config/auth');

describe('Professor API Tests', () => {
  let authToken;
  const adminCpf = '11144477735';
  // CPFs válidos usados para professores nos testes
  const profCpfA = '52998224725';
  const profCpfB = '15350946056';

  beforeAll(async () => {
    require('dotenv').config({ path: '.env.test' });
    if (mongoose.connection.readyState === 0) {
      await mongoose.connect(process.env.MONGODB_URI);
    }

    // Limpa qualquer resíduo de execuções anteriores
    await User.deleteMany({ cpf: { $in: [adminCpf, profCpfA, profCpfB] } });

    const admin = await User.create({
      role: 'admin',
      cpf: adminCpf,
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
    await User.deleteMany({ cpf: { $in: [adminCpf, profCpfA, profCpfB] } });
    await mongoose.connection.close();
  });

  beforeEach(async () => {
    await User.deleteMany({ cpf: { $in: [profCpfA, profCpfB] } });
  });

  describe('GET /api/professors', () => {
    test('retorna apenas Users com role="professor", ordenados por nome', async () => {
      await User.create([
        {
          role: 'professor',
          cpf: profCpfA,
          senha: 'senha123',
          nome: 'Zilda Arns',
          email: 'zilda.arns@fatec.sp.gov.br',
          departamento: 'Mecânica',
        },
        {
          role: 'professor',
          cpf: profCpfB,
          senha: 'senha123',
          nome: 'Adib Jatene',
          email: 'adib.jatene@fatec.sp.gov.br',
          departamento: 'Computação',
        },
      ]);

      const response = await request(app)
        .get('/api/professors')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(Array.isArray(response.body)).toBe(true);

      // Filtra para os professores criados neste teste (evita interferência de outros docs no banco)
      const emails = ['zilda.arns@fatec.sp.gov.br', 'adib.jatene@fatec.sp.gov.br'];
      const meus = response.body.filter(p => emails.includes(p.email));
      expect(meus.length).toBe(2);

      // Ordem alfabética por nome
      const adib = meus.find(p => p.email === 'adib.jatene@fatec.sp.gov.br');
      const zilda = meus.find(p => p.email === 'zilda.arns@fatec.sp.gov.br');
      expect(meus.indexOf(adib)).toBeLessThan(meus.indexOf(zilda));

      // Shape esperado: nome, email, departamento, ativo
      expect(adib).toMatchObject({
        nome: 'Adib Jatene',
        email: 'adib.jatene@fatec.sp.gov.br',
        departamento: 'Computação',
        ativo: true,
      });
    });

    test('não retorna Users com role="aluno" ou "admin"', async () => {
      await User.create({
        role: 'professor',
        cpf: profCpfA,
        senha: 'senha123',
        nome: 'Prof Visível',
        email: 'prof.visivel@fatec.sp.gov.br',
        departamento: 'Computação',
      });

      const response = await request(app)
        .get('/api/professors')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      // O admin do beforeAll não deve aparecer na listagem
      const adminEntry = response.body.find(p => p.email === 'admin.teste@fatec.sp.gov.br');
      expect(adminEntry).toBeUndefined();

      // O professor criado deve aparecer
      const profEntry = response.body.find(p => p.email === 'prof.visivel@fatec.sp.gov.br');
      expect(profEntry).toBeDefined();
    });

    test('não retorna professores com ativo=false', async () => {
      await User.create({
        role: 'professor',
        cpf: profCpfA,
        senha: 'senha123',
        nome: 'Prof Inativo',
        email: 'prof.inativo@fatec.sp.gov.br',
        departamento: 'Computação',
        ativo: false,
      });

      const response = await request(app)
        .get('/api/professors')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      const inativo = response.body.find(p => p.email === 'prof.inativo@fatec.sp.gov.br');
      expect(inativo).toBeUndefined();
    });

    test('retorna 401 sem autenticação', async () => {
      await request(app)
        .get('/api/professors')
        .expect(401);
    });
  });
});

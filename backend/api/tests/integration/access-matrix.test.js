/**
 * Matriz de acesso: cada rota da API chamada por cada papel.
 *
 * Cada linha da tabela traz o status esperado para anônimo, aluno, professor e
 * admin. O último teste compara a tabela com as rotas registradas em server.js:
 * rota nova sem linha aqui quebra a suite.
 */

// Nada sai para serviços externos: nem a foto para o bucket, nem o push para a Expo
jest.mock('../../config/r2', () => ({ send: async () => ({}) }));
jest.mock('axios', () => ({ post: async () => ({ data: {} }) }));

const request = require('supertest');
const mongoose = require('mongoose');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const app = require('../../server');
const { jwtSecret } = require('../../config/auth');
const User = require('../../models/User');
const Subject = require('../../models/Subject');
const Course = require('../../models/Course');
const Activity = require('../../models/Activity');
const Message = require('../../models/Message');
const StudyPlan = require('../../models/StudyPlan');
const NotificationToken = require('../../models/NotificationToken');

const SENHA = 'senha-de-teste';
const TOKEN_INTERNO = 'token-interno-de-teste';
const PAPEIS = ['anonimo', 'aluno', 'professor', 'admin'];

// CPFs fictícios com dígito verificador válido
const CPF = {
  aluno: '11144477735',
  professor: '15350946056',
  admin: '52998224725',
  outroProfessor: '39053344705',
  outroAluno: '86288366757',
  novo: '12345678909',
};

const id = Object.fromEntries(
  [
    'aluno', 'professor', 'admin', 'outroProfessor', 'outroAluno',
    'disciplina', 'outraDisciplina', 'curso',
    'atividadeDaTurma', 'atividadePessoal', 'mensagem', 'plano', 'push',
  ].map((nome) => [nome, new mongoose.Types.ObjectId()])
);

const MODELS = [User, Subject, Course, Activity, Message, StudyPlan, NotificationToken];
let hash;

const limpar = async () => {
  const ids = Object.values(id);
  await User.deleteMany({ $or: [{ _id: { $in: ids } }, { cpf: { $in: Object.values(CPF) } }] });
  await Subject.deleteMany({ $or: [{ _id: { $in: ids } }, { codigo: /^MATRIZ/ }] });
  await Course.deleteMany({ $or: [{ _id: { $in: ids } }, { codigo: /^MATRIZ/ }] });
  await Activity.deleteMany({ $or: [{ _id: { $in: ids } }, { subject: { $in: ids } }] });
  await Message.deleteMany({ subject: { $in: ids } });
  await StudyPlan.deleteMany({ $or: [{ _id: { $in: ids } }, { student: { $in: ids } }] });
  await NotificationToken.deleteMany({ user: { $in: ids } });
};

// insertMany não passa pelos hooks de save, o que evita um bcrypt por usuário
const popular = async () => {
  const matricula = [{ materia: id.disciplina, presenca: { aulasTotais: 80, faltas: 0 } }];
  const usuario = (nome, role, extra = {}) => ({
    _id: id[nome], role, nome: `Teste ${nome}`, cpf: CPF[nome],
    email: `${nome.toLowerCase()}.matriz@example.com`, senha: hash, ...extra,
  });
  await User.insertMany([
    usuario('aluno', 'aluno', { ra: 'RA-MATRIZ-1', materias: matricula }),
    usuario('outroAluno', 'aluno', { ra: 'RA-MATRIZ-2' }),
    usuario('professor', 'professor', { departamento: 'Computação' }),
    usuario('outroProfessor', 'professor', { departamento: 'Computação' }),
    usuario('admin', 'admin'),
  ]);
  const disciplina = (nome, codigo, professor) => ({
    _id: id[nome], nome: `Disciplina ${codigo}`, codigo, descricao: 'Teste',
    cargaHoraria: 80, semestre: 1, professor,
  });
  await Subject.insertMany([
    disciplina('disciplina', 'MATRIZ1', id.professor),
    disciplina('outraDisciplina', 'MATRIZ2', id.outroProfessor),
  ]);
  await Course.insertMany([
    { _id: id.curso, nome: 'Curso MATRIZ', codigo: 'MATRIZ', descricao: 'Teste', duracao: 6, materias: [id.disciplina] },
  ]);
  const atividade = { title: 'Prova', type: 'exam', date: new Date('2026-06-01'), subject: id.disciplina };
  await Activity.insertMany([
    { ...atividade, _id: id.atividadeDaTurma, student: null },
    { ...atividade, _id: id.atividadePessoal, student: id.aluno },
  ]);
  await Message.insertMany([
    { _id: id.mensagem, sender: id.professor, recipient: id.aluno, subject: id.disciplina, content: 'Oi' },
  ]);
  await StudyPlan.insertMany([
    {
      _id: id.plano, student: id.aluno, subject: id.disciplina, status: 'OK', diagnostico: 'Teste', modeloIA: 'teste',
      cargaHoraria: 2, snapshot: { media: 8, frequencia: 100, faltas: 0, aulasTotais: 80 },
    },
  ]);
  await NotificationToken.insertMany([
    { _id: id.push, user: id.aluno, expoPushToken: 'ExponentPushToken[matriz]' },
  ]);
};

const chamar = (papel, metodo, url, { body, foto, interno } = {}) => {
  const req = request(app)[metodo.toLowerCase()](url);
  if (papel !== 'anonimo') {
    const token = jwt.sign({ user: { id: id[papel].toString() } }, jwtSecret, { expiresIn: '1h' });
    req.set('Authorization', `Bearer ${token}`);
  }
  if (interno) req.set('X-Internal-Token', TOKEN_INTERNO);
  if (foto) return req.attach('photo', Buffer.from('imagem'), { filename: 'a.png', contentType: 'image/png' });
  return body ? req.send(body) : req;
};

const novoUsuario = { nome: 'Novo', cpf: CPF.novo, email: 'novo.matriz@example.com', senha: SENHA, ra: 'RA-MATRIZ-3' };
const novaAtividade = { title: 'Nova', type: 'exam', date: '2026-07-01', subject: String(id.disciplina) };
const novaDisciplina = {
  nome: 'Disciplina MATRIZ3', codigo: 'MATRIZ3', descricao: 'Teste', cargaHoraria: 40, semestre: 1, professor: String(id.professor),
};
const destinatario = { aluno: id.professor, professor: id.aluno, admin: id.aluno, anonimo: id.aluno };

// Método, rota em server.js, [anônimo, aluno, professor, admin], opções da chamada
const MATRIZ = [
  ['GET', '/', [200, 200, 200, 200]],
  ['POST', '/api/auth/login', [200, 200, 200, 200], { body: { cpf: CPF.aluno, senha: SENHA } }],

  ['GET', '/api/student', [401, 200, 200, 200]],
  ['GET', '/api/student/all', [401, 403, 403, 200]],
  ['GET', '/api/student/:id', [401, 403, 403, 200], { id: 'aluno' }],
  ['POST', '/api/student', [401, 403, 403, 201], { body: novoUsuario }],
  ['PUT', '/api/student/:id', [401, 403, 403, 200], { id: 'aluno', body: { role: 'admin' } }],
  ['DELETE', '/api/student/:id', [401, 403, 403, 200], { id: 'aluno' }],

  ['POST', '/api/admin', [401, 403, 403, 201], { body: novoUsuario }],
  ['DELETE', '/api/admin', [401, 403, 403, 200], { body: { cpf: CPF.admin } }],

  ['GET', '/api/courses', [401, 200, 200, 200]],
  ['POST', '/api/courses', [401, 403, 403, 201], {
    body: { nome: 'Curso MATRIZ2', codigo: 'MATRIZ2', descricao: 'Teste', duracao: 6, materias: [String(id.disciplina)] },
  }],
  ['GET', '/api/subjects', [401, 200, 200, 200]],
  ['POST', '/api/subjects', [401, 403, 403, 201], { body: novaDisciplina }],

  ['GET', '/api/professors', [401, 200, 200, 200]],
  ['GET', '/api/professors/me/students', [401, 403, 200, 403]],

  ['GET', '/api/activities', [401, 200, 200, 200]],
  ['POST', '/api/activities', [401, 201, 201, 201], { body: novaAtividade }],
  ['PUT', '/api/activities/:id', [401, 403, 200, 200], { id: 'atividadeDaTurma', body: { title: 'Outra' } }],
  ['PUT', '/api/activities/:id', [401, 200, 403, 403], { id: 'atividadePessoal', body: { title: 'Outra' } }],
  ['DELETE', '/api/activities/:id', [401, 403, 200, 200], { id: 'atividadeDaTurma' }],
  ['DELETE', '/api/activities/:id', [401, 200, 403, 403], { id: 'atividadePessoal' }],

  // Planos, mensagens e tokens de push são do aluno: para os demais, não existem
  ['GET', '/api/study-plans', [401, 200, 200, 200]],
  ['GET', '/api/study-plans/:id', [401, 200, 404, 404], { id: 'plano' }],
  ['POST', '/api/study-plans', [401, 201, 403, 403], {
    body: { subjectCode: 'MATRIZ1', diagnostico: 'Teste', cargaHoraria: 2 },
  }],
  ['GET', '/api/messages', [401, 200, 200, 200], { query: `?withUser=${id.professor}&subject=${id.disciplina}` }],
  ['GET', '/api/messages/threads', [401, 200, 200, 200]],
  ['GET', '/api/messages/conversations', [401, 200, 200, 200]],
  ['POST', '/api/messages', [401, 201, 201, 201], {
    body: (papel) => ({ recipient: String(destinatario[papel]), subject: String(id.disciplina), content: 'Oi' }),
  }],
  ['PATCH', '/api/messages/:id/read', [401, 200, 404, 404], { id: 'mensagem' }],
  ['POST', '/api/notifications/register', [401, 201, 201, 201], {
    body: (papel) => ({ expoPushToken: `ExponentPushToken[matriz-${papel}]` }),
  }],
  ['DELETE', '/api/notifications/register/:tokenId', [401, 200, 404, 404], { id: 'push' }],

  ['POST', '/api/upload/avatar', [401, 200, 200, 200], { foto: true }],
  // Rota antiga de foto: sem arquivo a resposta é 400, e sem foto salva, 404
  ['POST', '/api/profile/photo', [401, 400, 400, 400]],
  ['GET', '/api/profile/photo', [401, 404, 404, 404]],
  ['DELETE', '/api/profile/photo', [401, 404, 404, 404]],

  // Rotas internas: só com X-Internal-Token, qualquer que seja o login
  ['GET', '/api/internal/students/enrollments', [401, 401, 401, 401]],
  ['GET', '/api/internal/students/:studentId/subjects/:subjectId/diagnostic', [401, 401, 401, 401]],
  ['POST', '/api/internal/study-plans', [401, 401, 401, 401]],
  ['POST', '/api/internal/notifications/push', [401, 401, 401, 401]],
];

const casos = MATRIZ.flatMap(([metodo, rota, status, opcoes = {}]) =>
  PAPEIS.map((papel, i) => ({
    metodo, rota, papel, esperado: status[i], opcoes,
    alvo: opcoes.id ? ` (${opcoes.id})` : '',
  }))
);

/** Lista as rotas registradas no Express como "MÉTODO /caminho". */
const rotasRegistradas = () => {
  const saida = [];
  const visitar = (stack, prefixo) => {
    for (const camada of stack) {
      if (camada.route) {
        for (const metodo of Object.keys(camada.route.methods)) {
          const caminho = `${prefixo}${camada.route.path}`.replace(/(.)\/$/, '$1');
          saida.push(`${metodo.toUpperCase()} ${caminho}`);
        }
      } else if (camada.name === 'router') {
        const base = camada.regexp.source.replace('^', '').replace('\\/?(?=\\/|$)', '').replace(/\\\//g, '/');
        visitar(camada.handle.stack, prefixo + base);
      }
    }
  };
  visitar(app._router.stack, '');
  return [...new Set(saida)].sort();
};

describe('Matriz de acesso', () => {
  beforeAll(async () => {
    process.env.INTERNAL_TOKEN = TOKEN_INTERNO;
    process.env.R2_PUBLIC_URL = 'https://fotos.example.com';
    hash = await bcrypt.hash(SENHA, 4);
    await mongoose.connection.asPromise();
    await Promise.all(MODELS.map((model) => model.init()));
  });

  beforeEach(async () => {
    await limpar();
    await popular();
  });

  afterAll(async () => {
    await limpar();
    await mongoose.connection.close();
  });

  test('toda rota de server.js tem uma linha na matriz', () => {
    const naMatriz = [...new Set(MATRIZ.map(([metodo, rota]) => `${metodo} ${rota}`))].sort();
    expect(naMatriz).toEqual(rotasRegistradas());
  });

  test.each(casos)('$metodo $rota$alvo como $papel → $esperado', async ({ metodo, rota, papel, esperado, opcoes }) => {
    const url = rota
      .replace(':studentId', id.aluno)
      .replace(':subjectId', id.disciplina)
      .replace(/:(id|tokenId)/, id[opcoes.id])
      .concat(opcoes.query ?? '');
    const body = typeof opcoes.body === 'function' ? opcoes.body(papel) : opcoes.body;

    const res = await chamar(papel, metodo, url, { ...opcoes, body });
    expect(res.status).toBe(esperado);

    // Só o detalhe de um usuário, aberto por um admin, devolve CPF. Senha, nenhuma rota devolve.
    const texto = JSON.stringify(res.body);
    const mostraCpf = metodo === 'GET' && rota === '/api/student/:id' && papel === 'admin';
    expect(Object.values(CPF).some((cpf) => texto.includes(cpf))).toBe(mostraCpf);
    expect(texto).not.toContain('"senha"');
    expect(texto).not.toContain(hash);
  });

  describe('regras por disciplina', () => {
    test('professor não publica, altera nem exclui atividade de disciplina que não leciona', async () => {
      const url = `/api/activities/${id.atividadeDaTurma}`;
      expect((await chamar('outroProfessor', 'POST', '/api/activities', { body: novaAtividade })).status).toBe(403);
      expect((await chamar('outroProfessor', 'PUT', url, { body: { title: 'x' } })).status).toBe(403);
      expect((await chamar('outroProfessor', 'DELETE', url)).status).toBe(403);
    });

    test('professor não move atividade da turma para disciplina de outro', async () => {
      const res = await chamar('professor', 'PUT', `/api/activities/${id.atividadeDaTurma}`, {
        body: { subject: String(id.outraDisciplina) },
      });
      expect(res.status).toBe(403);
      expect(String((await Activity.findById(id.atividadeDaTurma)).subject)).toBe(String(id.disciplina));
    });

    test('professor lista só os alunos das próprias disciplinas', async () => {
      const meus = await chamar('professor', 'GET', '/api/professors/me/students');
      expect(meus.body.map((a) => a._id)).toEqual([String(id.aluno)]);
      expect(Object.keys(meus.body[0]).sort()).toEqual(['_id', 'email', 'nome', 'ra']);
      expect((await chamar('outroProfessor', 'GET', '/api/professors/me/students')).body).toEqual([]);
    });

    test.each([
      ['aluno para outro aluno', 'aluno', 'outroAluno', 'disciplina'],
      ['aluno não matriculado para o professor', 'outroAluno', 'professor', 'disciplina'],
      ['aluno para professor de outra disciplina', 'aluno', 'outroProfessor', 'disciplina'],
      ['professor para aluno que não é da disciplina', 'professor', 'outroAluno', 'disciplina'],
      ['aluno para admin que nunca escreveu', 'aluno', 'admin', 'disciplina'],
    ])('mensagem recusada: %s', async (_caso, de, para, disciplina) => {
      const res = await chamar(de, 'POST', '/api/messages', {
        body: { recipient: String(id[para]), subject: String(id[disciplina]), content: 'Oi' },
      });
      expect(res.status).toBe(403);
      expect(JSON.stringify(res.body)).not.toContain('@example.com');
    });

    test('aluno responde a um admin que escreveu para ele', async () => {
      const body = (para) => ({ recipient: String(id[para]), subject: String(id.disciplina), content: 'Oi' });
      expect((await chamar('admin', 'POST', '/api/messages', { body: body('outroAluno') })).status).toBe(201);
      expect((await chamar('outroAluno', 'POST', '/api/messages', { body: body('admin') })).status).toBe(201);
    });
  });

  test.each([
    ['GET', () => '/api/internal/students/enrollments', 200],
    ['GET', () => `/api/internal/students/${id.aluno}/subjects/${id.disciplina}/diagnostic`, 200],
  ])('rota interna %s responde com o token interno', async (metodo, url, esperado) => {
    expect((await chamar('anonimo', metodo, url(), { interno: true })).status).toBe(esperado);
  });

  test('login recusa CPF que não é texto', async () => {
    const res = await chamar('anonimo', 'POST', '/api/auth/login', { body: { cpf: { $ne: null }, senha: SENHA } });
    expect(res.status).toBe(400);
  });
});

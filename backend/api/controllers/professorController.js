const User = require('../models/User');
const Subject = require('../models/Subject');

/**
 * Retorna todos os professores ativos (Users com role="professor").
 *
 * Unificação role-based: professor é representado por User com role="professor",
 * não há collection separada. Retorna shape compatível com o select de professor
 * em Subjects.tsx/Courses.tsx do api-tester.
 *
 * @async
 * @function
 * @param {import('express').Request} req - Objeto de requisição do Express.
 * @param {import('express').Response} res - Objeto de resposta do Express.
 * @returns {Promise<void>}
 */
exports.getAllProfessors = async (req, res) => {
  try {
    const professors = await User
      .find({ role: 'professor', ativo: { $ne: false } })
      .select('nome email departamento ativo')
      .sort({ nome: 1 })
      .lean();
    res.status(200).json(professors);
  } catch (err) {
    console.error('Erro ao buscar professores:', err.message);
    res.status(500).send('Erro no servidor');
  }
};

/**
 * Lista os alunos matriculados nas disciplinas do professor autenticado.
 * Devolve só o necessário para escolher um destinatário de mensagem.
 *
 * @async
 * @function
 * @param {import('express').Request} req - Objeto de requisição do Express.
 * @param {import('express').Response} res - Objeto de resposta do Express.
 * @returns {Promise<void>}
 */
exports.getMyStudents = async (req, res) => {
  try {
    const subjectIds = await Subject.find({ professor: req.user.id }).distinct('_id');
    const students = await User
      .find({ role: 'aluno', 'materias.materia': { $in: subjectIds } })
      .select('nome email ra')
      .sort({ nome: 1 })
      .lean();
    res.status(200).json(students);
  } catch (err) {
    console.error('Erro ao buscar alunos do professor:', err.message);
    res.status(500).send('Erro no servidor');
  }
};

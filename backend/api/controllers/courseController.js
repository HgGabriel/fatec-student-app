/**
 * Cria um novo curso.
 *
 * @async
 * @function
 * @param {import('express').Request} req - Objeto de requisição do Express contendo os dados do curso no corpo da requisição.
 * @param {import('express').Response} res - Objeto de resposta do Express usado para enviar a resposta ao cliente.
 * @returns {Promise<void>}
 *
 * @throws {400} Se algum campo obrigatório estiver faltando ou se o curso já existir.
 * @throws {500} Se ocorrer um erro interno no servidor.
 */

const Course = require('../models/Course');
const { parsePagination, buildEnvelope } = require('../utils/pagination');

/**
 * Retorna todos os cursos cadastrados.
 *
 * @async
 * @function
 * @param {import('express').Request} req - Objeto de requisição do Express.
 * @param {import('express').Response} res - Objeto de resposta do Express usado para enviar a resposta ao cliente.
 * @returns {Promise<void>}
 *
 * @throws {500} Se ocorrer um erro interno no servidor.
 */
exports.getAllCourses = async (req, res) => {
  try {
    const { page, limit, skip } = parsePagination(req.query);

    // S-4: select limita os campos de Subject para evitar payload excessivo em listagem
    const [courses, total] = await Promise.all([
      Course.find()
        .populate('materias', 'nome codigo semestre')
        .populate('coordenador', 'nome email')
        .skip(skip)
        .limit(limit)
        .lean(),
      Course.countDocuments(),
    ]);

    res.status(200).json(buildEnvelope(courses, total, page, limit));
  } catch (err) {
    console.error('Erro ao buscar cursos:', err.message);
    res.status(500).send('Erro no servidor');
  }
};

exports.createCourse = async (req, res) => {
  // S-3: coordenador incluído na extração para poder ser definido via API
  const { nome, codigo, duracao, descricao, materias, coordenador } = req.body;

  if (!nome || !codigo || !descricao || !duracao || !materias) {
    return res.status(400).json({ message: 'Todos os campos são obrigatórios.' });
  }

  try {
    let course = await Course.findOne({ codigo });
    if (course) {
      return res.status(400).json({ message: 'Curso já existe.' });
    }

    course = new Course({
      nome,
      codigo,
      duracao,
      descricao,
      materias,
      ...(coordenador !== undefined && { coordenador }),
    });

    await course.save();
    res.status(201).json({ message: 'Curso criado com sucesso.', course });
  } catch (err) {
    if (err.statusCode) {
      return res.status(err.statusCode).json({ message: err.message });
    }
    console.error('Erro ao criar curso:', err.message);
    res.status(500).send('Erro no servidor');
  }
}
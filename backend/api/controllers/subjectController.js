/**
 * Cria uma nova matéria.
 *
 * @async
 * @function
 * @param {import('express').Request} req - Objeto de requisição do Express contendo os dados da matéria no corpo.
 * @param {import('express').Response} res - Objeto de resposta do Express.
 * @returns {Promise<void>}
 */

/**
 * Busca todas as matérias cadastradas.
 *
 * @async
 * @function
 * @param {import('express').Request} req - Objeto de requisição do Express.
 * @param {import('express').Response} res - Objeto de resposta do Express.
 * @returns {Promise<void>}
 */

const Subject = require("../models/Subject");
const { parsePagination, buildEnvelope } = require("../utils/pagination");

exports.createSubject = async (req, res) => {
  // N-8: preRequisitos incluído na extração do body
  const { nome, codigo, descricao, cargaHoraria, professor, semestre, preRequisitos } = req.body;

  // Validação básica
  if (!nome || !codigo || !descricao || !cargaHoraria || !professor || !semestre) {
    return res
      .status(400)
      .json({ message: "Todos os campos são obrigatórios." });
  }
  try {
    // Verifica se a matéria já existe
    let subject = await Subject.findOne({ codigo });
    if (subject) {
      return res.status(400).json({ message: "Matéria já existe." });
    }

    // Cria uma nova matéria
    subject = new Subject({
      nome,
      codigo,
      descricao,
      cargaHoraria,
      professor,
      semestre,
      ...(preRequisitos !== undefined && { preRequisitos }),
    });
    await subject.save();
    // N-7: retorna o recurso criado no 201 para evitar round-trip de GET
    res.status(201).json({ message: "Matéria criada com sucesso.", subject });
  } catch (err) {
    // B-1: propaga statusCode setado pelo hook pre('save') de Subject (FK 400)
    // em vez de engolir como 500 — espelha o padrão de courseController
    if (err.statusCode) {
      return res.status(err.statusCode).json({ message: err.message });
    }
    console.error("Erro ao criar matéria:", err.message);
    res.status(500).send("Erro no servidor");
  }
};

exports.getAllSubjects = async (req, res) => {
  try {
    const { page, limit, skip } = parsePagination(req.query);

    const [subjects, total] = await Promise.all([
      Subject.find()
        .populate('professor', 'nome email')
        .skip(skip)
        .limit(limit)
        .lean(),
      Subject.countDocuments(),
    ]);

    res.status(200).json(buildEnvelope(subjects, total, page, limit));
  } catch (err) {
    console.error("Erro ao buscar matérias:", err.message);
    res.status(500).send("Erro no servidor");
  }
};

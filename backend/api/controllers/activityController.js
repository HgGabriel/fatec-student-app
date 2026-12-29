/**
 * Activity Controller
 * 
 * Handles CRUD operations for academic activities (exams, assignments, presentations).
 * All operations are scoped to the authenticated student.
 * 
 * @module controllers/activityController
 */

const Activity = require('../models/Activity');
const User = require('../models/User');
const Subject = require('../models/Subject');

/**
 * Verifica se o usuário pode gerenciar (editar/deletar) uma atividade.
 * - Atividade pessoal (student preenchido): apenas o próprio dono.
 * - Atividade da turma (student null): admin ou o professor da disciplina.
 *
 * @param {Object} activity - Documento da atividade.
 * @param {string} userId - ID do usuário autenticado (req.user.id).
 * @returns {Promise<boolean>}
 */
async function canManageActivity(activity, userId) {
  if (activity.student) {
    return activity.student.toString() === userId;
  }
  const caller = await User.findById(userId).select('role');
  return !!caller && canPostToClass(caller, activity.subject);
}

/**
 * Verifica se o usuário pode publicar para a turma de uma disciplina.
 *
 * @param {Object} caller - Usuário com `_id` e `role`.
 * @param {string|Object} subjectId - ID da disciplina.
 * @returns {Promise<boolean>} true para admin e para o professor da disciplina.
 */
async function canPostToClass(caller, subjectId) {
  if (caller.role === 'admin') return true;
  if (caller.role !== 'professor') return false;
  return !!(await Subject.exists({ _id: subjectId, professor: caller._id }));
}

/**
 * Recupera as atividades do estudante autenticado.
 * 
 * Busca todas as atividades associadas ao estudante autenticado,
 * popula as informações da disciplina e ordena por data.
 * 
 * @async
 * @function getStudentActivities
 * @param {Object} req - Objeto de requisição Express, contendo o usuário autenticado em req.user.
 * @param {Object} res - Objeto de resposta Express.
 * @returns {Promise<void>} Retorna array de atividades ou erro.
 * 
 * Requirements: 2.2, 2.3, 7.2
 */
exports.getStudentActivities = async (req, res) => {
  try {
    // Disciplinas em que o aluno está matriculado (matrícula ativa)
    const user = await User.findById(req.user.id).select('materias');
    const enrolledSubjectIds = (user?.materias || [])
      .filter((m) => m.status === 'ativo')
      .map((m) => m.materia);

    // Retorna atividades pessoais do aluno + atividades "da turma" (student=null)
    // das disciplinas em que ele está matriculado.
    const activities = await Activity.find({
      $or: [
        { student: req.user.id },
        { student: null, subject: { $in: enrolledSubjectIds } },
      ],
    })
      .populate('subject', 'nome codigo') // Popula informações da disciplina
      .sort({ date: 1 }); // Ordena por data (crescente)

    // Mapeia para o formato esperado pelo frontend
    const formattedActivities = activities.map(activity => ({
      id: activity._id,
      title: activity.title,
      subject: activity.subject?.nome || 'Disciplina não encontrada',
      date: activity.date.toISOString().split('T')[0], // Formato YYYY-MM-DD
      type: activity.type,
      description: activity.description
    }));

    res.json(formattedActivities);
  } catch (err) {
    console.error('Erro ao buscar atividades:', err.message);
    res.status(500).json({ message: 'Erro no servidor', error: err.message });
  }
};

/**
 * Cria uma nova atividade para o estudante autenticado.
 * 
 * Valida os dados de entrada, associa a atividade ao estudante e disciplina,
 * e retorna a atividade criada com status 201.
 * 
 * @async
 * @function createActivity
 * @param {Object} req - Objeto de requisição Express com dados da atividade no body.
 * @param {Object} res - Objeto de resposta Express.
 * @returns {Promise<void>} Retorna a atividade criada ou erro.
 * 
 * Requirements: 2.1, 2.4
 */
exports.createActivity = async (req, res) => {
  try {
    const { title, type, date, subject, description } = req.body;

    // Validação básica dos campos obrigatórios
    if (!title || !type || !date || !subject) {
      return res.status(400).json({ 
        message: 'Campos obrigatórios: title, type, date, subject' 
      });
    }

    // Validação do tipo de atividade
    const validTypes = ['exam', 'assignment', 'presentation'];
    if (!validTypes.includes(type)) {
      return res.status(400).json({ 
        message: 'Tipo inválido. Use: exam, assignment ou presentation' 
      });
    }

    // Define o escopo da atividade pela função do autor:
    // - professor/admin → atividade da turma (student=null): visível a TODOS os
    //   alunos matriculados na disciplina.
    // - aluno → atividade pessoal (student = ele mesmo).
    const caller = await User.findById(req.user.id).select('role');
    if (!caller) {
      return res.status(401).json({ message: 'Usuário autenticado não encontrado' });
    }
    const isStaff = caller.role === 'professor' || caller.role === 'admin';

    if (isStaff && !(await canPostToClass(caller, subject))) {
      return res.status(403).json({ message: 'Acesso negado. Você não leciona esta disciplina' });
    }

    const activity = new Activity({
      title,
      type,
      date,
      subject,
      student: isStaff ? null : req.user.id,
      description
    });

    await activity.save();

    // Popula a disciplina para retornar dados completos
    await activity.populate('subject', 'nome codigo');

    // Formata a resposta
    const formattedActivity = {
      id: activity._id,
      title: activity.title,
      subject: activity.subject?.nome || 'Disciplina não encontrada',
      date: activity.date.toISOString().split('T')[0],
      type: activity.type,
      description: activity.description
    };

    res.status(201).json(formattedActivity);
  } catch (err) {
    if (err.statusCode) {
      return res.status(err.statusCode).json({ message: err.message });
    }
    console.error('Erro ao criar atividade:', err.message);
    res.status(500).json({ message: 'Erro no servidor', error: err.message });
  }
};

/**
 * Atualiza uma atividade existente do estudante autenticado.
 * 
 * Valida que a atividade pertence ao estudante autenticado antes de atualizar.
 * Apenas o proprietário da atividade pode atualizá-la.
 * 
 * @async
 * @function updateActivity
 * @param {Object} req - Objeto de requisição Express com ID da atividade nos params e dados no body.
 * @param {Object} res - Objeto de resposta Express.
 * @returns {Promise<void>} Retorna a atividade atualizada ou erro.
 * 
 * Requirements: 2.1
 */
exports.updateActivity = async (req, res) => {
  try {
    const { id } = req.params;
    const { title, type, date, subject, description } = req.body;

    // Busca a atividade
    const activity = await Activity.findById(id);

    if (!activity) {
      return res.status(404).json({ message: 'Atividade não encontrada' });
    }

    // Atividade pessoal: só o dono edita. Atividade da turma: só professor/admin.
    if (!(await canManageActivity(activity, req.user.id))) {
      return res.status(403).json({
        message: 'Acesso negado. Você só pode atualizar suas próprias atividades'
      });
    }

    // Ao trocar a disciplina de uma atividade da turma, vale a regra da nova disciplina
    if (subject !== undefined && !(await canManageActivity({ student: activity.student, subject }, req.user.id))) {
      return res.status(403).json({ message: 'Acesso negado. Você não leciona esta disciplina' });
    }

    // Validação do tipo se fornecido
    if (type) {
      const validTypes = ['exam', 'assignment', 'presentation'];
      if (!validTypes.includes(type)) {
        return res.status(400).json({ 
          message: 'Tipo inválido. Use: exam, assignment ou presentation' 
        });
      }
    }

    // Atualiza os campos fornecidos
    if (title !== undefined) activity.title = title;
    if (type !== undefined) activity.type = type;
    if (date !== undefined) activity.date = date;
    if (subject !== undefined) activity.subject = subject;
    if (description !== undefined) activity.description = description;

    await activity.save();

    // Popula a disciplina para retornar dados completos
    await activity.populate('subject', 'nome codigo');

    // Formata a resposta
    const formattedActivity = {
      id: activity._id,
      title: activity.title,
      subject: activity.subject?.nome || 'Disciplina não encontrada',
      date: activity.date.toISOString().split('T')[0],
      type: activity.type,
      description: activity.description
    };

    res.json(formattedActivity);
  } catch (err) {
    if (err.statusCode) {
      return res.status(err.statusCode).json({ message: err.message });
    }
    console.error('Erro ao atualizar atividade:', err.message);
    res.status(500).json({ message: 'Erro no servidor', error: err.message });
  }
};

/**
 * Deleta uma atividade do estudante autenticado.
 * 
 * Valida que a atividade pertence ao estudante autenticado antes de deletar.
 * Apenas o proprietário da atividade pode deletá-la.
 * 
 * @async
 * @function deleteActivity
 * @param {Object} req - Objeto de requisição Express com ID da atividade nos params.
 * @param {Object} res - Objeto de resposta Express.
 * @returns {Promise<void>} Retorna confirmação de deleção ou erro.
 * 
 * Requirements: 2.1
 */
exports.deleteActivity = async (req, res) => {
  try {
    const { id } = req.params;

    // Busca a atividade
    const activity = await Activity.findById(id);

    if (!activity) {
      return res.status(404).json({ message: 'Atividade não encontrada' });
    }

    // Atividade pessoal: só o dono deleta. Atividade da turma: só professor/admin.
    if (!(await canManageActivity(activity, req.user.id))) {
      return res.status(403).json({
        message: 'Acesso negado. Você só pode deletar suas próprias atividades'
      });
    }

    // Deleta a atividade
    await Activity.findByIdAndDelete(id);

    res.json({ message: 'Atividade deletada com sucesso' });
  } catch (err) {
    console.error('Erro ao deletar atividade:', err.message);
    res.status(500).json({ message: 'Erro no servidor', error: err.message });
  }
};

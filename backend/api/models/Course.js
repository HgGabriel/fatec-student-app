const mongoose = require('mongoose');

/**
 * Mongoose schema for the Course model.
 *
 * @typedef {Object} Course
 * @property {string} nome - Nome do curso (obrigatório, único).
 * @property {string} codigo - Código do curso (obrigatório, único).
 * @property {string} descricao - Descrição do curso (obrigatória).
 * @property {number} duracao - Duração do curso em semestres (obrigatória, mínimo 1).
 * @property {mongoose.Types.ObjectId} [coordenador] - Referência ao User com role="professor" (opcional).
 * @property {Array.<mongoose.Types.ObjectId>} materias - Lista de IDs das matérias associadas (obrigatório).
 * @property {Date} createdAt - Data de criação do curso (padrão: data atual).
 * @property {Date} updatedAt - Data da última atualização do curso (padrão: data atual).
 */

const courseSchema = new mongoose.Schema({
  nome: {
    type: String,
    required: [true, 'Nome do curso é obrigatório'],
    unique: true
  },
  codigo: {
    type: String,
    required: [true, 'Código do curso é obrigatório'],
    unique: true
  },
  descricao: {
    type: String,
    required: [true, 'Descrição do curso é obrigatória']
  },
  duracao: {
    type: Number, // Em semestres
    required: [true, 'Duração do curso é obrigatória'],
    min: 1
  },
  // coordenador era subdoc {nome, email} → Professor → User (unificação role-based).
  // Não é required: cursos sem coordenador definido continuam válidos.
  coordenador: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  materias: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Subject',
    required: true
  }],
// N-3: createdAt/updatedAt gerenciados pelo Mongoose.
}, { timestamps: true });

// Valida integridade referencial antes de salvar
courseSchema.pre('save', async function(next) {
  try {
    if (this.isModified('materias') && this.materias && this.materias.length > 0) {
      // require tardio evita circular dependency (Subject não depende de Course)
      const Subject = require('./Subject');
      const found = await Subject.countDocuments({ _id: { $in: this.materias } });
      if (found !== this.materias.length) {
        const err = new Error('Uma ou mais disciplinas não existem');
        err.statusCode = 400;
        return next(err);
      }
    }

    // Valida coordenador: deve existir como User com role="professor"
    if (this.isModified('coordenador') && this.coordenador) {
      const User = require('./User');
      const count = await User.countDocuments({ _id: this.coordenador, role: 'professor' });
      if (count === 0) {
        const err = new Error('Coordenador não existe ou usuário não tem role="professor"');
        err.statusCode = 400;
        return next(err);
      }
    }

    next();
  } catch (err) {
    next(err);
  }
});

module.exports = mongoose.model('Course', courseSchema); 
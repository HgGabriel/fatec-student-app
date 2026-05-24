const mongoose = require('mongoose');

/**
 * Mongoose schema for the Subject model.
 *
 * Represents a school subject with its details, including name, code, description,
 * workload, assigned professor (ref to User com role="professor"), semester, prerequisites, and timestamps.
 *
 * Fields:
 * @typedef {Object} Subject
 * @property {string} nome - Nome da matéria (unique, required).
 * @property {string} codigo - Código da matéria (unique, required).
 * @property {string} descricao - Descrição da matéria (required).
 * @property {number} cargaHoraria - Carga horária da matéria (required, min: 1).
 * @property {mongoose.Types.ObjectId} professor - Referência ao User (role="professor"), required.
 * @property {number} semestre - Semestre da matéria (required, min: 1).
 * @property {Array<ObjectId>} preRequisitos - Lista de pré-requisitos (referências para outras matérias).
 * @property {Date} createdAt - Data de criação do registro.
 * @property {Date} updatedAt - Data da última atualização do registro.
 */

const subjectSchema = new mongoose.Schema({
  nome: {
    type: String,
    required: [true, 'Nome da matéria é obrigatório'],
    unique: true
  },
  codigo: {
    type: String,
    required: [true, 'Código da matéria é obrigatório'],
    unique: true
  },
  descricao: {
    type: String,
    required: [true, 'Descrição da matéria é obrigatória']
  },
  cargaHoraria: {
    type: Number,
    required: [true, 'Carga horária é obrigatória'],
    min: 1
  },
  professor: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: [true, 'Professor é obrigatório']
  },
  semestre: {
    type: Number,
    required: [true, 'Semestre é obrigatório'],
    min: 1
  },
  preRequisitos: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Subject'
  }],
// N-3: createdAt/updatedAt gerenciados pelo Mongoose (timestamps: true no options abaixo).
// Vantagem: updatedAt é atualizado também em findByIdAndUpdate/updateOne, não só em .save().
}, { timestamps: true });

// Valida integridade referencial: professor deve existir como User com role="professor"
subjectSchema.pre('save', async function(next) {
  if (this.isModified('professor') && this.professor) {
    try {
      const User = require('./User');
      const count = await User.countDocuments({ _id: this.professor, role: 'professor' });
      if (count === 0) {
        const err = new Error('Professor não existe ou usuário não tem role="professor"');
        err.statusCode = 400;
        return next(err);
      }
    } catch (err) {
      return next(err);
    }
  }
  next();
});

// PRD 04: índice em semestre suporta GET /api/subjects?semester=...
subjectSchema.index({ semestre: 1 });

module.exports = mongoose.model('Subject', subjectSchema);
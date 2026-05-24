/**
 * User model schema definition for MongoDB using Mongoose.
 * 
 * Includes:
 * - Role-based access (aluno, professor, admin)
 * - CPF validation and formatting
 * - Password hashing with bcrypt
 * - Unique fields: cpf, ra, email
 * - Embedded schemas for enrolled subjects and grades
 * - Automatic timestamps for creation and updates
 * - Password comparison method
 * 
 * @module models/User
 * 
 * @typedef {Object} Notas
 * @property {number} [P1] - Nota da primeira prova (0-10)
 * @property {number} [P2] - Nota da segunda prova (0-10)
 * @property {number} [T] - Nota do trabalho (0-10)
 * @property {number} [P3] - Nota da terceira prova (0-10)
 * 
 * @typedef {Object} Presenca
 * @property {number} aulasTotais - Total de aulas da matéria
 * @property {number} [faltas] - Quantidade de faltas (default: 0)
 * 
 * @typedef {Object} MateriaMatriculada
 * @property {mongoose.Types.ObjectId} materia - Referência à matéria (Subject)
 * @property {Notas} [notas] - Notas do aluno na matéria
 * @property {Presenca} presenca - Informações de presença (fonte canônica de faltas)
 * @property {"ativo"|"concluído"|"reprovado"|"desistido"} status - Situação da matrícula (default: ativo)
 * @property {Date} dataMatricula - Data de início da matrícula (default: Date.now)
 * @property {Date} [dataConclusao] - Data de conclusão/encerramento da matrícula
 * 
 * @typedef {Object} User
 * @property {"aluno"|"professor"|"admin"} role - Papel do usuário
 * @property {string} cpf - CPF do usuário (único, validado)
 * @property {string} senha - Senha do usuário (hash, não retornada por padrão)
 * @property {string} [ra] - Registro acadêmico (único)
 * @property {string} nome - Nome completo do usuário
 * @property {string} email - Email do usuário (único, minúsculo, trim)
 * @property {mongoose.Types.ObjectId} [curso] - Referência ao curso (Course)
 * @property {MateriaMatriculada[]} [materias] - Matérias matriculadas
 * @property {string} [fotoPerfil] - URL da foto de perfil
 * @property {string} [departamento] - Departamento (obrigatório quando role === "professor")
 * @property {boolean} ativo - Indica se o usuário está ativo (default: true)
 * @property {Date} createdAt - Data de criação (gerado pelo Mongoose timestamps)
 * @property {Date} updatedAt - Data de atualização (gerado pelo Mongoose timestamps)
 * 
 * @function comparePassword
 * @description Compara uma senha fornecida com o hash armazenado.
 * @param {string} candidatePassword - Senha a ser comparada
 * @returns {Promise<boolean>} true se as senhas coincidirem, false caso contrário
 */

const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const { isValidCpf, format } = require("../utils/cpfValidator");
const { DEPARTAMENTOS } = require("../constants/departamentos");

// Schema para notas de uma matéria
const notasSchema = new mongoose.Schema({
  P1: { type: Number, min: 0, max: 10 },
  P2: { type: Number, min: 0, max: 10 },
  T: { type: Number, min: 0, max: 10 },
  P3: { type: Number, min: 0, max: 10 },
});

// Schema para matérias matriculadas
const materiaMatriculadaSchema = new mongoose.Schema({
  materia: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Subject",
    required: true,
  },
  notas: notasSchema,
  // faltas raiz removido (PRD 03) — usar exclusivamente presenca.faltas
  presenca: {
    aulasTotais: { type: Number, required: true },
    faltas: { type: Number, default: 0, required: true },
  },
  // Campos adicionados em PRD 03 — normalização de matrícula
  status: {
    type: String,
    enum: ["ativo", "concluído", "reprovado", "desistido"],
    default: "ativo",
    required: true,
  },
  dataMatricula: {
    type: Date,
    default: Date.now,
    required: true,
  },
  dataConclusao: {
    type: Date,
  },
});

// Schema principal do usuário (aluno)
const userSchema = new mongoose.Schema({
  role: {
    type: String,
    enum: ["aluno", "professor", "admin"],
    required: true,
  },
  cpf: {
    type: String,
    required: [true, "CPF é obrigatório"],
    unique: true,
    validate: {
      validator: function (cpf) {
        const formattedCpf = format(cpf);
        return isValidCpf(formattedCpf);
      },
      message: (props) => `${props.value} não é um CPF válido`,
    },
  },
  senha: {
    type: String,
    required: [true, "Senha é obrigatória"],
    select: false, // Não retorna a senha nas consultas por padrão
  },
  ra: {
    type: String,
    unique: true,
    sparse: true, // S-1: sem sparse, dois usuários sem RA causam E11000 (null == null no índice único)
  },
  nome: {
    type: String,
    required: [true, "Nome é obrigatório"],
  },
  email: {
    type: String,
    required: [true, "Email é obrigatório"],
    unique: true,
    lowercase: true,
    trim: true,
    // N-2: valida formato de email antes de persistir
    validate: {
      validator: (v) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v),
      message: "Email inválido",
    },
  },
  curso: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Course",
  },
  materias: [materiaMatriculadaSchema],
  fotoPerfil: {
    type: String,
  },
  // Campos específicos de professor (opcionais para alunos/admins).
  // departamento é obrigatório quando role === "professor" (validado em pre-save).
  departamento: {
    type: String,
    enum: {
      values: DEPARTAMENTOS,
      message: `Departamento deve ser um de: ${DEPARTAMENTOS.join(', ')}`,
    },
  },
  ativo: {
    type: Boolean,
    default: true,
  },
  // progressoCurso removido (PRD 04): campo nunca era mantido, agora é calculado
  // on-the-fly em studentController a partir das matérias com P1/P2/P3 não-nulas.
  // N-3: createdAt/updatedAt gerenciados pelo Mongoose.
}, { timestamps: true });

// Middleware para hash da senha antes de salvar
userSchema.pre("save", async function (next) {
  // Só faz hash da senha se ela foi modificada ou é nova
  if (!this.isModified("senha")) return next();

  try {
    const salt = await bcrypt.genSalt(10);
    this.senha = await bcrypt.hash(this.senha, salt);
    next();
  } catch (err) {
    next(err);
  }
});

// Valida que professores tenham departamento definido
userSchema.pre("save", function (next) {
  if (this.role === "professor" && !this.departamento) {
    const err = new Error("Departamento é obrigatório para professores");
    err.statusCode = 400;
    return next(err);
  }
  next();
});

// Valida integridade referencial de curso e matérias antes de salvar
userSchema.pre("save", async function (next) {
  try {
    // Valida o curso somente quando o campo foi modificado e está preenchido
    if (this.isModified("curso") && this.curso) {
      const Course = require("./Course");
      const count = await Course.countDocuments({ _id: this.curso });
      if (count === 0) {
        const err = new Error("Curso não existe");
        err.statusCode = 400;
        return next(err);
      }
    }

    // Valida todas as matérias matriculadas somente quando o campo foi modificado
    if (this.isModified("materias") && this.materias && this.materias.length > 0) {
      const Subject = require("./Subject");
      const materiaIds = this.materias.map((m) => m.materia);
      const found = await Subject.countDocuments({ _id: { $in: materiaIds } });
      if (found !== materiaIds.length) {
        const err = new Error("Uma ou mais matérias não existem");
        err.statusCode = 400;
        return next(err);
      }
    }

    next();
  } catch (err) {
    next(err);
  }
});

// N-6: try/catch que apenas re-lançava sem transformar foi removido
userSchema.methods.comparePassword = function (candidatePassword) {
  return bcrypt.compare(candidatePassword, this.senha);
};

// S-2: cpf, ra e email já têm unique: true — índice único implícito do Mongoose.
// Definir .index() explícito sobre os mesmos campos cria definições duplicadas.
// PRD 04: índice em curso suporta GET /api/admin/students?course=...
// PRD 04: índice em role removido — query patterns reais não justificam (baixa seletividade).
userSchema.index({ curso: 1 });

module.exports = mongoose.model("User", userSchema);

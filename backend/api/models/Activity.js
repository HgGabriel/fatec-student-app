/**
 * Activity model schema definition for MongoDB using Mongoose.
 * 
 * Represents academic activities such as exams, assignments, and presentations
 * associated with students and subjects.
 * 
 * @module models/Activity
 * 
 * @typedef {Object} Activity
 * @property {string} title - Título da atividade (required)
 * @property {"exam"|"assignment"|"presentation"} type - Tipo da atividade (required)
 * @property {Date} date - Data da atividade (required)
 * @property {mongoose.Types.ObjectId} subject - Referência à disciplina (required)
 * @property {mongoose.Types.ObjectId} student - Referência ao estudante (required)
 * @property {string} [description] - Descrição opcional da atividade
 * @property {Date} createdAt - Data de criação
 * @property {Date} updatedAt - Data de atualização
 */

const mongoose = require("mongoose");

const activitySchema = new mongoose.Schema({
  title: {
    type: String,
    required: [true, "Título da atividade é obrigatório"],
    trim: true,
  },
  type: {
    type: String,
    enum: {
      values: ["exam", "assignment", "presentation"],
      message: "Tipo deve ser: exam, assignment ou presentation",
    },
    required: [true, "Tipo da atividade é obrigatório"],
  },
  date: {
    type: Date,
    required: [true, "Data da atividade é obrigatória"],
  },
  subject: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Subject",
    required: [true, "Disciplina é obrigatória"],
  },
  student: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: [true, "Estudante é obrigatório"],
  },
  description: {
    type: String,
    trim: true,
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
  updatedAt: {
    type: Date,
    default: Date.now,
  },
});

// Atualiza updatedAt e valida integridade referencial antes de salvar
activitySchema.pre("save", async function (next) {
  this.updatedAt = new Date();

  try {
    // Valida subject apenas em novos documentos ou quando o campo foi alterado
    if (this.isNew || this.isModified("subject")) {
      const Subject = require("./Subject");
      const count = await Subject.countDocuments({ _id: this.subject });
      if (count === 0) {
        const err = new Error("Disciplina não existe");
        err.statusCode = 400;
        return next(err);
      }
    }

    // Valida student apenas em novos documentos ou quando o campo foi alterado
    if (this.isNew || this.isModified("student")) {
      const User = require("./User");
      const count = await User.countDocuments({ _id: this.student });
      if (count === 0) {
        const err = new Error("Estudante não existe");
        err.statusCode = 400;
        return next(err);
      }
    }

    next();
  } catch (err) {
    next(err);
  }
});

// Índices para otimização de queries
activitySchema.index({ student: 1, date: 1 });
activitySchema.index({ subject: 1 });
activitySchema.index({ date: 1 });
activitySchema.index({ type: 1 });

module.exports = mongoose.model("Activity", activitySchema);

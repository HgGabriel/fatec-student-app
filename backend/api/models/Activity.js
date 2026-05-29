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
 * @property {"scheduled"|"completed"|"missed"|"cancelled"} status - Estado da atividade (default: scheduled)
 * @property {number} [grade] - Nota obtida (0–10, opcional)
 * @property {Date} [dueDate] - Data limite de entrega (opcional)
 * @property {Date} [completedDate] - Data em que foi concluída (opcional)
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
  // student opcional: quando ausente/null, a atividade é "da turma" (broadcast),
  // visível a todos os alunos matriculados na disciplina (subject). Quando
  // preenchido, é uma atividade pessoal daquele aluno.
  student: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    default: null,
  },
  description: {
    type: String,
    trim: true,
  },
  status: {
    type: String,
    enum: {
      values: ["scheduled", "completed", "missed", "cancelled"],
      message: "Status deve ser: scheduled, completed, missed ou cancelled",
    },
    default: "scheduled",
    required: [true, "Status da atividade é obrigatório"],
  },
  grade: {
    type: Number,
    min: [0, "Nota mínima é 0"],
    max: [10, "Nota máxima é 10"],
    // S-5: nota só faz sentido quando a atividade foi concluída
    validate: {
      validator: function (v) {
        if (v !== undefined && v !== null) {
          return this.status === "completed";
        }
        return true;
      },
      message: 'Nota só pode ser atribuída a atividades com status "completed"',
    },
  },
  dueDate: {
    type: Date,
  },
  completedDate: {
    type: Date,
    // S-5: data de conclusão só faz sentido quando a atividade foi concluída
    validate: {
      validator: function (v) {
        if (v !== undefined && v !== null) {
          return this.status === "completed";
        }
        return true;
      },
      message: 'Data de conclusão só pode ser definida para atividades com status "completed"',
    },
  },
// N-3: createdAt/updatedAt gerenciados pelo Mongoose.
}, { timestamps: true });

// Valida integridade referencial antes de salvar
activitySchema.pre("save", async function (next) {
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

    // Valida student apenas quando preenchido (null = atividade da turma)
    if ((this.isNew || this.isModified("student")) && this.student) {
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
// PRD 04: removidos `date: 1`, `type: 1` e `subject: 1` — sem query pattern real
// (grep por Activity.find({subject|date|type}) em controllers não encontrou usos).
// O composto {student, date} cobre a query principal por aluno + ordenação temporal.
activitySchema.index({ student: 1, date: 1 });
activitySchema.index({ student: 1, status: 1 }); // PRD 03 — queries por status do aluno
// Suporta o branch "atividade da turma": { student: null, subject: { $in: [...] } }
// usado em getStudentActivities para entregar atividades aos matriculados na disciplina.
activitySchema.index({ student: 1, subject: 1 });

module.exports = mongoose.model("Activity", activitySchema);

/**
 * StudyPlan model — plano de recuperação acadêmica gerado por IA.
 *
 * Cada documento corresponde a um par aluno+disciplina num instante,
 * com snapshot imutável do desempenho que motivou a geração.
 *
 * @module models/StudyPlan
 */

const mongoose = require("mongoose");

const acaoSchema = new mongoose.Schema(
  {
    descricao: { type: String, required: true, trim: true },
    prazoDias: { type: Number, required: true, min: 1 },
  },
  { _id: false }
);

const snapshotSchema = new mongoose.Schema(
  {
    media: { type: Number, required: true },
    frequencia: { type: Number, required: true },
    faltas: { type: Number, required: true },
    aulasTotais: { type: Number, required: true },
  },
  { _id: false }
);

const studyPlanSchema = new mongoose.Schema({
  student: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true,
  },
  subject: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Subject",
    required: true,
  },
  status: {
    type: String,
    enum: ["ATENCAO", "CRITICO", "OK"],
    required: true,
  },
  diagnostico: { type: String, required: true, trim: true },
  topicos: { type: [String], default: [] },
  acoes: { type: [acaoSchema], default: [] },
  cargaHoraria: { type: Number, required: true, min: 1 },
  snapshot: { type: snapshotSchema, required: true },
  geradoPor: {
    type: String,
    enum: ["n8n-weekly", "manual"],
    default: "n8n-weekly",
  },
  modeloIA: { type: String, required: true },
  lidoEm: { type: Date, default: null },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now },
});

studyPlanSchema.pre("save", function (next) {
  this.updatedAt = new Date();
  next();
});

studyPlanSchema.index({ student: 1, subject: 1, createdAt: -1 });

module.exports = mongoose.model("StudyPlan", studyPlanSchema);

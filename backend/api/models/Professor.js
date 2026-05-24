const mongoose = require('mongoose');

/**
 * Mongoose schema for the Professor model.
 *
 * Represents a professor with contact info, department, and active status.
 * Used as a normalized reference from Subject.professor and Course.coordenador.
 *
 * @typedef {Object} Professor
 * @property {string} nome            - Nome completo do professor (obrigatório).
 * @property {string} email           - Email institucional (obrigatório, único, lowercase).
 * @property {string} [cpf]           - CPF do professor (único quando informado — sparse index).
 * @property {string} departamento    - Departamento acadêmico (enum).
 * @property {boolean} ativo          - Se o professor está ativo (default: true).
 * @property {Date} createdAt         - Gerado automaticamente pelo Mongoose timestamps.
 * @property {Date} updatedAt         - Gerado automaticamente pelo Mongoose timestamps.
 */

// N-1: enum expandido para cobrir os departamentos mais comuns das unidades FATEC SP.
// O script de migração usa 'Computação' como placeholder — cada registro deve ser
// corrigido manualmente (ou via painel Admin futuro) após a Fase 1 da migração.
const DEPARTAMENTOS = [
  'Computação',
  'Eletrônica',
  'Mecânica',
  'Informática',
  'Análise e Desenvolvimento de Sistemas',
  'Gestão Empresarial',
  'Logística',
  'Manutenção de Aeronaves',
  'Automação Industrial',
  'Outros',
];

const professorSchema = new mongoose.Schema(
  {
    nome: {
      type: String,
      required: [true, 'Nome do professor é obrigatório'],
      trim: true
    },
    email: {
      type: String,
      required: [true, 'Email do professor é obrigatório'],
      unique: true,
      lowercase: true,
      trim: true,
      // N-2: valida formato de email antes de persistir
      validate: {
        validator: (v) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v),
        message: 'Email inválido',
      },
    },
    cpf: {
      type: String,
      unique: true,
      sparse: true, // Permite múltiplos documentos sem CPF (null não viola unique)
      trim: true
    },
    departamento: {
      type: String,
      enum: {
        values: DEPARTAMENTOS,
        message: `Departamento deve ser um de: ${DEPARTAMENTOS.join(', ')}`
      },
      required: [true, 'Departamento é obrigatório']
    },
    ativo: {
      type: Boolean,
      default: true
    }
  },
  {
    timestamps: true // Gera createdAt e updatedAt automaticamente
  }
);

// S-2: email já tem unique: true — gera índice único implícito.
// O .index({ email: 1 }) explícito era redundante e foi removido.

module.exports = mongoose.model('Professor', professorSchema);

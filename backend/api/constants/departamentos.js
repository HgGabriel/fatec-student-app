/**
 * Lista de departamentos acadêmicos válidos para professores.
 *
 * Cobre as unidades FATEC SP mais comuns. Usada como enum em `User.departamento`
 * (quando role === "professor") e como referência em migrações de dados.
 *
 * @module constants/departamentos
 */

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

module.exports = { DEPARTAMENTOS };

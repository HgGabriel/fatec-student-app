'use strict';

/**
 * Cria o primeiro administrador de um banco vazio.
 *
 * `POST /api/admin` exige o login de um admin, então o primeiro precisa ser
 * criado por quem tem acesso ao banco. Depois dele, use a própria rota.
 *
 * Variáveis de ambiente (podem ficar em backend/api/.env durante a execução):
 *   MONGODB_URI, ADMIN_NOME, ADMIN_CPF, ADMIN_EMAIL, ADMIN_SENHA
 *
 * Uso, em backend/api:
 *   npm run create-admin
 *
 * Não altera usuário existente: se o CPF ou o email já estiver em uso, aborta.
 */

const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });

const mongoose = require('mongoose');
const User = require('../models/User');
const { isValidCpf } = require('../utils/cpfValidator');
const { connect } = require('./db-connect');

const TAMANHO_MINIMO_SENHA = 8;

/**
 * Valida os dados e cria o admin. Exige uma conexão Mongoose aberta.
 *
 * @param {{nome?: string, cpf?: string, email?: string, senha?: string}} dados
 * @returns {Promise<import('mongoose').Document>}
 */
async function createFirstAdmin({ nome, cpf, email, senha }) {
  if (!nome || !cpf || !email || !senha) {
    throw new Error('Defina ADMIN_NOME, ADMIN_CPF, ADMIN_EMAIL e ADMIN_SENHA.');
  }

  const cpfLimpo = cpf.replace(/\D/g, '');
  if (!isValidCpf(cpfLimpo)) {
    throw new Error('ADMIN_CPF não é um CPF válido.');
  }

  if (senha.length < TAMANHO_MINIMO_SENHA) {
    throw new Error(`ADMIN_SENHA precisa ter pelo menos ${TAMANHO_MINIMO_SENHA} caracteres.`);
  }

  const emailLimpo = email.trim().toLowerCase();
  if (await User.exists({ $or: [{ cpf: cpfLimpo }, { email: emailLimpo }] })) {
    throw new Error('Já existe um usuário com este CPF ou email. Nada foi alterado.');
  }

  return User.create({ nome, cpf: cpfLimpo, email: emailLimpo, senha, role: 'admin' });
}

async function main() {
  await connect();
  await createFirstAdmin({
    nome: process.env.ADMIN_NOME,
    cpf: process.env.ADMIN_CPF,
    email: process.env.ADMIN_EMAIL,
    senha: process.env.ADMIN_SENHA,
  });
  console.log('Administrador criado. Remova ADMIN_SENHA do ambiente.');
}

if (require.main === module) {
  main()
    .catch((err) => {
      console.error('Administrador não criado:', err.message);
      process.exitCode = 1;
    })
    .finally(() => mongoose.disconnect());
}

module.exports = { createFirstAdmin };

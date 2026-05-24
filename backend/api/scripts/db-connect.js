'use strict';

/**
 * Utilitário de conexão MongoDB compartilhado pelos scripts de migração.
 *
 * N-9: a função connect() estava copy-pasted em migrate-professor.js e nas
 * duas migrations. Este módulo centraliza a lógica e evita drift futuro.
 *
 * Uso:
 *   require('dotenv').config(...);           // cada script carrega seu .env
 *   const mongoose = require('mongoose');    // cada script usa mongoose diretamente
 *   const { connect } = require('./db-connect');  // ou '../scripts/db-connect'
 *   await connect();
 */

const mongoose = require('mongoose');

/**
 * Conecta ao MongoDB usando MONGODB_URI do ambiente.
 * Aborta o processo se a variável não estiver definida.
 *
 * @returns {Promise<void>}
 */
async function connect() {
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    console.error('❌  MONGODB_URI não definida. Abortando.');
    process.exit(1);
  }
  await mongoose.connect(uri);
  console.log('✅  Conectado ao MongoDB.');
}

module.exports = { connect };

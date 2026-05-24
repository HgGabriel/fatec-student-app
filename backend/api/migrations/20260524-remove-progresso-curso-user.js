/**
 * Migration: 20260524-remove-progresso-curso-user
 *
 * PROBLEMA
 * --------
 * `User.progressoCurso` foi removido do schema em PRD 04 — o valor nunca era
 * mantido em sync com o estado real das notas. Agora é calculado on-the-fly
 * em `studentController.getStudentData`. Documentos existentes ainda carregam
 * o campo `progressoCurso` no MongoDB; esta migration remove para liberar
 * espaço e evitar leitura confusa em snapshots.
 *
 * UP
 * --
 * $unset progressoCurso em todos os documentos da coleção `users`.
 *
 * DOWN
 * ----
 * Não há reversão de dados: o valor original não pode ser reconstituído sem
 * recalculá-lo a partir das matrizes de notas (que é justamente o que o
 * controller agora faz). Em caso de rollback do código, basta deixar o campo
 * ausente; o schema antigo aplicaria default: 0.
 *
 * IDEMPOTÊNCIA
 * ------------
 * $unset em documentos que já não possuem o campo é no-op.
 *
 * USO
 * ---
 *   MONGODB_URI=<uri> node backend/api/migrations/20260524-remove-progresso-curso-user.js up
 *
 * PRÉ-EXECUÇÃO
 * ------------
 * 1. npm test — todos os testes verdes
 * 2. Registrar contagem: db.users.countDocuments({ progressoCurso: { $exists: true } })
 * 3. Confirmar backup Atlas ou mongodump local
 *
 * PÓS-EXECUÇÃO
 * ------------
 * 1. Verificar: db.users.countDocuments({ progressoCurso: { $exists: true } }) === 0
 * 2. npm test — nenhum teste novo deve falhar
 */

'use strict';

require('dotenv').config({ path: require('path').resolve(__dirname, '../.env') });

const mongoose = require('mongoose');
const { connect } = require('../scripts/db-connect');

async function up() {
  const db = mongoose.connection.db;

  console.log('\n── Pré-contagem ──');
  const total = await db.collection('users').countDocuments({});
  const comProgresso = await db.collection('users').countDocuments({
    progressoCurso: { $exists: true },
  });
  console.log(`   Total de users: ${total}`);
  console.log(`   Users com progressoCurso: ${comProgresso}`);

  if (comProgresso === 0) {
    console.log('\n✅  Nenhum documento a migrar. Migration já aplicada.');
    return;
  }

  console.log('\n── Executando $unset ──');
  const result = await db.collection('users').updateMany(
    {},
    { $unset: { progressoCurso: '' } }
  );
  console.log(`   matchedCount:  ${result.matchedCount}`);
  console.log(`   modifiedCount: ${result.modifiedCount}`);

  const restantes = await db.collection('users').countDocuments({
    progressoCurso: { $exists: true },
  });
  if (restantes > 0) {
    throw new Error(`❌  ${restantes} documento(s) ainda com progressoCurso após migration.`);
  }

  console.log('\n✅  up() concluído. progressoCurso removido de todos os users.');
}

async function down() {
  console.log('\nℹ️   down(): nada a fazer. O valor original de progressoCurso não pode ser');
  console.log('    reconstituído. Para reverter o código, basta deixar o campo ausente;');
  console.log('    o schema antigo aplica default: 0 em leituras.');
}

async function main() {
  const direction = process.argv[2];
  if (!['up', 'down'].includes(direction)) {
    console.error('❌  Uso: node 20260524-remove-progresso-curso-user.js <up|down>');
    process.exit(1);
  }

  await connect();

  try {
    if (direction === 'up')   await up();
    if (direction === 'down') await down();
  } catch (err) {
    console.error('❌  Erro durante migration:', err.message);
    await mongoose.disconnect();
    process.exit(1);
  }

  await mongoose.disconnect();
  console.log('✅  Desconectado. Concluído.');
}

main();

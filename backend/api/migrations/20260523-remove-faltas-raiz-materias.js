/**
 * Migration: 20260523-remove-faltas-raiz-materias
 *
 * PROBLEMA
 * --------
 * `materiaMatriculadaSchema` tinha um campo raiz `faltas` duplicado.
 * A fonte canônica sempre foi `presenca.faltas`. O campo raiz foi removido
 * do schema Mongoose (PRD 03), mas documentos existentes no MongoDB ainda
 * carregam o campo no disco — esta migration faz o cleanup.
 *
 * UP
 * --
 * Remove `materias[*].faltas` de todos os documentos User via $unset com
 * array filter posicional ($[]), que atinge todos os elementos do array.
 *
 * DOWN
 * ----
 * Restaura `materias[*].faltas = 0` em todos os documentos (valor default
 * original). Não é possível recuperar valores não-zero; o down é apenas
 * para reverter a remoção do campo, não os dados originais.
 *
 * IDEMPOTÊNCIA
 * ------------
 * $unset em campo inexistente é no-op: rodar up() duas vezes é seguro.
 *
 * USO
 * ---
 *   MONGODB_URI=<uri> node backend/api/migrations/20260523-remove-faltas-raiz-materias.js up
 *   MONGODB_URI=<uri> node backend/api/migrations/20260523-remove-faltas-raiz-materias.js down
 *
 * PRÉ-EXECUÇÃO (conforme migration-strategy.md)
 * -----------------------------------------------
 * 1. npm test — todos os testes verdes
 * 2. Registrar contagem: db.users.countDocuments({})
 * 3. Confirmar backup Atlas ou mongodump local
 *
 * PÓS-EXECUÇÃO
 * ------------
 * 1. Verificar: db.users.countDocuments({ 'materias.faltas': { $exists: true } }) === 0
 * 2. npm test — nenhum teste novo deve falhar
 */

'use strict';

require('dotenv').config({ path: require('path').resolve(__dirname, '../.env') });

const mongoose = require('mongoose');
const { connect } = require('../scripts/db-connect'); // N-9: connect() centralizado

// ── up() ─────────────────────────────────────────────────────────────────────

async function up() {
  const db = mongoose.connection.db;

  console.log('\n── Pré-contagem ──');
  const total   = await db.collection('users').countDocuments({});
  const comFaltas = await db.collection('users').countDocuments({
    'materias.faltas': { $exists: true },
  });
  console.log(`   Total de users: ${total}`);
  console.log(`   Users com materias[*].faltas: ${comFaltas}`);

  if (comFaltas === 0) {
    console.log('\n✅  Nenhum documento a migrar. Migration já aplicada ou campo nunca existiu.');
    return;
  }

  console.log('\n── Executando $unset ──');
  const result = await db.collection('users').updateMany(
    {},
    { $unset: { 'materias.$[].faltas': '' } }
  );
  console.log(`   matchedCount:  ${result.matchedCount}`);
  console.log(`   modifiedCount: ${result.modifiedCount}`);

  // Verificação pós
  const restantes = await db.collection('users').countDocuments({
    'materias.faltas': { $exists: true },
  });
  if (restantes > 0) {
    throw new Error(`❌  ${restantes} documento(s) ainda com materias[*].faltas após migration.`);
  }

  console.log('\n✅  up() concluído. Campo materias[*].faltas removido de todos os documentos.');
}

// ── down() ───────────────────────────────────────────────────────────────────

async function down() {
  const db = mongoose.connection.db;

  console.log('\n⚠️   down(): restaurando materias[*].faltas = 0 em todos os users...');
  console.log('    ATENÇÃO: valores originais não-zero são irrecuperáveis por este script.');

  const result = await db.collection('users').updateMany(
    { 'materias.0': { $exists: true } }, // Só users que têm pelo menos uma matéria
    { $set: { 'materias.$[].faltas': 0 } }
  );
  console.log(`   matchedCount:  ${result.matchedCount}`);
  console.log(`   modifiedCount: ${result.modifiedCount}`);
  console.log('\n✅  down() concluído. Campo materias[*].faltas restaurado com valor 0.');
}

// ── Entry point ───────────────────────────────────────────────────────────────

async function main() {
  const direction = process.argv[2];
  if (!['up', 'down'].includes(direction)) {
    console.error('❌  Uso: node 20260523-remove-faltas-raiz-materias.js <up|down>');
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

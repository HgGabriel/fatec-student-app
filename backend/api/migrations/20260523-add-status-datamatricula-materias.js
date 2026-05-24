/**
 * Migration: 20260523-add-status-datamatricula-materias
 *
 * PROBLEMA
 * --------
 * `materiaMatriculadaSchema` ganhou três novos campos em PRD 03:
 *   - `status` (enum: ativo|concluído|reprovado|desistido, required, default: ativo)
 *   - `dataMatricula` (Date, required, default: Date.now)
 *   - `dataConclusao` (Date, opcional)
 * Documentos existentes no MongoDB não possuem esses campos — o schema Mongoose
 * usa `default`, mas `default` só é aplicado a documentos novos ou em save().
 * Esta migration preenche os campos ausentes via updateMany com arrayFilters.
 *
 * UP
 * --
 * Para cada elemento de `materias[]` sem o campo `status`, define:
 *   - `status` = "ativo"
 *   - `dataMatricula` = data de execução da migration
 * Usa arrayFilters para ser cirúrgico: não sobrescreve elementos que já têm
 * `status` (idempotente).
 *
 * DOWN
 * ----
 * Remove os campos `status`, `dataMatricula` e `dataConclusao` de todos os
 * elementos de `materias[]` via $unset + $[].
 *
 * IDEMPOTÊNCIA
 * ------------
 * up(): arrayFilter `{ 'elem.status': { $exists: false } }` garante que
 * rodar duas vezes não sobrescreve um status já definido.
 *
 * USO
 * ---
 *   MONGODB_URI=<uri> node backend/api/migrations/20260523-add-status-datamatricula-materias.js up
 *   MONGODB_URI=<uri> node backend/api/migrations/20260523-add-status-datamatricula-materias.js down
 *
 * PRÉ-EXECUÇÃO (conforme migration-strategy.md)
 * -----------------------------------------------
 * 1. npm test — todos os testes verdes
 * 2. Registrar contagem: db.users.countDocuments({ 'materias.status': { $exists: false } })
 * 3. Confirmar backup Atlas ou mongodump local
 *
 * PÓS-EXECUÇÃO
 * ------------
 * 1. Verificar: db.users.countDocuments({ 'materias.status': { $exists: false } }) === 0
 * 2. npm test — nenhum teste novo deve falhar
 */

'use strict';

require('dotenv').config({ path: require('path').resolve(__dirname, '../.env') });

const mongoose = require('mongoose');
const { connect } = require('../scripts/db-connect'); // N-9: connect() centralizado

// ── up() ─────────────────────────────────────────────────────────────────────

async function up() {
  const db = mongoose.connection.db;
  const now = new Date();

  console.log('\n── Pré-contagem ──');
  const totalUsers     = await db.collection('users').countDocuments({});
  const semStatus      = await db.collection('users').countDocuments({
    'materias.status': { $exists: false },
  });
  console.log(`   Total de users: ${totalUsers}`);
  console.log(`   Users com ao menos uma materia sem status: ${semStatus}`);

  if (semStatus === 0) {
    console.log('\n✅  Nenhum documento a migrar. Migration já aplicada.');
    return;
  }

  console.log('\n── Executando $set via arrayFilters ──');
  const result = await db.collection('users').updateMany(
    { 'materias.0': { $exists: true } },                    // só users com materias
    {
      $set: {
        'materias.$[elem].status':       'ativo',
        'materias.$[elem].dataMatricula': now,
      },
    },
    {
      arrayFilters: [{ 'elem.status': { $exists: false } }], // apenas elementos sem status
    }
  );
  console.log(`   matchedCount:  ${result.matchedCount}`);
  console.log(`   modifiedCount: ${result.modifiedCount}`);

  // Verificação pós
  const restantes = await db.collection('users').countDocuments({
    'materias.status': { $exists: false },
  });
  if (restantes > 0) {
    throw new Error(`❌  ${restantes} documento(s) ainda com materias[*].status ausente após migration.`);
  }

  console.log('\n✅  up() concluído. status e dataMatricula definidos em todos os elementos de materias[].');
}

// ── down() ───────────────────────────────────────────────────────────────────

async function down() {
  const db = mongoose.connection.db;

  console.log('\n⚠️   down(): removendo status, dataMatricula e dataConclusao de materias[]...');
  console.log('    ATENÇÃO: statuses não-padrão (concluído, reprovado, desistido) serão perdidos.');

  const result = await db.collection('users').updateMany(
    { 'materias.0': { $exists: true } },
    {
      $unset: {
        'materias.$[].status':       '',
        'materias.$[].dataMatricula': '',
        'materias.$[].dataConclusao': '',
      },
    }
  );
  console.log(`   matchedCount:  ${result.matchedCount}`);
  console.log(`   modifiedCount: ${result.modifiedCount}`);
  console.log('\n✅  down() concluído. Campos de matrícula removidos.');
}

// ── Entry point ───────────────────────────────────────────────────────────────

async function main() {
  const direction = process.argv[2];
  if (!['up', 'down'].includes(direction)) {
    console.error('❌  Uso: node 20260523-add-status-datamatricula-materias.js <up|down>');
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

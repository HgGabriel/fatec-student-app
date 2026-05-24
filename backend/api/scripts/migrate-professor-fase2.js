/**
 * Script ad-hoc — Migração de Professor (Fase 2 de 2) — **HISTÓRICO/DEPRECATED**
 *
 * ⚠️  Este script foi superado pela Fase 3 (unificação Professor → User). Schemas
 *     atuais referenciam `User` (com `role="professor"`), não mais `Professor`.
 *     Para migrar dados, use [`migrate-professor-to-user.js`](./migrate-professor-to-user.js).
 *     Mantido como registro histórico.
 *
 * OBJETIVO (original)
 * -------------------
 * Atualizar documentos legados de Subject e Course no MongoDB que ainda armazenam
 * o professor/coordenador como subdocumento embutido `{ nome, email }`.
 *
 * Após o PRD 03, os schemas esperam um ObjectId com ref: 'Professor'. Documentos
 * criados ANTES do deploy do PRD 03 precisam ser migrados para ObjectId.
 *
 * PRÉ-REQUISITO
 * -------------
 * 1. Fase 1 executada com sucesso: `professor-email-map.json` disponível em scripts/.
 *    O arquivo mapeia email (lowercase) → ObjectId string do model Professor.
 * 2. Se `professor-email-map.json` não existir, o script usa a coleção Professor
 *    diretamente (fallback automático).
 *
 * IDEMPOTÊNCIA
 * ------------
 * - Procura apenas documentos onde `professor` / `coordenador` têm um campo `email`
 *   (subdoc legado). Documentos já migrados (ObjectId) não são afetados.
 * - Seguro para rodar mais de uma vez.
 *
 * UP / DOWN
 * ---------
 * Este script não tem `down()` autônomo: para desfazer, restaure o backup do MongoDB
 * (conforme migration-strategy.md). Manter backup ANTES de rodar.
 *
 * USO
 * ---
 *   MONGODB_URI=<uri> node backend/api/scripts/migrate-professor-fase2.js
 *   # Ou dentro do container:
 *   docker-compose exec api node /app/scripts/migrate-professor-fase2.js
 *
 * PÓS-EXECUÇÃO
 * ------------
 * 1. Verificar: db.subjects.countDocuments({ 'professor.email': { $exists: true } }) === 0
 * 2. Verificar: db.courses.countDocuments({ 'coordenador.email': { $exists: true } }) === 0
 * 3. npm test — todos os testes devem permanecer verdes.
 */

'use strict';

require('dotenv').config({ path: require('path').resolve(__dirname, '../.env') });

const path     = require('path');
const fs       = require('fs');
const mongoose = require('mongoose');
const { connect } = require('./db-connect');

// ── Helpers ───────────────────────────────────────────────────────────────────

/**
 * Carrega o mapa email → ObjectId string.
 * Primeiro tenta o arquivo JSON gerado pela Fase 1.
 * Se não existir, deriva diretamente da coleção Professor.
 *
 * @param {import('mongoose').Connection} db - Conexão raw do Mongoose.
 * @returns {Promise<Map<string, string>>}
 */
async function carregarEmailMap(db) {
  const jsonPath = path.resolve(__dirname, 'professor-email-map.json');

  if (fs.existsSync(jsonPath)) {
    console.log(`📂  Carregando mapa de ${jsonPath}`);
    const raw = JSON.parse(fs.readFileSync(jsonPath, 'utf8'));
    return new Map(Object.entries(raw));
  }

  console.log('⚠️   professor-email-map.json não encontrado. Derivando da coleção Professor...');
  const profs = await db.collection('professors').find({}, { projection: { email: 1 } }).toArray();
  const map = new Map();
  for (const p of profs) {
    if (p.email) map.set(p.email.toLowerCase().trim(), p._id.toString());
  }
  console.log(`   ${map.size} professor(es) carregados do banco.`);
  return map;
}

// ── Main ──────────────────────────────────────────────────────────────────────

async function main() {
  await connect();
  const db = mongoose.connection.db;

  const emailMap = await carregarEmailMap(db);

  if (emailMap.size === 0) {
    console.error('❌  Nenhum Professor encontrado. Execute a Fase 1 primeiro.');
    process.exit(1);
  }

  // ── Migração de Subject.professor ─────────────────────────────────────────

  console.log('\n── Subjects com professor como subdoc ──');
  const subjects = await db.collection('subjects')
    .find({ 'professor.email': { $exists: true } })
    .toArray();

  console.log(`   ${subjects.length} Subject(s) legada(s) encontrada(s).`);

  let subjectOk = 0;
  let subjectSemMapa = 0;

  for (const s of subjects) {
    const email = s.professor?.email?.toLowerCase().trim();
    const professorId = email ? emailMap.get(email) : null;

    if (!professorId) {
      console.warn(`   ⚠️  Subject "${s.nome}" (${s._id}): email "${email}" não está no mapa. Pulando.`);
      subjectSemMapa++;
      continue;
    }

    await db.collection('subjects').updateOne(
      { _id: s._id },
      { $set: { professor: new mongoose.Types.ObjectId(professorId) } }
    );
    subjectOk++;
  }

  console.log(`   ✅  ${subjectOk} atualizada(s) · ⚠️  ${subjectSemMapa} sem mapeamento.`);

  // ── Migração de Course.coordenador ────────────────────────────────────────

  console.log('\n── Courses com coordenador como subdoc ──');
  const courses = await db.collection('courses')
    .find({ 'coordenador.email': { $exists: true } })
    .toArray();

  console.log(`   ${courses.length} Course(s) legado(s) encontrado(s).`);

  let courseOk = 0;
  let courseSemMapa = 0;

  for (const c of courses) {
    const email = c.coordenador?.email?.toLowerCase().trim();
    const professorId = email ? emailMap.get(email) : null;

    if (!professorId) {
      console.warn(`   ⚠️  Course "${c.nome}" (${c._id}): email "${email}" não está no mapa. Pulando.`);
      courseSemMapa++;
      continue;
    }

    await db.collection('courses').updateOne(
      { _id: c._id },
      { $set: { coordenador: new mongoose.Types.ObjectId(professorId) } }
    );
    courseOk++;
  }

  console.log(`   ✅  ${courseOk} atualizado(s) · ⚠️  ${courseSemMapa} sem mapeamento.`);

  // ── Relatório final ───────────────────────────────────────────────────────

  console.log('\n══ Relatório ════════════════════════════════════════════');
  console.log(`   Subject.professor  → ${subjectOk} migrado(s), ${subjectSemMapa} ignorado(s).`);
  console.log(`   Course.coordenador → ${courseOk} migrado(s), ${courseSemMapa} ignorado(s).`);

  if (subjectSemMapa + courseSemMapa > 0) {
    console.log('\n⚠️   Documentos ignorados têm professor/coordenador cujo email não está no mapa.');
    console.log('     Execute a Fase 1 novamente para criar os Professors faltantes,');
    console.log('     depois rode esta Fase 2 novamente (operação idempotente).');
  } else {
    console.log('\n✅  Migração completa. Todos os subdocs foram convertidos para ObjectId.');
    console.log('    Verifique com:');
    console.log("    db.subjects.countDocuments({ 'professor.email': { $exists: true } })  // esperado: 0");
    console.log("    db.courses.countDocuments({ 'coordenador.email': { $exists: true } }) // esperado: 0");
  }

  await mongoose.disconnect();
  console.log('\n✅  Desconectado. Script concluído.');
}

main().catch(err => {
  console.error('❌  Erro fatal:', err);
  mongoose.disconnect().finally(() => process.exit(1));
});

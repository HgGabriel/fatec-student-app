/**
 * Script ad-hoc — Migração de Professor (Fase 1 de 2) — **HISTÓRICO/DEPRECATED**
 *
 * ⚠️  Este script foi superado pela Fase 3 (unificação Professor → User). O modelo
 *     `Professor` foi removido em favor de `User` com `role="professor"`. Para
 *     migrar dados, use [`migrate-professor-to-user.js`](./migrate-professor-to-user.js).
 *     Mantido apenas como registro histórico — execução irá falhar com
 *     "Cannot find module '../models/Professor'".
 *
 * OBJETIVO (original)
 * -------------------
 * Extrair todos os subdocumentos `professor` (de Subject) e `coordenador` (de Course),
 * criar/encontrar um documento `Professor` por email e imprimir o mapa email → ObjectId
 * que será usado na Fase 2 (atualizar Subject.professor e Course.coordenador para refs).
 *
 * IDEMPOTÊNCIA
 * ------------
 * Usa findOneAndUpdate com upsert:true — rodar duas vezes não duplica registros.
 *
 * DEPARTAMENTO
 * ------------
 * Subject/Course não armazenam o departamento do professor. O script cria os registros
 * com departamento='Computação' (placeholder). Após a migração, revise e atualize
 * manualmente o campo `departamento` em cada Professor via Mongo Shell ou painel Admin.
 * Professores criados com placeholder são listados ao final do log.
 *
 * USO
 * ---
 *   MONGODB_URI=<uri> node backend/api/scripts/migrate-professor.js
 *   # Ou, dentro do container:
 *   docker-compose exec api node /app/scripts/migrate-professor.js
 *
 * PRÉ-REQUISITO
 * -------------
 * - Model Professor.js já existe em models/
 * - MONGODB_URI disponível via .env ou variável de ambiente
 */

'use strict';

require('dotenv').config({ path: require('path').resolve(__dirname, '../.env') });

const mongoose = require('mongoose');
const { connect } = require('./db-connect'); // N-9: connect() centralizado

// ── Helpers ───────────────────────────────────────────────────────────────────

/**
 * Dado um conjunto de {nome, email} extraídos dos modelos existentes,
 * faz upsert no model Professor e retorna o mapa email → ObjectId.
 *
 * @param {Array<{nome: string, email: string}>} candidates
 * @param {mongoose.Model} Professor
 * @returns {Promise<Map<string, string>>} email (lowercase) → ObjectId string
 */
async function upsertProfessores(candidates, Professor) {
  const emailMap = new Map(); // email → ObjectId
  const criados  = [];        // emails criados com departamento placeholder

  for (const { nome, email } of candidates) {
    if (!email) continue;                      // skip se sem email
    const key = email.toLowerCase().trim();

    // S-6: pré-consulta para detecção confiável de insert vs update
    // (heurística de 5 s era falha para migrações lentas)
    const jaExistia = await Professor.exists({ email: key });
    const doc = await Professor.findOneAndUpdate(
      { email: key },
      {
        $setOnInsert: {
          nome:         nome || 'Professor',   // fallback se nome vazio
          email:        key,
          departamento: 'Computação',          // placeholder — revisar manualmente
          ativo:        true
        }
      },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );

    if (doc) {
      emailMap.set(key, doc._id.toString());
      if (!jaExistia) criados.push(key); // S-6: insert confirmado pela pré-consulta
    }
  }

  return { emailMap, criados };
}

// ── Main ──────────────────────────────────────────────────────────────────────

async function main() {
  await connect();

  // Carrega modelos depois de conectar (evita problema de registro antes da conn)
  const Subject   = require('../models/Subject');
  const Course    = require('../models/Course');
  const Professor = require('../models/Professor');

  console.log('\n── Extraindo professores de Subject ──');
  const subjects = await Subject.find({}, 'professor').lean();
  const subjectCandidates = subjects
    .filter(s => s.professor && s.professor.email)
    .map(s => ({ nome: s.professor.nome, email: s.professor.email }));

  console.log(`   ${subjects.length} Subject(s) encontradas, `
    + `${subjectCandidates.length} com professor.email.`);

  console.log('\n── Extraindo coordenadores de Course ──');
  const courses = await Course.find({}, 'coordenador').lean();
  const courseCandidates = courses
    .filter(c => c.coordenador && c.coordenador.email)
    .map(c => ({ nome: c.coordenador.nome, email: c.coordenador.email }));

  console.log(`   ${courses.length} Course(s) encontrados, `
    + `${courseCandidates.length} com coordenador.email.`);

  // Deduplica por email (lowercase) antes de upsert
  const allByEmail = new Map();
  for (const c of [...subjectCandidates, ...courseCandidates]) {
    const key = c.email.toLowerCase().trim();
    if (!allByEmail.has(key)) allByEmail.set(key, c);
  }
  const uniqueCandidates = [...allByEmail.values()];
  console.log(`\n── ${uniqueCandidates.length} email(s) único(s) para upsert ──`);

  const { emailMap, criados } = await upsertProfessores(uniqueCandidates, Professor);

  // ── Relatório ──────────────────────────────────────────────────────────────

  console.log('\n══ Mapa email → ObjectId ══════════════════════════════');
  if (emailMap.size === 0) {
    console.log('   (vazio — nenhum professor/coordenador com email encontrado)');
  } else {
    for (const [email, id] of emailMap.entries()) {
      console.log(`   ${email}  →  ${id}`);
    }
  }

  if (criados.length > 0) {
    console.log('\n⚠️  Professores criados com departamento=Computação (placeholder):');
    criados.forEach(e => console.log(`   • ${e}`));
    console.log('   Revise e atualize o campo `departamento` manualmente.\n');
  } else {
    console.log('\n✅  Nenhum novo Professor criado (todos já existiam).\n');
  }

  // Persiste o mapa em JSON para uso na Fase 2
  const fs      = require('fs');
  const outPath = require('path').resolve(__dirname, 'professor-email-map.json');
  fs.writeFileSync(outPath, JSON.stringify(Object.fromEntries(emailMap), null, 2), 'utf8');
  console.log(`💾  Mapa salvo em: ${outPath}`);
  console.log('    Use esse arquivo na Fase 2 para atualizar Subject.professor e Course.coordenador.\n');

  await mongoose.disconnect();
  console.log('✅  Desconectado. Script concluído.');
}

main().catch(err => {
  console.error('❌  Erro fatal:', err);
  mongoose.disconnect().finally(() => process.exit(1));
});

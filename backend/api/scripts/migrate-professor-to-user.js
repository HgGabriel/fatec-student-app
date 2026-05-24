/**
 * Script ad-hoc — Migração de Professor → User (Fase 3 / unificação role-based)
 *
 * OBJETIVO
 * --------
 * Eliminar a collection `professors`, unificando professor em `User` com
 * role="professor". Após o sucesso desta migração, a collection `professors`
 * pode ser dropada manualmente e o model `models/Professor.js` removido.
 *
 * O QUE FAZ
 * ---------
 * 1. Para cada documento em `professors`:
 *    - Localiza um User com mesmo email (lowercase, trim).
 *    - Se existe e role==="professor": copia `departamento` e `ativo` para o User.
 *    - Se existe e role!=="professor": loga conflito (não altera role automaticamente).
 *    - Se não existe: loga como pendência — admin precisa criar o User manualmente
 *      (User exige `senha`; criar com senha temporária acoplaria fluxo de email).
 * 2. Para cada `Subject` com `professor` apontando para um ObjectId de Professor:
 *    - Resolve via email → User._id; troca a ref.
 *    - Loga Subjects órfãos.
 * 3. Para cada `Course.coordenador` apontando para Professor: idem.
 * 4. Imprime relatório final.
 *
 * IDEMPOTÊNCIA
 * ------------
 * - Roda em qualquer estado intermediário. Subjects/Courses cuja `professor`/`coordenador`
 *   já aponta para User._id válido são preservados sem alteração.
 *
 * USO
 * ---
 *   MONGODB_URI=<uri> node backend/api/scripts/migrate-professor-to-user.js
 *   # Dentro do container:
 *   docker-compose exec api node /app/scripts/migrate-professor-to-user.js
 *
 * PÓS-EXECUÇÃO (manual)
 * ---------------------
 * 1. Validar Subjects/Courses órfãos no log e corrigi-los manualmente.
 * 2. db.professors.countDocuments() — quantos restam.
 * 3. db.professors.drop() — após backup.
 * 4. Remover backend/api/models/Professor.js e referências (já feitas no PR principal).
 */

'use strict';

require('dotenv').config({ path: require('path').resolve(__dirname, '../.env') });

const mongoose = require('mongoose');
const { connect } = require('./db-connect');

async function main() {
  await connect();
  const db = mongoose.connection.db;

  const profs = await db.collection('professors').find({}).toArray();
  console.log(`\n── ${profs.length} Professor(es) encontrado(s) ──`);

  // Indexa Professor por _id e por email
  const profByEmail = new Map();
  const profIdToEmail = new Map();
  for (const p of profs) {
    const email = (p.email || '').toLowerCase().trim();
    if (email) {
      profByEmail.set(email, p);
      profIdToEmail.set(p._id.toString(), email);
    }
  }

  // ── 1. Sincroniza departamento/ativo em Users existentes ────────────────────

  console.log('\n── Atualizando Users com role="professor" ──');
  let usersUpdated = 0;
  const conflitos = [];
  const pendentes = [];

  for (const p of profs) {
    const email = (p.email || '').toLowerCase().trim();
    if (!email) continue;

    const user = await db.collection('users').findOne({ email });
    if (!user) {
      pendentes.push({ email, nome: p.nome });
      continue;
    }

    if (user.role !== 'professor') {
      conflitos.push({ email, userRole: user.role, profDepartamento: p.departamento });
      continue;
    }

    const updates = {};
    if (p.departamento && user.departamento !== p.departamento) {
      updates.departamento = p.departamento;
    }
    if (typeof p.ativo === 'boolean' && user.ativo !== p.ativo) {
      updates.ativo = p.ativo;
    }
    if (Object.keys(updates).length > 0) {
      await db.collection('users').updateOne({ _id: user._id }, { $set: updates });
      usersUpdated++;
    }
  }

  console.log(`   ✅  ${usersUpdated} User(s) sincronizado(s).`);
  if (conflitos.length > 0) {
    console.warn(`   ⚠️  ${conflitos.length} conflito(s) de role (User existe mas role !== "professor"):`);
    conflitos.forEach(c => console.warn(`        ${c.email} (role atual: ${c.userRole})`));
  }
  if (pendentes.length > 0) {
    console.warn(`   ⚠️  ${pendentes.length} Professor(es) sem User correspondente — criar manualmente:`);
    pendentes.forEach(p => console.warn(`        ${p.email} (${p.nome})`));
  }

  // ── 2. Remapeia Subject.professor (Professor._id → User._id) ────────────────

  console.log('\n── Remapeando Subject.professor ──');
  const subjects = await db.collection('subjects').find({ professor: { $exists: true } }).toArray();
  let subjOk = 0, subjAlreadyOk = 0, subjOrfaos = 0;

  for (const s of subjects) {
    if (!s.professor) continue;

    // Se já é um User válido com role="professor", pula
    const asUser = await db.collection('users').findOne({ _id: s.professor, role: 'professor' });
    if (asUser) { subjAlreadyOk++; continue; }

    // Senão, tenta resolver via Professor._id → email → User
    const email = profIdToEmail.get(s.professor.toString());
    if (!email) {
      console.warn(`   ⚠️  Subject "${s.nome}" (${s._id}): professor ref ${s.professor} não está em Professor nem em User.`);
      subjOrfaos++;
      continue;
    }

    const user = await db.collection('users').findOne({ email, role: 'professor' });
    if (!user) {
      console.warn(`   ⚠️  Subject "${s.nome}" (${s._id}): email "${email}" não tem User com role="professor".`);
      subjOrfaos++;
      continue;
    }

    await db.collection('subjects').updateOne({ _id: s._id }, { $set: { professor: user._id } });
    subjOk++;
  }

  console.log(`   ✅  ${subjOk} remapeada(s) · ${subjAlreadyOk} já apontava(m) para User · ⚠️  ${subjOrfaos} órfã(s).`);

  // ── 3. Remapeia Course.coordenador ──────────────────────────────────────────

  console.log('\n── Remapeando Course.coordenador ──');
  const courses = await db.collection('courses').find({ coordenador: { $exists: true, $ne: null } }).toArray();
  let courseOk = 0, courseAlreadyOk = 0, courseOrfaos = 0;

  for (const c of courses) {
    if (!c.coordenador) continue;

    const asUser = await db.collection('users').findOne({ _id: c.coordenador, role: 'professor' });
    if (asUser) { courseAlreadyOk++; continue; }

    const email = profIdToEmail.get(c.coordenador.toString());
    if (!email) {
      console.warn(`   ⚠️  Course "${c.nome}" (${c._id}): coordenador ref ${c.coordenador} não está em Professor nem em User.`);
      courseOrfaos++;
      continue;
    }

    const user = await db.collection('users').findOne({ email, role: 'professor' });
    if (!user) {
      console.warn(`   ⚠️  Course "${c.nome}" (${c._id}): email "${email}" não tem User com role="professor".`);
      courseOrfaos++;
      continue;
    }

    await db.collection('courses').updateOne({ _id: c._id }, { $set: { coordenador: user._id } });
    courseOk++;
  }

  console.log(`   ✅  ${courseOk} remapeado(s) · ${courseAlreadyOk} já apontava(m) para User · ⚠️  ${courseOrfaos} órfão(s).`);

  // ── Relatório final ─────────────────────────────────────────────────────────

  console.log('\n══ Relatório ═══════════════════════════════════════════════');
  console.log(`   Users sincronizados (departamento/ativo): ${usersUpdated}`);
  console.log(`   Conflitos de role: ${conflitos.length}`);
  console.log(`   Professores sem User (pendência manual): ${pendentes.length}`);
  console.log(`   Subjects remapeadas: ${subjOk} (órfãs: ${subjOrfaos})`);
  console.log(`   Courses remapeados:  ${courseOk} (órfãos: ${courseOrfaos})`);

  if (pendentes.length === 0 && conflitos.length === 0 && subjOrfaos === 0 && courseOrfaos === 0) {
    console.log('\n✅  Migração limpa. Próximo passo (manual, após backup):');
    console.log('     db.professors.drop()');
  } else {
    console.log('\n⚠️  Há pendências. Resolva os itens acima antes de dropar a collection `professors`.');
  }

  await mongoose.disconnect();
  console.log('\n✅  Desconectado.');
}

main().catch(err => {
  console.error('❌  Erro fatal:', err);
  mongoose.disconnect().finally(() => process.exit(1));
});

/**
 * Conecta ao banco de dados MongoDB usando Mongoose com retry resiliente.
 *
 * PRD 04:
 * - Retry com backoff linear (5 tentativas, 5s × tentativa).
 * - Pool: maxPoolSize=50, minPoolSize=10, maxIdleTimeMS=45000,
 *   serverSelectionTimeoutMS=5000, socketTimeoutMS=45000.
 * - Profiler de slow queries (>100ms) em NODE_ENV !== 'production', via
 *   command monitoring do driver MongoDB (commandStarted/commandSucceeded).
 *
 * @async
 * @function connectDB
 * @returns {Promise<void>}
 */

const mongoose = require('mongoose');
require('dotenv').config();

const MONGODB_URI = process.env.MONGODB_URI;
const IS_DEV = process.env.NODE_ENV !== 'production';

const POOL_OPTIONS = {
  maxPoolSize: 50,
  minPoolSize: 10,
  maxIdleTimeMS: 45000,
  serverSelectionTimeoutMS: 5000,
  socketTimeoutMS: 45000,
  // Habilitado apenas em dev/staging para alimentar o profiler de slow queries.
  ...(IS_DEV ? { monitorCommands: true } : {}),
};

const MAX_ATTEMPTS = 5;
const BACKOFF_BASE_MS = 5000;
const SLOW_QUERY_MS = 100;

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const attachSlowQueryProfiler = () => {
  const client = mongoose.connection.getClient();
  if (!client || typeof client.on !== 'function') return;

  // commandStarted e commandSucceeded recebem objetos distintos; correlação
  // tem que ser por requestId em um Map externo.
  const pendingCommands = new Map();

  client.on('commandStarted', (event) => {
    pendingCommands.set(event.requestId, Date.now());
  });
  client.on('commandSucceeded', (event) => {
    const startedAt = pendingCommands.get(event.requestId);
    pendingCommands.delete(event.requestId);
    if (!startedAt) return;
    const elapsed = Date.now() - startedAt;
    if (elapsed > SLOW_QUERY_MS) {
      console.warn(
        `[slow-query ${elapsed}ms] ${event.commandName} on ${event.databaseName ?? 'n/a'}`
      );
    }
  });
  client.on('commandFailed', (event) => {
    pendingCommands.delete(event.requestId);
  });
};

const connectDB = async () => {
  if (!MONGODB_URI) {
    throw new Error('MONGODB_URI não definida.');
  }

  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
    try {
      await mongoose.connect(MONGODB_URI, POOL_OPTIONS);
      console.log('MongoDB conectado com sucesso.');

      if (IS_DEV) {
        attachSlowQueryProfiler();
      }
      return;
    } catch (err) {
      const isLast = attempt === MAX_ATTEMPTS;
      console.error(
        `Tentativa ${attempt}/${MAX_ATTEMPTS} de conexão MongoDB falhou:`,
        err.message
      );
      if (isLast) {
        throw new Error(
          `Esgotadas ${MAX_ATTEMPTS} tentativas de conexão MongoDB: ${err.message}`
        );
      }
      const delay = BACKOFF_BASE_MS * attempt;
      console.log(`Aguardando ${delay}ms antes da próxima tentativa...`);
      await sleep(delay);
    }
  }
};

module.exports = connectDB;

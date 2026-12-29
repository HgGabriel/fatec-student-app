const express = require('express');
const router = express.Router();
const rateLimit = require('express-rate-limit');
const authController = require('../controllers/authController');

// Em ambiente de teste o rate limiter é desativado para evitar 429 em suites
// sequenciais. Em produção mantém a lógica por CPF (isola tentativas por conta
// sem penalizar outros usuários no mesmo NAT da FATEC).
// Factory exportada para permitir que testes instanciem o limiter real com
// contador isolado (in-memory store é criado por chamada). Em produção é
// chamada apenas uma vez no boot do módulo.
const createLoginLimiter = () =>
  rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 5,
    standardHeaders: true,
    legacyHeaders: false,
    validate: { keyGeneratorIpFallback: false },
    // Só os dígitos: senão cada pontuação do mesmo CPF ganharia 5 tentativas novas
    keyGenerator: (req) => String(req.body?.cpf ?? '').replace(/\D/g, '') || req.ip,
    handler: (req, res) => {
      res.status(429).json({ message: 'Muitas tentativas de login. Tente novamente em 15 minutos.' });
    },
  });

const loginLimiter =
  process.env.NODE_ENV === 'test'
    ? (req, res, next) => next()
    : createLoginLimiter();

router.post('/login', loginLimiter, authController.login);

module.exports = router;

/**
 * @internal
 * Factory exportada APENAS para testes de integração que precisam do limiter
 * real com store isolado. Não chamar em código de produção.
 */
module.exports.createLoginLimiter = createLoginLimiter;
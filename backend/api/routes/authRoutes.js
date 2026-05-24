const express = require('express');
const router = express.Router();
const rateLimit = require('express-rate-limit');
const authController = require('../controllers/authController');

// Em ambiente de teste o rate limiter é desativado para evitar 429 em suites
// sequenciais. Em produção mantém a lógica por CPF (isola tentativas por conta
// sem penalizar outros usuários no mesmo NAT da FATEC).
const loginLimiter =
  process.env.NODE_ENV === 'test'
    ? (req, res, next) => next()
    : rateLimit({
        windowMs: 15 * 60 * 1000,
        max: 5,
        standardHeaders: true,
        legacyHeaders: false,
        keyGenerator: (req) => req.body?.cpf || req.ip,
        handler: (req, res) => {
          res.status(429).json({ message: 'Muitas tentativas de login. Tente novamente em 15 minutos.' });
        },
      });

router.post('/login', loginLimiter, authController.login);

module.exports = router;
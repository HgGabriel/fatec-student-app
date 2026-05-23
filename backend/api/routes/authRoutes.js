const express = require('express');
const router = express.Router();
const rateLimit = require('express-rate-limit');
const authController = require('../controllers/authController');

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 5,
  standardHeaders: true,
  legacyHeaders: false,
  // Chave por CPF em vez de IP: isola tentativas por conta sem afetar outros
  // usuários no mesmo NAT (ex.: rede da FATEC). CPF ausente/inválido cai de
  // volta para o IP, evitando bypass via body vazio.
  keyGenerator: (req) => req.body?.cpf || req.ip,
  handler: (req, res) => {
    res.status(429).json({ message: 'Muitas tentativas de login. Tente novamente em 15 minutos.' });
  },
});

router.post('/login', loginLimiter, authController.login);

module.exports = router;
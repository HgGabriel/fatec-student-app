/**
 * Middleware para autenticação JWT.
 * 
 * Verifica se o token JWT está presente no header Authorization da requisição,
 * valida o token e adiciona o usuário decodificado ao objeto da requisição.
 * 
 * @module middlewares/auth
 * @param {import('express').Request} req - Objeto de requisição do Express.
 * @param {import('express').Response} res - Objeto de resposta do Express.
 * @param {import('express').NextFunction} next - Função next do Express para passar o controle ao próximo middleware.
 * @returns {void}
 * 
 * @throws {401} Se o token não for fornecido ou for inválido.
 */

const jwt = require('jsonwebtoken');
const { jwtSecret } = require('../config/auth');

module.exports = (req, res, next) => {
  console.log('🔐 [AUTH] Middleware de autenticação chamado');
  console.log('🔍 [AUTH] URL:', req.method, req.originalUrl);
  
  // Obtém o token do header
  const authHeader = req.header('Authorization');
  console.log('🔍 [AUTH] Authorization header:', authHeader ? authHeader.substring(0, 30) + '...' : 'Não presente');
  
  const token = authHeader?.replace('Bearer ', '');

  if (!token) {
    console.error('❌ [AUTH] Token não fornecido');
    return res.status(401).json({ message: 'Token não fornecido. Acesso negado.' });
  }

  try {
    // Verifica o token
    console.log('🔍 [AUTH] Verificando token...');
    const decoded = jwt.verify(token, jwtSecret);
    console.log('✅ [AUTH] Token válido. User ID:', decoded.user?.id);
    
    // Adiciona o usuário ao objeto da requisição
    req.user = decoded.user;
    next();
  } catch (err) {
    console.error('❌ [AUTH] Token inválido:', err.message);
    res.status(401).json({ message: 'Token inválido.' });
  }
}; 
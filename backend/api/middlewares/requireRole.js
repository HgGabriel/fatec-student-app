const User = require('../models/User');

/**
 * Restringe a rota a usuários com um dos papéis informados.
 *
 * Deve ser usado depois de `auth`, que preenche `req.user.id`. O papel é lido
 * do banco a cada requisição, e não do JWT, para que um admin rebaixado ou
 * excluído perca o acesso na hora, sem esperar o token expirar.
 *
 * @param {...("aluno"|"professor"|"admin")} roles - Papéis aceitos.
 * @returns {import('express').RequestHandler}
 *   401 se o usuário do token não existe mais; 403 se o papel não é aceito.
 */
module.exports = (...roles) => async (req, res, next) => {
  try {
    const user = await User.findById(req.user?.id).select('role').lean();

    if (!user) {
      return res.status(401).json({ message: 'Usuário do token não encontrado.' });
    }

    if (!roles.includes(user.role)) {
      return res.status(403).json({ message: 'Acesso negado para o seu perfil.' });
    }

    next();
  } catch (err) {
    console.error('Erro ao verificar o papel do usuário:', err.message);
    res.status(500).json({ message: 'Erro no servidor' });
  }
};

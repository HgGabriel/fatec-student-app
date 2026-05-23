/**
 * Middleware de autenticação para chamadas internas (n8n, jobs, etc.).
 *
 * Valida o header `X-Internal-Token` contra `process.env.INTERNAL_TOKEN`.
 * Não substitui a auth JWT — é uma porta separada para integrações server-to-server.
 *
 * @module middlewares/internalAuth
 */

module.exports = (req, res, next) => {
  const expected = process.env.INTERNAL_TOKEN;

  if (!expected) {
    console.error("❌ [INTERNAL] INTERNAL_TOKEN não configurado no .env");
    return res.status(500).json({ message: "Servidor mal configurado." });
  }

  const provided = req.header("X-Internal-Token");

  if (!provided || provided !== expected) {
    console.warn("⚠️ [INTERNAL] Token interno inválido ou ausente");
    return res.status(401).json({ message: "Token interno inválido." });
  }

  next();
};

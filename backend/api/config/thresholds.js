/**
 * Limiares para classificação de desempenho acadêmico.
 *
 * Status final por disciplina = pior entre eixo nota e eixo frequência.
 * Empate puxa para o pior (ex.: OK + ATENCAO → ATENCAO).
 *
 * @module config/thresholds
 */

module.exports = {
  MEDIA_CRITICO: 4.0,
  MEDIA_ATENCAO: 6.5,
  FREQ_CRITICO: 70,
  FREQ_ATENCAO: 80,

  classify({ media, frequencia }) {
    const eixoMedia =
      media < this.MEDIA_CRITICO
        ? "CRITICO"
        : media < this.MEDIA_ATENCAO
        ? "ATENCAO"
        : "OK";

    const eixoFreq =
      frequencia < this.FREQ_CRITICO
        ? "CRITICO"
        : frequencia < this.FREQ_ATENCAO
        ? "ATENCAO"
        : "OK";

    const order = { OK: 0, ATENCAO: 1, CRITICO: 2 };
    return order[eixoMedia] >= order[eixoFreq] ? eixoMedia : eixoFreq;
  },
};

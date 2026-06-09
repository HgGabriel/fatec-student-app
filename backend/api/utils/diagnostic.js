/**
 * Diagnóstico de desempenho por disciplina.
 *
 * Centraliza o cálculo de média, frequência, faltas e status a partir de uma
 * matrícula embutida (`User.materias[i]`). Compartilhado entre o fluxo interno
 * do n8n (`internalController.getDiagnostic`) e a criação manual de planos pelo
 * aluno (`studyPlanController.createStudentPlan`).
 *
 * @module utils/diagnostic
 */

const thresholds = require("../config/thresholds");

/**
 * Calcula o snapshot de desempenho e o status de uma matrícula.
 *
 * Aceita tanto `matricula.materia` populada quanto apenas o ObjectId.
 *
 * @param {Object} matricula - Subdocumento `materiaMatriculadaSchema` do User.
 * @returns {{ media: number, frequencia: number, faltas: number, aulasTotais: number, status: string }}
 */
function computeSubjectDiagnostic(matricula) {
  // Média da disciplina (ignora notas null/undefined)
  const notas = matricula.notas || {};
  const valores = ["P1", "P2", "T", "P3"]
    .map((k) => notas[k])
    .filter((v) => v !== null && v !== undefined);

  const media =
    valores.length > 0
      ? parseFloat(
          (valores.reduce((a, b) => a + b, 0) / valores.length).toFixed(2)
        )
      : 0;

  const aulasTotais = matricula.presenca?.aulasTotais || 0;
  const faltas = matricula.presenca?.faltas || 0;
  const frequencia =
    aulasTotais > 0
      ? parseFloat((((aulasTotais - faltas) / aulasTotais) * 100).toFixed(2))
      : 0;

  const status = thresholds.classify({ media, frequencia });

  return { media, frequencia, faltas, aulasTotais, status };
}

module.exports = { computeSubjectDiagnostic };

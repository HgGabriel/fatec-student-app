/**
 * Tipos do plano de recuperação acadêmica (StudyPlan), gerado pelo fluxo n8n.
 * Espelha o schema em `backend/api/models/StudyPlan.js`.
 */

export type StudyPlanStatus = 'ATENCAO' | 'CRITICO' | 'OK';

export interface StudyPlanAcao {
  descricao: string;
  prazoDias: number;
}

export interface StudyPlanSnapshot {
  media: number;
  frequencia: number;
  faltas: number;
  aulasTotais: number;
}

/** Subdocumento `subject` populado pelo backend (campos variam por endpoint). */
export interface StudyPlanSubject {
  _id: string;
  nome: string;
  codigo: string;
  descricao?: string;
  cargaHoraria?: number;
}

export interface StudyPlan {
  _id: string;
  student: string;
  subject: StudyPlanSubject;
  status: StudyPlanStatus;
  diagnostico: string;
  topicos: string[];
  acoes: StudyPlanAcao[];
  cargaHoraria: number;
  snapshot: StudyPlanSnapshot;
  geradoPor: string;
  modeloIA: string;
  lidoEm: string | null;
  createdAt: string;
  updatedAt: string;
}

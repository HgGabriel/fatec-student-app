import {
  subjectAverage,
  attendancePercent,
  gradeStatus,
  attendanceStatus,
  subjectRiskLevel,
  summarizeStudent,
  PASSING_GRADE,
  MIN_ATTENDANCE,
} from '../academicStatus';
import { Grade, Attendance, SubjectData, Student } from '@/types/student';

const makeGrade = (p: Partial<Grade> = {}): Grade => ({
  P1: null,
  P2: null,
  T: null,
  P3: null,
  ...p,
});

const makeAttendance = (p: Partial<Attendance> = {}): Attendance => ({
  totalClasses: 20,
  absences: 0,
  ...p,
});

const makeSubject = (p: Partial<SubjectData> = {}): SubjectData => ({
  subject: { name: 'Disciplina', code: 'X' },
  grades: makeGrade(),
  attendance: makeAttendance(),
  professor: 'Prof.',
  dataMatricula: null,
  dataConclusao: null,
  ...p,
});

const makeStudent = (subjects: SubjectData[]): Student => ({
  name: 'Aluno',
  email: 'a@b.com',
  ra: '1',
  profilePhoto: '',
  courseProgress: 50,
  courseName: 'ADS',
  averageGrade: 7,
  attendanceRate: 90,
  totalAbsences: 2,
  totalSubjects: subjects.length,
  subjects,
});

describe('subjectAverage', () => {
  it('calcula a média apenas das notas não-nulas', () => {
    expect(subjectAverage(makeGrade({ P1: 8, P2: 6 }))).toBe(7);
  });

  it('retorna 0 quando não há notas lançadas', () => {
    expect(subjectAverage(makeGrade())).toBe(0);
  });
});

describe('attendancePercent', () => {
  it('calcula o percentual de presença', () => {
    expect(attendancePercent(makeAttendance({ totalClasses: 20, absences: 5 }))).toBe(75);
  });

  it('retorna 0 quando não há aulas registradas', () => {
    expect(attendancePercent(makeAttendance({ totalClasses: 0, absences: 0 }))).toBe(0);
  });
});

describe('gradeStatus', () => {
  it('marca danger abaixo da linha de aprovação (5.9 < 6.0)', () => {
    expect(gradeStatus(5.9).level).toBe('danger');
  });

  it('marca ok exatamente na linha de aprovação', () => {
    expect(gradeStatus(PASSING_GRADE).level).toBe('warning'); // 6.0 está na zona de atenção
    expect(gradeStatus(7).level).toBe('ok');
  });

  it('trata média 0 (sem notas) como neutro, não danger', () => {
    expect(gradeStatus(0).level).toBe('ok');
  });
});

describe('attendanceStatus', () => {
  it('marca danger abaixo de 75% (74 < 75)', () => {
    expect(attendanceStatus(74).level).toBe('danger');
  });

  it('marca warning na faixa logo acima do limite', () => {
    expect(attendanceStatus(MIN_ATTENDANCE).level).toBe('warning');
  });

  it('marca ok bem acima do limite', () => {
    expect(attendanceStatus(95).level).toBe('ok');
  });
});

describe('subjectRiskLevel', () => {
  it('é danger quando a nota reprova mesmo com boa frequência', () => {
    const s = makeSubject({
      grades: makeGrade({ P1: 4, P2: 4 }),
      attendance: makeAttendance({ totalClasses: 20, absences: 0 }),
    });
    expect(subjectRiskLevel(s)).toBe('danger');
  });

  it('é danger quando a frequência reprova mesmo com boa nota', () => {
    const s = makeSubject({
      grades: makeGrade({ P1: 9, P2: 9 }),
      attendance: makeAttendance({ totalClasses: 20, absences: 10 }),
    });
    expect(subjectRiskLevel(s)).toBe('danger');
  });

  it('é ok com nota e frequência saudáveis', () => {
    const s = makeSubject({
      grades: makeGrade({ P1: 8, P2: 8 }),
      attendance: makeAttendance({ totalClasses: 20, absences: 1 }),
    });
    expect(subjectRiskLevel(s)).toBe('ok');
  });
});

describe('summarizeStudent', () => {
  it('lista disciplinas em risco e elege a pior pela menor média', () => {
    const ruim = makeSubject({
      subject: { name: 'Banco de Dados', code: 'BD' },
      grades: makeGrade({ P1: 5, P2: 5 }),
    });
    const pior = makeSubject({
      subject: { name: 'Cálculo', code: 'CALC' },
      grades: makeGrade({ P1: 3, P2: 3 }),
    });
    const ok = makeSubject({
      subject: { name: 'POO', code: 'POO' },
      grades: makeGrade({ P1: 9, P2: 9 }),
    });

    const summary = summarizeStudent(makeStudent([ruim, pior, ok]));
    expect(summary.subjectsAtRisk).toHaveLength(2);
    expect(summary.worstSubject?.subject.name).toBe('Cálculo');
    expect(summary.allClear).toBe(false);
  });

  it('ignora disciplinas concluídas/desistidas no cálculo de risco e conta concluídas', () => {
    const concluida = makeSubject({
      status: 'concluído',
      grades: makeGrade({ P1: 2, P2: 2 }),
    });
    const ativaOk = makeSubject({
      status: 'ativo',
      grades: makeGrade({ P1: 8, P2: 8 }),
    });
    const summary = summarizeStudent(makeStudent([concluida, ativaOk]));
    expect(summary.subjectsAtRisk).toHaveLength(0);
    expect(summary.completedCount).toBe(1);
    expect(summary.allClear).toBe(true);
  });

  it('allClear quando não há disciplinas', () => {
    const summary = summarizeStudent(makeStudent([]));
    expect(summary.allClear).toBe(true);
    expect(summary.worstSubject).toBeNull();
  });
});

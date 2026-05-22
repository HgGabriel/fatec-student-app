const NOMES_CURSOS = [
  'Análise e Desenvolvimento de Sistemas',
  'Desenvolvimento de Software Multiplataforma',
  'Gestão Empresarial',
  'Gestão da Tecnologia da Informação',
  'Logística',
  'Gestão Comercial',
  'Gestão de Recursos Humanos',
  'Gestão Financeira',
  'Marketing Digital',
  'Comércio Exterior',
];

const PREFIXOS_CURSOS = ['ADS', 'DSM', 'GE', 'GTI', 'LOG', 'GC', 'GRH', 'GF', 'MD', 'CE'];

const NOMES_DISCIPLINAS = [
  'Programação Web',
  'Banco de Dados',
  'Estrutura de Dados',
  'Engenharia de Software',
  'Redes de Computadores',
  'Matemática Discreta',
  'Algoritmos e Lógica',
  'Sistemas Operacionais',
  'Desenvolvimento Mobile',
  'Segurança da Informação',
  'Inteligência Artificial',
  'Gestão de Projetos',
  'Interface Humano-Computador',
  'Arquitetura de Software',
  'DevOps e Cloud Computing',
];

const PREFIXOS_DISCIPLINAS = [
  'PWB', 'BD', 'ED', 'ES', 'RC', 'MD', 'ALG', 'SO', 'DM', 'SI', 'IA', 'GP', 'IHC', 'AS', 'DCC',
];

const PRIMEIROS_NOMES = [
  'João', 'Maria', 'Pedro', 'Ana', 'Carlos', 'Juliana', 'Lucas', 'Fernanda',
  'Rafael', 'Camila', 'Bruno', 'Beatriz', 'Felipe', 'Larissa', 'Gustavo',
  'Amanda', 'Rodrigo', 'Gabriela', 'Thiago', 'Mariana', 'Diego', 'Letícia',
];

const SOBRENOMES = [
  'Silva', 'Santos', 'Oliveira', 'Souza', 'Lima', 'Ferreira', 'Costa',
  'Rodrigues', 'Almeida', 'Nascimento', 'Araújo', 'Carvalho', 'Ribeiro',
  'Martins', 'Rocha', 'Pereira', 'Barbosa', 'Gomes', 'Cardoso', 'Mendes',
];

const TIPOS_ATIVIDADES = [
  { type: 'exam', label: 'Prova' },
  { type: 'assignment', label: 'Trabalho' },
  { type: 'presentation', label: 'Apresentação' },
] as const;

const CARGAS_HORARIAS = [40, 60, 80];
const DURACOES_CURSO = [4, 6];

function randomItem<T>(array: readonly T[]): T {
  return array[Math.floor(Math.random() * array.length)];
}

function randomNumber(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function gerarCPF(): string {
  const d = Array.from({ length: 9 }, () => randomNumber(0, 9));
  const [n1, n2, n3, n4, n5, n6, n7, n8, n9] = d;

  let dv1 = n9 * 2 + n8 * 3 + n7 * 4 + n6 * 5 + n5 * 6 + n4 * 7 + n3 * 8 + n2 * 9 + n1 * 10;
  dv1 = 11 - (dv1 % 11);
  if (dv1 >= 10) dv1 = 0;

  let dv2 = dv1 * 2 + n9 * 3 + n8 * 4 + n7 * 5 + n6 * 6 + n5 * 7 + n4 * 8 + n3 * 9 + n2 * 10 + n1 * 11;
  dv2 = 11 - (dv2 % 11);
  if (dv2 >= 10) dv2 = 0;

  return `${n1}${n2}${n3}.${n4}${n5}${n6}.${n7}${n8}${n9}-${dv1}${dv2}`;
}

function gerarNomeCompleto(): string {
  return `${randomItem(PRIMEIROS_NOMES)} ${randomItem(SOBRENOMES)}`;
}

function gerarEmail(nome: string): string {
  const nomeLimpo = nome
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/\s+/g, '.');
  const dominio = randomItem(['fatec.sp.gov.br', 'gmail.com', 'outlook.com']);
  return `${nomeLimpo}@${dominio}`;
}

function gerarDataFutura(): string {
  const hoje = new Date();
  const dataFutura = new Date(hoje);
  dataFutura.setDate(hoje.getDate() + randomNumber(1, 60));
  return dataFutura.toISOString().split('T')[0];
}

export function generateRandomCourse() {
  const idx = randomNumber(0, NOMES_CURSOS.length - 1);
  const nome = NOMES_CURSOS[idx];
  const codigo = `${PREFIXOS_CURSOS[idx]}${randomNumber(100, 999)}`;
  const duracao = randomItem(DURACOES_CURSO);
  const coordenadorNome = gerarNomeCompleto();

  return {
    nome,
    codigo,
    duracao,
    descricao: `Curso de ${nome} com duração de ${duracao} semestres`,
    coordenadorNome,
    coordenadorEmail: gerarEmail(coordenadorNome),
    materias: [] as string[],
  };
}

export function generateRandomSubject() {
  const idx = randomNumber(0, NOMES_DISCIPLINAS.length - 1);
  const nome = NOMES_DISCIPLINAS[idx];
  const codigo = `${PREFIXOS_DISCIPLINAS[idx] ?? randomItem(PREFIXOS_DISCIPLINAS)}${randomNumber(100, 999)}`;
  const cargaHoraria = randomItem(CARGAS_HORARIAS);
  const semestre = randomNumber(1, 6);
  const professorNome = gerarNomeCompleto();

  return {
    nome,
    codigo,
    descricao: `Disciplina de ${nome} com ${cargaHoraria}h de carga horária`,
    cargaHoraria,
    semestre,
    professorNome,
    professorEmail: gerarEmail(professorNome),
    preRequisitos: [] as string[],
  };
}

export function generateRandomUser(cursoId = '') {
  const nome = gerarNomeCompleto();

  return {
    nome,
    email: gerarEmail(nome),
    cpf: gerarCPF(),
    senha: '123456',
    ra: `${randomNumber(1000000, 9999999)}`,
    role: randomItem(['aluno', 'professor']),
    curso: cursoId,
    fotoPerfil: '',
    progressoCurso: randomNumber(0, 100),
  };
}

export function generateRandomActivity(subjectId = '', studentId = '') {
  const tipo = randomItem(TIPOS_ATIVIDADES);
  const disciplinaNome = randomItem(NOMES_DISCIPLINAS);

  return {
    title: `${tipo.label} de ${disciplinaNome}`,
    type: tipo.type,
    date: gerarDataFutura(),
    subject: subjectId,
    student: studentId,
    description: `${tipo.label} sobre os conceitos de ${disciplinaNome}`,
  };
}

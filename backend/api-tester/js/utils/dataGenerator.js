// js/utils/dataGenerator.js

// Arrays de dados base para geração aleatória

const NOMES_CURSOS = [
    "Análise e Desenvolvimento de Sistemas",
    "Desenvolvimento de Software Multiplataforma",
    "Gestão Empresarial",
    "Gestão da Tecnologia da Informação",
    "Logística",
    "Gestão Comercial",
    "Gestão de Recursos Humanos",
    "Gestão Financeira",
    "Marketing Digital",
    "Comércio Exterior"
];

const PREFIXOS_CURSOS = ["ADS", "DSM", "GE", "GTI", "LOG", "GC", "GRH", "GF", "MD", "CE"];

const NOMES_DISCIPLINAS = [
    "Programação Web",
    "Banco de Dados",
    "Estrutura de Dados",
    "Engenharia de Software",
    "Redes de Computadores",
    "Matemática Discreta",
    "Algoritmos e Lógica",
    "Sistemas Operacionais",
    "Desenvolvimento Mobile",
    "Segurança da Informação",
    "Inteligência Artificial",
    "Gestão de Projetos",
    "Interface Humano-Computador",
    "Arquitetura de Software",
    "DevOps e Cloud Computing"
];

const PREFIXOS_DISCIPLINAS = ["PWB", "BD", "ED", "ES", "RC", "MD", "ALG", "SO", "DM", "SI", "IA", "GP", "IHC", "AS", "DCC"];

const PRIMEIROS_NOMES = [
    "João", "Maria", "Pedro", "Ana", "Carlos", "Juliana", "Lucas", "Fernanda",
    "Rafael", "Camila", "Bruno", "Beatriz", "Felipe", "Larissa", "Gustavo",
    "Amanda", "Rodrigo", "Gabriela", "Thiago", "Mariana", "Diego", "Letícia"
];

const SOBRENOMES = [
    "Silva", "Santos", "Oliveira", "Souza", "Lima", "Ferreira", "Costa",
    "Rodrigues", "Almeida", "Nascimento", "Araújo", "Carvalho", "Ribeiro",
    "Martins", "Rocha", "Pereira", "Barbosa", "Gomes", "Cardoso", "Mendes"
];

const TIPOS_ATIVIDADES = [
    { type: "exam", label: "Prova" },
    { type: "assignment", label: "Trabalho" },
    { type: "presentation", label: "Apresentação" }
];

const CARGAS_HORARIAS = [40, 60, 80];
const DURACOES_CURSO = [4, 6];

/**
 * Retorna um elemento aleatório de um array
 */
function randomItem(array) {
    return array[Math.floor(Math.random() * array.length)];
}

/**
 * Retorna um número aleatório entre min e max (inclusive)
 */
function randomNumber(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
}

/**
 * Gera um CPF válido aleatório
 */
function gerarCPF() {
    const n1 = randomNumber(0, 9);
    const n2 = randomNumber(0, 9);
    const n3 = randomNumber(0, 9);
    const n4 = randomNumber(0, 9);
    const n5 = randomNumber(0, 9);
    const n6 = randomNumber(0, 9);
    const n7 = randomNumber(0, 9);
    const n8 = randomNumber(0, 9);
    const n9 = randomNumber(0, 9);
    
    let d1 = n9 * 2 + n8 * 3 + n7 * 4 + n6 * 5 + n5 * 6 + n4 * 7 + n3 * 8 + n2 * 9 + n1 * 10;
    d1 = 11 - (d1 % 11);
    if (d1 >= 10) d1 = 0;
    
    let d2 = d1 * 2 + n9 * 3 + n8 * 4 + n7 * 5 + n6 * 6 + n5 * 7 + n4 * 8 + n3 * 9 + n2 * 10 + n1 * 11;
    d2 = 11 - (d2 % 11);
    if (d2 >= 10) d2 = 0;
    
    return `${n1}${n2}${n3}.${n4}${n5}${n6}.${n7}${n8}${n9}-${d1}${d2}`;
}

/**
 * Gera um nome completo aleatório
 */
function gerarNomeCompleto() {
    const primeiro = randomItem(PRIMEIROS_NOMES);
    const sobrenome = randomItem(SOBRENOMES);
    return `${primeiro} ${sobrenome}`;
}

/**
 * Gera um email baseado no nome
 */
function gerarEmail(nome) {
    const nomeLimpo = nome.toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/\s+/g, '.');
    const dominio = randomItem(['fatec.sp.gov.br', 'gmail.com', 'outlook.com']);
    return `${nomeLimpo}@${dominio}`;
}

/**
 * Gera uma data aleatória no futuro próximo (próximos 60 dias)
 */
function gerarDataFutura() {
    const hoje = new Date();
    const diasAFrente = randomNumber(1, 60);
    const dataFutura = new Date(hoje);
    dataFutura.setDate(hoje.getDate() + diasAFrente);
    return dataFutura.toISOString().split('T')[0];
}

/**
 * Gera dados aleatórios para um curso
 */
export function generateRandomCourse() {
    const nome = randomItem(NOMES_CURSOS);
    const prefixo = PREFIXOS_CURSOS[NOMES_CURSOS.indexOf(nome)];
    const codigo = `${prefixo}${randomNumber(100, 999)}`;
    const duracao = randomItem(DURACOES_CURSO);
    const coordenadorNome = gerarNomeCompleto();
    
    return {
        nome,
        codigo,
        duracao,
        descricao: `Curso de ${nome} com duração de ${duracao} semestres`,
        coordenadorNome,
        coordenadorEmail: gerarEmail(coordenadorNome),
        materias: []
    };
}

/**
 * Gera dados aleatórios para uma disciplina
 */
export function generateRandomSubject() {
    const nome = randomItem(NOMES_DISCIPLINAS);
    const prefixo = PREFIXOS_DISCIPLINAS[NOMES_DISCIPLINAS.indexOf(nome)] || randomItem(PREFIXOS_DISCIPLINAS);
    const codigo = `${prefixo}${randomNumber(100, 999)}`;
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
        preRequisitos: []
    };
}

/**
 * Gera dados aleatórios para um usuário
 */
export function generateRandomUser(cursoId = null) {
    const nome = gerarNomeCompleto();
    const cpf = gerarCPF();
    const ra = `${randomNumber(1000000, 9999999)}`;
    const role = randomItem(['aluno', 'professor']);
    
    return {
        nome,
        email: gerarEmail(nome),
        cpf,
        senha: '123456',
        ra,
        role,
        curso: cursoId || '',
        fotoPerfil: '',
        progressoCurso: randomNumber(0, 100)
    };
}

/**
 * Gera dados aleatórios para uma atividade
 */
export function generateRandomActivity(subjectId = null, studentId = null) {
    const tipoAtividade = randomItem(TIPOS_ATIVIDADES);
    const disciplinaNome = randomItem(NOMES_DISCIPLINAS);
    
    return {
        title: `${tipoAtividade.label} de ${disciplinaNome}`,
        type: tipoAtividade.type,
        date: gerarDataFutura(),
        subject: subjectId || '',
        student: studentId || '',
        description: `${tipoAtividade.label} sobre os conceitos de ${disciplinaNome}`
    };
}

/**
 * Preenche um formulário com dados gerados
 */
export function fillFormWithData(formId, data) {
    const form = document.getElementById(formId);
    if (!form) return;
    
    Object.keys(data).forEach(key => {
        const input = form.elements[key];
        if (input) {
            input.value = data[key];
        }
    });
}

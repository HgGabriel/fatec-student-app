// js/api.js

import { getToken, clearToken } from "./auth.js";

const API_BASE_URL = "https://appfatec-479607.rj.r.appspot.com/api";

console.log("🌐 [API] URL base da API configurada:", API_BASE_URL);

/**
 * Função genérica para fazer requisições à API.
 * @param {string} endpoint - O endpoint da API (ex: '/student').
 * @param {string} method - O método HTTP (ex: 'POST', 'GET').
 * @param {object} [body=null] - O corpo da requisição.
 * @param {boolean} [requiresAuth=false] - Se true, inclui token JWT no header Authorization.
 * @returns {Promise<any>} - O resultado da requisição em JSON.
 */
async function apiFetch(endpoint, method, body = null, requiresAuth = false) {
  const options = {
    method,
    headers: {
      "Content-Type": "application/json",
    },
  };

  console.log(`🌐 [API] Requisição: ${method} ${API_BASE_URL}${endpoint}`);

  // Adiciona token de autenticação se necessário
  if (requiresAuth) {
    const token = getToken();
    if (token) {
      options.headers["Authorization"] = `Bearer ${token}`;
      console.log(
        `🔐 [API] Token adicionado ao header (${token.substring(0, 20)}...)`
      );
    } else {
      console.warn(
        "⚠️ [API] Requisição requer autenticação mas nenhum token foi encontrado!"
      );
    }
  }

  if (body) {
    options.body = JSON.stringify(body);
    console.log("📦 [API] Body da requisição:", body);
  }

  try {
    console.log("⏳ [API] Enviando requisição...");
    const response = await fetch(`${API_BASE_URL}${endpoint}`, options);
    console.log(
      `📡 [API] Resposta recebida - Status: ${response.status} ${response.statusText}`
    );

    const result = await response.json();
    console.log("📥 [API] Dados da resposta:", result);

    if (!response.ok) {
      console.error(`❌ [API] Erro HTTP ${response.status}:`, result);

      // Tratamento especial para erro 401 (não autorizado)
      if (response.status === 401) {
        console.warn(
          "🚫 [API] Token inválido ou expirado. Limpando autenticação..."
        );

        const errorMessage =
          result.message || "Sessão expirada. Por favor, faça login novamente.";

        // Dispara evento customizado de erro de autenticação
        window.dispatchEvent(
          new CustomEvent("authError", {
            detail: { message: errorMessage, status: 401 },
          })
        );

        throw new Error(errorMessage);
      }

      // Se a API retornar um erro (status 4xx, 5xx), lança um erro com a mensagem da API
      throw new Error(result.message || "Ocorreu um erro na requisição.");
    }

    // Adiciona o status da resposta ao resultado para uso no UI.
    result.status = response.status;
    console.log("✅ [API] Requisição concluída com sucesso");
    return result;
  } catch (error) {
    // Re-lança o erro para ser capturado pelo chamador
    console.error(
      `❌ [API] Erro na requisição [${method} ${endpoint}]:`,
      error
    );
    console.error("❌ [API] Stack trace:", error.stack);
    throw error;
  }
}

// Exporta funções específicas para cada endpoint
export const registerStudent = (studentData) => {
  // Adiciona campos fixos que o formulário não tem
  const payload = {
    ...studentData,
    role: "aluno",
    materias: [],
  };
  return apiFetch("/student", "POST", payload);
};

export const updateStudent = (id, studentData) => {
  return apiFetch(`/student/${id}`, "PUT", studentData);
};

export const deleteStudent = (id) => {
  return apiFetch(`/student/${id}`, "DELETE");
};

export const login = (credentials) => {
  console.log("🔐 [API] Função login() chamada");
  console.log("📤 [API] Credenciais (CPF):", credentials.cpf);
  return apiFetch("/auth/login", "POST", credentials);
};

/**
 * Busca a lista de todos os alunos da API.
 * @returns {Promise<any>} A lista de alunos.
 */
export const getAllStudents = () => {
  // A rota GET /students foi definida no backend
  return apiFetch("/student/all", "GET");
};

// === Funções para Cursos ===

/**
 * Cria um novo curso na API.
 * @param {object} courseData - Dados do curso (nome, codigo, descricao, duracao, coordenador, materias).
 * @returns {Promise<any>} O curso criado.
 */
export const createCourse = (courseData) => {
  return apiFetch("/courses", "POST", courseData);
};

/**
 * Busca a lista de todos os cursos da API.
 * @returns {Promise<any>} A lista de cursos.
 */
export const getAllCourses = () => {
  return apiFetch("/courses", "GET");
};

/**
 * Busca um curso específico por ID.
 * @param {string} id - O ID do curso.
 * @returns {Promise<any>} O curso encontrado.
 */
export const getCourseById = (id) => {
  return apiFetch(`/courses/${id}`, "GET");
};

// === Funções para Disciplinas ===

/**
 * Cria uma nova disciplina na API.
 * @param {object} subjectData - Dados da disciplina (nome, codigo, descricao, cargaHoraria, professor, semestre, preRequisitos).
 * @returns {Promise<any>} A disciplina criada.
 */
export const createSubject = (subjectData) => {
  return apiFetch("/subjects", "POST", subjectData);
};

/**
 * Busca a lista de todas as disciplinas da API.
 * @returns {Promise<any>} A lista de disciplinas.
 */
export const getAllSubjects = () => {
  return apiFetch("/subjects", "GET");
};

/**
 * Busca uma disciplina específica por ID.
 * @param {string} id - O ID da disciplina.
 * @returns {Promise<any>} A disciplina encontrada.
 */
export const getSubjectById = (id) => {
  return apiFetch(`/subjects/${id}`, "GET");
};

// === Funções para Atividades ===

/**
 * Cria uma nova atividade na API (requer autenticação).
 * @param {object} activityData - Dados da atividade (title, type, date, subject, student, description).
 * @returns {Promise<any>} A atividade criada.
 */
export const createActivity = (activityData) => {
  return apiFetch("/activities", "POST", activityData, true);
};

/**
 * Busca a lista de todas as atividades da API (requer autenticação).
 * @returns {Promise<any>} A lista de atividades.
 */
export const getAllActivities = () => {
  return apiFetch("/activities", "GET", null, true);
};

/**
 * Busca uma atividade específica por ID (requer autenticação).
 * @param {string} id - O ID da atividade.
 * @returns {Promise<any>} A atividade encontrada.
 */
export const getActivityById = (id) => {
  return apiFetch(`/activities/${id}`, "GET", null, true);
};

/**
 * Atualiza uma atividade existente (requer autenticação).
 * @param {string} id - O ID da atividade a ser atualizada.
 * @param {object} activityData - Dados atualizados da atividade.
 * @returns {Promise<any>} A atividade atualizada.
 */
export const updateActivity = (id, activityData) => {
  return apiFetch(`/activities/${id}`, "PUT", activityData, true);
};

/**
 * Deleta uma atividade existente (requer autenticação).
 * @param {string} id - O ID da atividade a ser deletada.
 * @returns {Promise<any>} Confirmação da deleção.
 */
export const deleteActivity = (id) => {
  return apiFetch(`/activities/${id}`, "DELETE", null, true);
};

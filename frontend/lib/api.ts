import axios, { AxiosInstance, AxiosError } from 'axios';
import { Student, Activity } from '@/types/student';
import { StudyPlan } from '@/types/studyPlan';
import { DEMO_MODE, demoAdapter } from './demo';

// API Configuration
const API_BASE_URL = process.env.EXPO_PUBLIC_API_URL || 'http://localhost:3000';
const API_TIMEOUT = 10000; // 10 seconds

// API Error Interface
export interface ApiError {
  message: string;
  status: number;
  data?: any;
}

// Login Response Interface
export interface LoginResponse {
  token: string;
  user: {
    id: string;
    name: string;
    email: string;
  };
}

// Create Activity DTO
export interface CreateActivityDto {
  title: string;
  type: 'exam' | 'assignment' | 'presentation';
  date: string;
  subject: string;
  description?: string;
}

// Create axios instance with base configuration
const apiClient: AxiosInstance = axios.create({
  baseURL: API_BASE_URL,
  timeout: API_TIMEOUT,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Na demonstração as chamadas são respondidas localmente, sem back-end.
if (DEMO_MODE) {
  apiClient.defaults.adapter = demoAdapter;
}

export const api = apiClient;

// Check for Mixed Content issues on Web
if (
  !DEMO_MODE &&
  typeof window !== 'undefined' &&
  window.location &&
  window.location.protocol === 'https:' &&
  API_BASE_URL.startsWith('http:')
) {
  console.warn(
    '⚠️ MIXED CONTENT WARNING: You are accessing the app via HTTPS but the API is HTTP.'
  );
  console.warn(
    '👉 Solution: Access the web app via http://localhost:8081 instead of the tunnel URL.'
  );
  alert(
    '⚠️ AVISO DE CONFIGURAÇÃO:\n\nVocê está acessando via HTTPS (Túnel) mas a API é HTTP.\n\nIsso bloqueia o login.\n\n👉 Para testar na Web, acesse: http://localhost:8081'
  );
}

// Request interceptor to add auth token
apiClient.interceptors.request.use(
  (config) => {
    // Token will be set via setAuthToken function
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor for global error handling
apiClient.interceptors.response.use(
  (response) => {
    return response;
  },
  (error: AxiosError) => {
    const apiError: ApiError = {
      message: 'An error occurred',
      status: 0,
    };

    if (error.response) {
      // Server responded with error status
      apiError.status = error.response.status;
      apiError.data = error.response.data;

      switch (error.response.status) {
        case 401:
          apiError.message = 'Authentication required. Please login again.';
          break;
        case 403:
          apiError.message = 'You do not have permission to access this resource.';
          break;
        case 404:
          apiError.message = 'Resource not found.';
          break;
        case 500:
          apiError.message = 'Internal server error. Please try again later.';
          break;
        default:
          apiError.message = (error.response.data as any)?.message || 'An error occurred';
      }
    } else if (error.request) {
      // Request made but no response received
      apiError.message = 'Network error. Please check your connection.';
      apiError.status = 0;
    } else {
      // Error in request setup
      apiError.message = error.message || 'An error occurred';
    }

    return Promise.reject(apiError);
  }
);

/**
 * Set authentication token for API requests
 * @param token JWT token or null to remove
 */
export const setAuthToken = (token: string | null): void => {
  if (token) {
    apiClient.defaults.headers.common['Authorization'] = `Bearer ${token}`;
  } else {
    delete apiClient.defaults.headers.common['Authorization'];
  }
};

/**
 * Login user with CPF and password
 * @param cpf User CPF
 * @param senha User password
 * @returns Login response with token and user data
 */
export const login = async (cpf: string, senha: string): Promise<LoginResponse> => {
  try {
    const response = await apiClient.post<LoginResponse>('/api/auth/login', {
      cpf,
      senha,
    });

    // Automatically set token after successful login
    if (response.data.token) {
      setAuthToken(response.data.token);
    }

    return response.data;
  } catch (error) {
    throw error;
  }
};

/**
 * Fetch complete student data
 * @returns Student object with all academic information
 */
export const fetchStudentData = async (): Promise<Student> => {
  try {
    const response = await apiClient.get<Student>('/api/student');
    return response.data;
  } catch (error: any) {
    throw error;
  }
};

/**
 * Fetch student activities
 * @returns Array of activities
 */
export const fetchActivities = async (): Promise<Activity[]> => {
  try {
    const response = await apiClient.get<Activity[]>('/api/activities');
    return response.data;
  } catch (error) {
    throw error;
  }
};

/**
 * Create a new activity
 * @param activity Activity data
 * @returns Created activity
 */
export const createActivity = async (activity: CreateActivityDto): Promise<Activity> => {
  try {
    const response = await apiClient.post<Activity>('/api/activities', activity);
    return response.data;
  } catch (error) {
    throw error;
  }
};

/**
 * Update an existing activity
 * @param id Activity ID
 * @param activity Updated activity data
 * @returns Updated activity
 */
export const updateActivity = async (
  id: string,
  activity: Partial<CreateActivityDto>
): Promise<Activity> => {
  try {
    const response = await apiClient.put<Activity>(`/api/activities/${id}`, activity);
    return response.data;
  } catch (error) {
    throw error;
  }
};

/**
 * Delete an activity
 * @param id Activity ID
 */
export const deleteActivity = async (id: string): Promise<void> => {
  try {
    await apiClient.delete(`/api/activities/${id}`);
  } catch (error) {
    throw error;
  }
};

/**
 * Fetch study plans (planos de recuperação) of the authenticated student
 * @returns Array of study plans, most recent first
 */
export const fetchStudyPlans = async (): Promise<StudyPlan[]> => {
  try {
    const response = await apiClient.get<StudyPlan[]>('/api/study-plans');
    return response.data;
  } catch (error) {
    throw error;
  }
};

/**
 * Fetch a single study plan by id. The backend marks it as read (`lidoEm`).
 * @param id Study plan ID
 * @returns Study plan detail
 */
export const fetchStudyPlan = async (id: string): Promise<StudyPlan> => {
  try {
    const response = await apiClient.get<StudyPlan>(`/api/study-plans/${id}`);
    return response.data;
  } catch (error) {
    throw error;
  }
};

/**
 * Payload para criar um plano de estudo sob demanda (gerado pelo chat de IA).
 * O backend deriva `subject`, `status` e `snapshot` das notas reais — aqui só
 * vão o código da disciplina e os textos gerados pela IA.
 */
export interface CreateStudyPlanDto {
  subjectCode: string;
  diagnostico: string;
  topicos: string[];
  acoes: { descricao: string; prazoDias: number }[];
  cargaHoraria: number;
}

/**
 * Cria um plano de estudo para o aluno autenticado.
 * @returns O plano criado (com `subject` populado).
 */
export const createStudyPlan = async (
  payload: CreateStudyPlanDto
): Promise<StudyPlan> => {
  const response = await apiClient.post<StudyPlan>('/api/study-plans', payload);
  return response.data;
};

export default apiClient;

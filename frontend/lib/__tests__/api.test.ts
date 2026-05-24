import axios from 'axios';
import { Student, Activity } from '@/types/student';

// Get the mocked axios instance from jest.setup.js
const mockedAxios = axios as jest.Mocked<typeof axios>;

describe('API Service', () => {
  let api: any;
  let mockAxiosInstance: any;

  beforeEach(() => {
    // Clear all mocks
    jest.clearAllMocks();
    
    // Get the mock instance that was created in jest.setup.js
    mockAxiosInstance = (mockedAxios.create as jest.Mock)();
    
    // Re-import the api module to get a fresh instance
    jest.isolateModules(() => {
      api = require('../api');
    });
  });

  describe('fetchStudentData', () => {
    it('should successfully fetch student data', async () => {
      const mockStudent: Student = {
        name: 'João Silva Santos',
        ra: '0050482311001',
        email: 'joao.santos@fatec.sp.gov.br',
        profilePhoto: 'https://example.com/photo.jpg',
        courseProgress: 68,
        courseName: 'Análise e Desenvolvimento de Sistemas',
        averageGrade: 8.2,
        attendanceRate: 95.5,
        totalAbsences: 11,
        totalSubjects: 5,
        subjects: [],
      };

      mockAxiosInstance.get.mockResolvedValue({ data: mockStudent });

      const result = await api.fetchStudentData();

      expect(mockAxiosInstance.get).toHaveBeenCalledWith('/api/student');
      expect(result).toEqual(mockStudent);
    });

    it('should handle fetch error', async () => {
      const mockError = {
        response: {
          status: 500,
          data: { message: 'Server error' },
        },
      };

      mockAxiosInstance.get.mockRejectedValue(mockError);

      await expect(api.fetchStudentData()).rejects.toBeDefined();
    });
  });

  describe('fetchActivities', () => {
    it('should successfully fetch activities', async () => {
      const mockActivities: Activity[] = [
        {
          id: '1',
          title: 'Prova P3',
          subject: 'Programação Web',
          date: '2025-10-13',
          type: 'exam',
        },
        {
          id: '2',
          title: 'Trabalho Final',
          subject: 'Banco de Dados',
          date: '2025-10-20',
          type: 'assignment',
        },
      ];

      mockAxiosInstance.get.mockResolvedValue({ data: mockActivities });

      const result = await api.fetchActivities();

      expect(mockAxiosInstance.get).toHaveBeenCalledWith('/api/activities');
      expect(result).toEqual(mockActivities);
      expect(result).toHaveLength(2);
    });

    it('should handle network error', async () => {
      const mockError = {
        request: {},
        message: 'Network Error',
      };

      mockAxiosInstance.get.mockRejectedValue(mockError);

      await expect(api.fetchActivities()).rejects.toBeDefined();
    });
  });

  describe('login', () => {
    it('should successfully login and return token and user data', async () => {
      const mockResponse = {
        data: {
          token: 'jwt-token-123',
          user: {
            id: '123',
            name: 'João Silva',
            email: 'joao@fatec.sp.gov.br',
          },
        },
      };

      mockAxiosInstance.post.mockResolvedValue(mockResponse);

      const result = await api.login('12345678900', 'senha123');

      expect(mockAxiosInstance.post).toHaveBeenCalledWith('/api/auth/login', {
        cpf: '12345678900',
        senha: 'senha123',
      });
      expect(result).toEqual(mockResponse.data);
    });

    it('should handle login error', async () => {
      const mockError = {
        response: {
          status: 401,
          data: { message: 'Invalid credentials' },
        },
      };

      mockAxiosInstance.post.mockRejectedValue(mockError);

      await expect(api.login('12345678900', 'wrong-password')).rejects.toBeDefined();
    });
  });
});

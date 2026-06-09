import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { TOKEN_KEY } from '@/lib/api';

const USER_KEY = 'siga_user_info';

interface UserInfo {
  id?: string;
  nome?: string;
  email?: string;
  role?: string;
  [key: string]: unknown;
}

interface AuthContextValue {
  token: string | null;
  userInfo: UserInfo | null;
  isAuthenticated: boolean;
  login: (token: string, userInfo?: UserInfo) => void;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [token, setToken] = useState<string | null>(() => localStorage.getItem(TOKEN_KEY));
  const [userInfo, setUserInfo] = useState<UserInfo | null>(() => {
    const raw = localStorage.getItem(USER_KEY);
    return raw ? (JSON.parse(raw) as UserInfo) : null;
  });

  function login(newToken: string, info?: UserInfo) {
    console.log('[AUTH] login() — autenticando usuário');
    localStorage.setItem(TOKEN_KEY, newToken);
    if (info) localStorage.setItem(USER_KEY, JSON.stringify(info));
    setToken(newToken);
    setUserInfo(info ?? null);
    console.log('[AUTH] Autenticado como:', info?.nome ?? info?.email ?? 'Usuário');
  }

  function logout() {
    console.log('[AUTH] logout() — encerrando sessão');
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    setToken(null);
    setUserInfo(null);
    console.log('[AUTH] Sessão encerrada');
  }

  useEffect(() => {
    function onAuthError() {
      console.warn('[AUTH] authError recebido — fazendo logout automático');
      localStorage.removeItem(TOKEN_KEY);
      localStorage.removeItem(USER_KEY);
      setToken(null);
      setUserInfo(null);
    }
    window.addEventListener('authError', onAuthError);
    return () => window.removeEventListener('authError', onAuthError);
  }, []);

  return (
    <AuthContext.Provider value={{ token, userInfo, isAuthenticated: token !== null, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}

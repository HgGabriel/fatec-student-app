const BASE_URL = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:3000/api';

export const TOKEN_KEY = 'siga_jwt_token';

export function getToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export async function apiFetch(
  endpoint: string,
  method: string,
  body?: unknown,
  requiresAuth = false
): Promise<unknown> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };

  console.log(`[API] ${method} ${BASE_URL}${endpoint}`);

  if (requiresAuth) {
    const token = getToken();
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
      console.log(`[AUTH] Token adicionado (${token.substring(0, 20)}...)`);
    } else {
      console.warn('[AUTH] Requisição requer auth mas nenhum token encontrado');
    }
  }

  const options: RequestInit = { method, headers };
  if (body !== undefined && body !== null) {
    options.body = JSON.stringify(body);
    console.log('[API] Body:', body);
  }

  const response = await fetch(`${BASE_URL}${endpoint}`, options);
  console.log(`[API] Status: ${response.status} ${response.statusText}`);

  const result = await response.json();

  if (!response.ok) {
    console.error(`[API] Erro ${response.status}:`, result);

    if (response.status === 401) {
      console.warn('[AUTH] Token inválido ou expirado — disparando authError');
      window.dispatchEvent(
        new CustomEvent('authError', {
          detail: { message: result.message ?? 'Sessão expirada', status: 401 },
        })
      );
    }

    throw new Error(result.message ?? 'Ocorreu um erro na requisição.');
  }

  console.log('[API] Sucesso:', result);
  // Arrays cannot be spread without losing array identity ({...arr} → {0:…, 1:…})
  if (Array.isArray(result)) return result;
  return { ...result, status: response.status };
}

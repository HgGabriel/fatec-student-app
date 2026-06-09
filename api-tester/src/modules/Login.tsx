import { useState, type FormEvent } from 'react';
import { useAuth } from '@/context/AuthContext';
import { apiFetch } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { ResponsePanel } from '@/components/ResponsePanel';
import { DebugConsole } from '@/components/DebugConsole';

interface LoginResponse {
  token?: string;
  user?: { id?: string; nome?: string; email?: string; role?: string };
  nome?: string;
  email?: string;
  role?: string;
  id?: string;
}

export function Login() {
  const { login, isAuthenticated, userInfo, logout } = useAuth();
  const [cpf, setCpf] = useState('');
  const [senha, setSenha] = useState('');
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState<unknown>();
  const [error, setError] = useState<string | null>(null);

  const [bootstrapLoading, setBootstrapLoading] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    setData(undefined);
    setError(null);

    console.log('[LOGIN] Iniciando processo de login...');
    console.log(`[LOGIN] CPF: ${cpf}`);

    try {
      const result = (await apiFetch('/auth/login', 'POST', { cpf, senha })) as LoginResponse;

      if (result.token) {
        const info = {
          id: result.user?.id ?? (result as any).id,
          nome: result.user?.nome ?? result.nome ?? 'Usuário',
          email: result.user?.email ?? result.email ?? cpf,
          role: result.user?.role ?? result.role ?? 'aluno',
        };
        login(result.token, info);
        console.log('[LOGIN] Token armazenado. Usuário:', info.nome);
      } else {
        console.warn('[AUTH] Resposta não contém token JWT');
      }

      setData(result);
      setCpf('');
      setSenha('');
      console.log('[LOGIN] Login concluído com sucesso!');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Erro desconhecido';
      console.error('[LOGIN] Erro durante o login:', msg);
      setError(msg);
    } finally {
      setLoading(false);
    }
  }

  async function handleBootstrapAdmin() {
    setBootstrapLoading(true);
    setError(null);
    setData(undefined);
    try {
      const payload = {
        nome: 'Admin de Teste',
        cpf: '11144477735',
        senha: 'admin',
        email: 'admin.teste@fatec.sp.gov.br'
      };
      const result = await apiFetch('/admin', 'POST', payload, false);
      setData(result);
      setCpf('11144477735');
      setSenha('admin');
      alert('Admin de teste criado com sucesso! CPF e senha preenchidos. Clique em Entrar.');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Erro ao inicializar admin';
      setError(msg);
    } finally {
      setBootstrapLoading(false);
    }
  }

  return (
    <div className="max-w-md">
      <h2 className="text-lg font-semibold mb-4">Login</h2>

      {isAuthenticated && (
        <div className="mb-4 flex items-center justify-between rounded-md border border-green-300 bg-green-50 px-4 py-2">
          <span className="text-sm text-green-700">
            Autenticado como <strong>{userInfo?.nome ?? userInfo?.email}</strong>
          </span>
          <Button variant="ghost" size="sm" className="text-xs h-7" onClick={logout}>
            Sair
          </Button>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="space-y-1">
          <Label htmlFor="cpf">CPF</Label>
          <Input
            id="cpf"
            value={cpf}
            onChange={(e) => setCpf(e.target.value)}
            placeholder="000.000.000-00"
            required
            disabled={loading}
          />
        </div>

        <div className="space-y-1">
          <Label htmlFor="senha">Senha</Label>
          <Input
            id="senha"
            type="password"
            value={senha}
            onChange={(e) => setSenha(e.target.value)}
            required
            disabled={loading}
          />
        </div>

        <Button type="submit" disabled={loading} className="w-full">
          {loading ? 'Entrando...' : 'Entrar'}
        </Button>
      </form>

      <div className="mt-6 p-3 border rounded bg-muted/40 space-y-2">
        <p className="text-xs font-semibold text-muted-foreground">Banco de dados vazio?</p>
        <p className="text-xs text-muted-foreground">
          O endpoint público <code>POST /api/admin</code> permite criar um administrador sem autenticação prévia.
        </p>
        <Button 
          type="button" 
          variant="outline" 
          size="sm" 
          className="w-full text-xs"
          onClick={handleBootstrapAdmin}
          disabled={bootstrapLoading}
        >
          {bootstrapLoading ? 'Criando...' : 'Criar Admin de Teste (CPF: 11144477735)'}
        </Button>
      </div>

      <ResponsePanel data={data} error={error} loading={loading || bootstrapLoading} />
      <DebugConsole />
    </div>
  );
}

import { type ReactNode } from 'react';
import { useAuth } from '@/context/AuthContext';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';

export type Module =
  | 'login'
  | 'users'
  | 'courses'
  | 'subjects'
  | 'activities'
  | 'student'
  | 'upload'
  | 'messages';

const NAV_ITEMS: { id: Module; label: string }[] = [
  { id: 'login', label: 'Login' },
  { id: 'users', label: 'Usuários' },
  { id: 'courses', label: 'Cursos' },
  { id: 'subjects', label: 'Disciplinas' },
  { id: 'activities', label: 'Atividades' },
  { id: 'student', label: 'Student' },
  { id: 'upload', label: 'Upload Avatar' },
  { id: 'messages', label: 'Mensagens' },
];

interface AppShellProps {
  activeModule: Module;
  onModuleChange: (module: Module) => void;
  children: ReactNode;
}

export function AppShell({ activeModule, onModuleChange, children }: AppShellProps) {
  const { isAuthenticated, userInfo, logout } = useAuth();

  return (
    <div className="flex h-screen bg-background">
      <aside className="w-56 flex-shrink-0 border-r flex flex-col">
        <div className="p-4 border-b">
          <h2 className="font-semibold text-sm tracking-tight">API Endpoints</h2>
        </div>

        <div className="p-3 border-b space-y-2">
          {isAuthenticated ? (
            <>
              <div className="space-y-1">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <Badge variant="outline" className="text-[10px] py-0 h-4 text-green-600 border-green-600">
                    Logado
                  </Badge>
                  {userInfo?.role && (
                    <Badge
                      variant="secondary"
                      className={[
                        'text-[9px] uppercase font-bold py-0 px-1.5 h-4',
                        userInfo.role === 'admin' && 'bg-red-100 text-red-700 border border-red-200 hover:bg-red-100 dark:bg-red-950/30 dark:text-red-400 dark:border-red-900/50',
                        userInfo.role === 'professor' && 'bg-blue-100 text-blue-700 border border-blue-200 hover:bg-blue-100 dark:bg-blue-950/30 dark:text-blue-400 dark:border-blue-900/50',
                        userInfo.role === 'aluno' && 'bg-slate-100 text-slate-700 border border-slate-200 hover:bg-slate-100 dark:bg-slate-900 dark:text-slate-400 dark:border-slate-800',
                      ].filter(Boolean).join(' ')}
                    >
                      {userInfo.role}
                    </Badge>
                  )}
                </div>
                <div className="text-xs font-medium text-muted-foreground truncate" title={userInfo?.nome ?? userInfo?.email ?? 'Usuário'}>
                  {userInfo?.nome ?? userInfo?.email ?? 'Usuário'}
                </div>
              </div>
              <Button
                variant="outline"
                size="sm"
                className="w-full text-xs h-7"
                onClick={logout}
              >
                Sair
              </Button>
            </>
          ) : (
            <Badge variant="outline" className="text-xs text-destructive border-destructive">
              Não autenticado
            </Badge>
          )}
        </div>

        <Separator />

        <nav className="flex-1 p-2 overflow-y-auto space-y-0.5">
          {NAV_ITEMS.map((item) => (
            <button
              key={item.id}
              onClick={() => onModuleChange(item.id)}
              className={[
                'w-full text-left px-3 py-2 rounded-md text-sm transition-colors',
                activeModule === item.id
                  ? 'bg-primary text-primary-foreground'
                  : 'hover:bg-muted text-foreground',
              ].join(' ')}
            >
              {item.label}
            </button>
          ))}
        </nav>
      </aside>

      <main className="flex-1 overflow-y-auto p-6">{children}</main>
    </div>
  );
}

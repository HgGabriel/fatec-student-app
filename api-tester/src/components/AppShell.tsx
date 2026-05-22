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
  | 'upload';

const NAV_ITEMS: { id: Module; label: string }[] = [
  { id: 'login', label: 'Login' },
  { id: 'users', label: 'Usuários' },
  { id: 'courses', label: 'Cursos' },
  { id: 'subjects', label: 'Disciplinas' },
  { id: 'activities', label: 'Atividades' },
  { id: 'student', label: 'Student' },
  { id: 'upload', label: 'Upload Avatar' },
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
              <div className="flex items-center gap-2">
                <Badge variant="outline" className="text-xs text-green-600 border-green-600">
                  Logado
                </Badge>
                <span className="text-xs text-muted-foreground truncate">
                  {userInfo?.nome ?? userInfo?.email ?? 'Usuário'}
                </span>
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

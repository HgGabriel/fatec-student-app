import { useState } from 'react';
import { AuthProvider } from '@/context/AuthContext';
import { AppShell, type Module } from '@/components/AppShell';
import { Login } from '@/modules/Login';
import { Users } from '@/modules/Users';
import { Courses } from '@/modules/Courses';
import { Subjects } from '@/modules/Subjects';
import { Activities } from '@/modules/Activities';
import { Student } from '@/modules/Student';
import { Upload } from '@/modules/Upload';
import { Messages } from '@/modules/Messages';

function renderModule(module: Module) {
  switch (module) {
    case 'login': return <Login />;
    case 'users': return <Users />;
    case 'courses': return <Courses />;
    case 'subjects': return <Subjects />;
    case 'activities': return <Activities />;
    case 'student': return <Student />;
    case 'upload': return <Upload />;
    case 'messages': return <Messages />;
  }
}

export default function App() {
  const [activeModule, setActiveModule] = useState<Module>('login');

  return (
    <AuthProvider>
      <AppShell activeModule={activeModule} onModuleChange={setActiveModule}>
        {renderModule(activeModule)}
      </AppShell>
    </AuthProvider>
  );
}

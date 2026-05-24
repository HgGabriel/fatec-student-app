import { useState, useEffect, type FormEvent } from 'react';
import { apiFetch } from '@/lib/api';
import { generateRandomUser } from '@/lib/dataGenerator';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Separator } from '@/components/ui/separator';
import { ResponsePanel } from '@/components/ResponsePanel';
import { DebugConsole } from '@/components/DebugConsole';
import { Pagination, type PaginationMeta } from '@/components/Pagination';
import { Badge } from '@/components/ui/badge';

interface Course { _id: string; nome: string }
interface Subject { _id: string; nome: string }
interface TempMateria {
  materia: string;
  materiaName?: string;
  notas: { P1: string | number | null; P2: string | number | null; T: string | number | null; P3: string | number | null };
  presenca: { aulasTotais: number; faltas: number };
  status: 'ativo' | 'concluído' | 'reprovado' | 'desistido';
  dataMatricula: string;
  dataConclusao: string;
}
interface UserRecord {
  _id: string;
  nome: string;
  ra: string;
  email: string;
  cpf: string;
  role: string;
  curso?: { _id: string; nome: string } | string;
  progressoCurso?: number;
  materias?: any[];
}

const emptyForm = {
  nome: '', email: '', cpf: '', senha: '', ra: '',
  role: 'aluno', curso: '', fotoPerfil: '', progressoCurso: '',
};

const emptyMateriaInput = {
  materiaId: '', p1: '', p2: '', t: '', p3: '', aulasTotais: '', faltas: '',
  status: 'ativo', dataMatricula: '', dataConclusao: '',
};

const DEPARTAMENTOS = [
  'Computação',
  'Eletrônica',
  'Mecânica',
  'Informática',
  'Análise e Desenvolvimento de Sistemas',
  'Gestão Empresarial',
  'Logística',
  'Manutenção de Aeronaves',
  'Automação Industrial',
  'Outros',
];

export function Users() {
  const [form, setForm] = useState(emptyForm);
  const [materiaInput, setMateriaInput] = useState(emptyMateriaInput);
  const [tempMaterias, setTempMaterias] = useState<TempMateria[]>([]);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'criar' | 'listar'>('criar');

  const [courses, setCourses] = useState<Course[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);

  const [createData, setCreateData] = useState<unknown>();
  const [createError, setCreateError] = useState<string | null>(null);
  const [createLoading, setCreateLoading] = useState(false);
  const [detailLoading, setDetailLoading] = useState(false);

  const [listData, setListData] = useState<unknown>();
  const [listError, setListError] = useState<string | null>(null);
  const [listLoading, setListLoading] = useState(false);
  const [users, setUsers] = useState<UserRecord[]>([]);
  const [detailsUser, setDetailsUser] = useState<UserRecord | null>(null);
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState<PaginationMeta | null>(null);
  const [roleFilter, setRoleFilter] = useState<string>('aluno');
  
  // Professor specific fields
  const [departamento, setDepartamento] = useState('Computação');
  const [subjectsTaught, setSubjectsTaught] = useState<any[]>([]);

  const LIMIT = 20;

  useEffect(() => {
    apiFetch('/courses', 'GET', undefined, true)
      .then((r) => setCourses((r as { data?: Course[] }).data ?? (r as Course[]) ?? []))
      .catch(() => {});
    apiFetch('/subjects', 'GET', undefined, true)
      .then((r) => setSubjects((r as { data?: Subject[] }).data ?? (r as Subject[]) ?? []))
      .catch(() => {});
  }, []);

  function setField(key: keyof typeof emptyForm, value: string) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  function setMateriaField(key: keyof typeof emptyMateriaInput, value: string) {
    setMateriaInput((m) => ({ ...m, [key]: value }));
  }

  function addMateria() {
    if (!materiaInput.materiaId) return alert('Selecione uma disciplina');
    if (tempMaterias.some((m) => m.materia === materiaInput.materiaId))
      return alert('Disciplina já adicionada');

    const subject = subjects.find((s) => s._id === materiaInput.materiaId);
    setTempMaterias((prev) => [
      ...prev,
      {
        materia: materiaInput.materiaId,
        materiaName: subject?.nome ?? materiaInput.materiaId,
        notas: {
          P1: materiaInput.p1 !== '' ? parseFloat(materiaInput.p1) : null,
          P2: materiaInput.p2 !== '' ? parseFloat(materiaInput.p2) : null,
          T: materiaInput.t !== '' ? parseFloat(materiaInput.t) : null,
          P3: materiaInput.p3 !== '' ? parseFloat(materiaInput.p3) : null,
        },
        presenca: {
          aulasTotais: parseInt(materiaInput.aulasTotais) || 0,
          faltas: parseInt(materiaInput.faltas) || 0,
        },
        status: (materiaInput.status as any) || 'ativo',
        dataMatricula: materiaInput.dataMatricula || new Date().toISOString().substring(0, 10),
        dataConclusao: materiaInput.dataConclusao || '',
      },
    ]);
    setMateriaInput(emptyMateriaInput);
  }

  function removeMateria(idx: number) {
    setTempMaterias((prev) => prev.filter((_, i) => i !== idx));
  }

  async function handleGenerateRandom() {
    let cursoId = '';
    try {
      const r = (await apiFetch('/courses', 'GET', undefined, true)) as unknown;
      const list = (r as { data?: Course[] }).data ?? (r as Course[]) ?? [];
      if (list.length > 0) cursoId = list[Math.floor(Math.random() * list.length)]._id;
    } catch {/* use empty cursoId */}
    const random = generateRandomUser(cursoId);
    setForm({ ...random, fotoPerfil: '', progressoCurso: String(random.progressoCurso) });
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setCreateLoading(true);
    setCreateData(undefined);
    setCreateError(null);

    const action = editingId ? 'Atualizando' : 'Criando';
    console.log(`[API] ${action} usuário...`);

    const payload = {
      role: form.role,
      cpf: form.cpf,
      senha: form.senha,
      ra: form.ra,
      nome: form.nome,
      email: form.email,
      fotoPerfil: form.fotoPerfil || '',
      ...(form.role === 'aluno' && {
        curso: form.curso || null,
        progressoCurso: parseFloat(form.progressoCurso) || 0,
        materias: tempMaterias.map((m) => ({
          materia: m.materia,
          notas: {
            P1: m.notas.P1 !== '' && m.notas.P1 !== null && m.notas.P1 !== undefined ? parseFloat(String(m.notas.P1)) : null,
            P2: m.notas.P2 !== '' && m.notas.P2 !== null && m.notas.P2 !== undefined ? parseFloat(String(m.notas.P2)) : null,
            T: m.notas.T !== '' && m.notas.T !== null && m.notas.T !== undefined ? parseFloat(String(m.notas.T)) : null,
            P3: m.notas.P3 !== '' && m.notas.P3 !== null && m.notas.P3 !== undefined ? parseFloat(String(m.notas.P3)) : null,
          },
          presenca: {
            aulasTotais: parseInt(String(m.presenca.aulasTotais), 10) || 0,
            faltas: parseInt(String(m.presenca.faltas), 10) || 0,
          },
          status: m.status || 'ativo',
          dataMatricula: m.dataMatricula ? new Date(m.dataMatricula) : undefined,
          dataConclusao: m.dataConclusao ? new Date(m.dataConclusao) : undefined,
        })),
      }),
      ...(form.role === 'professor' && {
        departamento,
      }),
    };

    try {
      const result = editingId
        ? await apiFetch(`/student/${editingId}`, 'PUT', payload, true)
        : await apiFetch('/student', 'POST', payload, true);
      setCreateData(result);
      resetForm();
      if (editingId) {
        setActiveTab('listar');
        await fetchUsers();
      }
    } catch (err) {
      setCreateError(err instanceof Error ? err.message : 'Erro desconhecido');
    } finally {
      setCreateLoading(false);
    }
  }

  function resetForm() {
    setForm(emptyForm);
    setTempMaterias([]);
    setEditingId(null);
    setDepartamento('Computação');
    setSubjectsTaught([]);
  }

  async function handleEditUser(user: UserRecord) {
    setDetailLoading(true);
    setEditingId(user._id);
    setActiveTab('criar');
    console.log(`[API] Buscando detalhes completos do usuário ${user._id}...`);
    try {
      const result = (await apiFetch(`/student/${user._id}`, 'GET', undefined, true)) as any;
      
      setForm({
        nome: result.nome ?? '',
        email: result.email ?? '',
        cpf: result.cpf ?? '',
        senha: '',
        ra: result.ra ?? '',
        role: result.role ?? 'aluno',
        curso: (typeof result.curso === 'object' ? result.curso?._id : result.curso) ?? '',
        fotoPerfil: result.fotoPerfil ?? '',
        progressoCurso: String(result.progressoCurso ?? 0),
      });

      if (result.role === 'professor') {
        // Unificação role-based: departamento agora vem direto do User
        setDepartamento(result.departamento || 'Computação');
        setSubjectsTaught(result.subjectsTaught || []);
      } else {
        setDepartamento('Computação');
        setSubjectsTaught([]);
      }

      const mappedMaterias = (result.materias || []).map((m: any) => ({
        materia: typeof m.materia === 'object' ? m.materia?._id : m.materia,
        materiaName: typeof m.materia === 'object' ? m.materia?.nome : m.materia,
        notas: {
          P1: m.notas?.P1 ?? '',
          P2: m.notas?.P2 ?? '',
          T: m.notas?.T ?? '',
          P3: m.notas?.P3 ?? '',
        },
        presenca: {
          aulasTotais: m.presenca?.aulasTotais ?? 0,
          faltas: m.presenca?.faltas ?? 0,
        },
        status: m.status ?? 'ativo',
        dataMatricula: m.dataMatricula ? m.dataMatricula.substring(0, 10) : '',
        dataConclusao: m.dataConclusao ? m.dataConclusao.substring(0, 10) : '',
      }));
      setTempMaterias(mappedMaterias);
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Erro ao buscar detalhes do usuário');
      resetForm();
    } finally {
      setDetailLoading(false);
    }
  }

  async function handleDeleteUser(userId: string) {
    if (!confirm('Remover este usuário?')) return;
    try {
      await apiFetch(`/student/${userId}`, 'DELETE', undefined, true);
      await fetchUsers();
    } catch (err) {
      setListError(err instanceof Error ? err.message : 'Erro ao deletar');
    }
  }

  async function fetchUsers(targetPage = page, targetRole = roleFilter) {
    setListLoading(true);
    setListData(undefined);
    setListError(null);
    setDetailsUser(null);
    try {
      const result = await apiFetch(
        `/student/all?page=${targetPage}&limit=${LIMIT}&role=${targetRole}`,
        'GET',
        undefined,
        true,
      );
      const envelope = result as { data?: UserRecord[]; pagination?: PaginationMeta };
      const list = envelope.data ?? (result as UserRecord[]) ?? [];
      setUsers(list);
      setPagination(envelope.pagination ?? null);
      setPage(targetPage);
      setListData(result);
    } catch (err) {
      setListError(err instanceof Error ? err.message : 'Erro ao listar');
    } finally {
      setListLoading(false);
    }
  }

  const cursoNome = (user: UserRecord) =>
    typeof user.curso === 'object' ? user.curso?.nome : user.curso ?? '-';

  return (
    <div className="max-w-6xl space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-bold tracking-tight">Usuários</h2>
        {editingId && (
          <Badge variant="secondary" className="bg-amber-100 text-amber-800 border-amber-200">
            Editando Usuário
          </Badge>
        )}
      </div>

      <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as 'criar' | 'listar')}>
        <TabsList>
          <TabsTrigger value="criar">{editingId ? 'Editar Usuário' : 'Criar Usuário'}</TabsTrigger>
          <TabsTrigger value="listar">Listar Usuários</TabsTrigger>
        </TabsList>

        {/* ─── Tab: Criar / Editar ─── */}
        <TabsContent value="criar" className="space-y-4 pt-2">
          {detailLoading ? (
            <div className="flex flex-col items-center justify-center py-12 space-y-3">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
              <p className="text-sm text-muted-foreground">Carregando detalhes do usuário...</p>
            </div>
          ) : (
            <>
              <div className="flex justify-end">
                <Button type="button" variant="outline" size="sm" onClick={handleGenerateRandom} disabled={!!editingId}>
                  Gerar Aleatório
                </Button>
              </div>

              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-start">
                  
                  {/* Coluna 1: Informações Gerais */}
                  <div className="space-y-4 p-4 border rounded-lg bg-card shadow-sm">
                    <h3 className="font-semibold text-sm">Informações Gerais</h3>
                    <Separator />
                    
                    <div className="grid grid-cols-2 gap-3">
                      <div className="space-y-1 col-span-2">
                        <Label>Nome</Label>
                        <Input value={form.nome} onChange={(e) => setField('nome', e.target.value)} required />
                      </div>
                      <div className="space-y-1 col-span-2">
                        <Label>Email</Label>
                        <Input type="email" value={form.email} onChange={(e) => setField('email', e.target.value)} required />
                      </div>
                      <div className="space-y-1">
                        <Label>CPF</Label>
                        <Input value={form.cpf} onChange={(e) => setField('cpf', e.target.value)} placeholder="000.000.000-00" required />
                      </div>
                      <div className="space-y-1">
                        <Label>Senha</Label>
                        <Input type="password" value={form.senha} onChange={(e) => setField('senha', e.target.value)} placeholder={editingId ? '(manter atual)' : ''} required={!editingId} />
                      </div>
                      <div className="space-y-1">
                        <Label>RA {form.role === 'aluno' && '*'}</Label>
                        <Input value={form.ra} onChange={(e) => setField('ra', e.target.value)} required={form.role === 'aluno'} />
                      </div>
                      <div className="space-y-1">
                        <Label>Role</Label>
                        <Select value={form.role} onValueChange={(v) => setField('role', v)}>
                          <SelectTrigger><SelectValue /></SelectTrigger>
                          <SelectContent>
                            <SelectItem value="aluno">Aluno</SelectItem>
                            <SelectItem value="professor">Professor</SelectItem>
                            <SelectItem value="admin">Admin</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="space-y-1 col-span-2">
                        <Label>URL Foto de Perfil</Label>
                        <Input value={form.fotoPerfil} onChange={(e) => setField('fotoPerfil', e.target.value)} placeholder="https://..." />
                      </div>

                      {form.role === 'professor' && (
                        <div className="space-y-1 col-span-2">
                          <Label>Departamento</Label>
                          <Select value={departamento} onValueChange={setDepartamento}>
                            <SelectTrigger><SelectValue /></SelectTrigger>
                            <SelectContent>
                              {DEPARTAMENTOS.map((d) => (
                                <SelectItem key={d} value={d}>{d}</SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Coluna 2: Relacionamentos Específicos */}
                  <div className="space-y-4">
                    {form.role === 'aluno' && (
                      <div className="space-y-4 p-4 border rounded-lg bg-card shadow-sm">
                        <h3 className="font-semibold text-sm">Curso e Matérias Matriculadas</h3>
                        <Separator />
                        
                        <div className="grid grid-cols-2 gap-3">
                          <div className="space-y-1 col-span-2">
                            <Label>Curso</Label>
                            <Select value={form.curso} onValueChange={(v) => setField('curso', v)}>
                              <SelectTrigger><SelectValue placeholder="Selecione um curso" /></SelectTrigger>
                              <SelectContent>
                                {courses.map((c) => (
                                  <SelectItem key={c._id} value={c._id}>{c.nome}</SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          </div>
                        </div>

                        <Separator />

                        {/* Adicionar Matéria */}
                        <div className="space-y-3 p-3 border rounded bg-muted/40 text-xs">
                          <p className="font-bold text-[10px] uppercase tracking-wider text-muted-foreground">Nova Matrícula</p>
                          <div className="grid grid-cols-2 gap-2">
                            <div className="col-span-2 space-y-1">
                              <Label className="text-[10px]">Disciplina</Label>
                              <Select value={materiaInput.materiaId} onValueChange={(v) => setMateriaField('materiaId', v)}>
                                <SelectTrigger className="h-8 text-xs"><SelectValue placeholder="Selecione uma disciplina" /></SelectTrigger>
                                <SelectContent>
                                  {subjects.map((s) => (
                                    <SelectItem key={s._id} value={s._id}>{s.nome}</SelectItem>
                                  ))}
                                </SelectContent>
                              </Select>
                            </div>
                            {(['p1', 'p2', 't', 'p3'] as const).map((f) => (
                              <div key={f} className="space-y-1">
                                <Label className="text-[9px] uppercase">{f}</Label>
                                <Input type="number" min="0" max="10" step="0.1" value={materiaInput[f]}
                                  onChange={(e) => setMateriaField(f, e.target.value)} placeholder="0" className="h-8 text-xs" />
                              </div>
                            ))}
                            <div className="space-y-1">
                              <Label className="text-[9px]">Aulas Totais</Label>
                              <Input type="number" min="0" value={materiaInput.aulasTotais}
                                onChange={(e) => setMateriaField('aulasTotais', e.target.value)} placeholder="0" className="h-8 text-xs" />
                            </div>
                            <div className="space-y-1">
                              <Label className="text-[9px]">Faltas</Label>
                              <Input type="number" min="0" value={materiaInput.faltas}
                                onChange={(e) => setMateriaField('faltas', e.target.value)} placeholder="0" className="h-8 text-xs" />
                            </div>
                            <div className="space-y-1">
                              <Label className="text-[9px]">Status</Label>
                              <Select value={materiaInput.status || 'ativo'} onValueChange={(v) => setMateriaField('status', v)}>
                                <SelectTrigger className="h-8 text-xs"><SelectValue /></SelectTrigger>
                                <SelectContent>
                                  <SelectItem value="ativo">Ativo</SelectItem>
                                  <SelectItem value="concluído">Concluído</SelectItem>
                                  <SelectItem value="reprovado">Reprovado</SelectItem>
                                  <SelectItem value="desistido">Desistido</SelectItem>
                                </SelectContent>
                              </Select>
                            </div>
                            <div className="space-y-1">
                              <Label className="text-[9px]">Data Matrícula</Label>
                              <Input type="date" value={materiaInput.dataMatricula}
                                onChange={(e) => setMateriaField('dataMatricula', e.target.value)} className="h-8 text-xs px-1" />
                            </div>
                          </div>
                          <Button type="button" variant="outline" size="sm" onClick={addMateria} className="w-full text-xs h-7">
                            + Matricular em Disciplina
                          </Button>
                        </div>

                        {/* Listagem de Matérias Atuais */}
                        {tempMaterias.length > 0 ? (
                          <div className="space-y-2 max-h-[300px] overflow-y-auto pr-1">
                            <p className="text-[11px] font-semibold text-muted-foreground">Disciplinas Matriculadas ({tempMaterias.length})</p>
                            {tempMaterias.map((m, i) => (
                              <div key={m.materia} className="p-3 border rounded-lg bg-muted/20 space-y-2 relative text-xs">
                                <div className="flex justify-between items-center pr-12">
                                  <span className="font-semibold truncate max-w-[200px]" title={m.materiaName}>{m.materiaName}</span>
                                </div>
                                <Button type="button" variant="ghost" size="sm" className="absolute top-2 right-2 h-6 px-2 text-destructive hover:bg-destructive/10"
                                  onClick={() => removeMateria(i)}>
                                  Remover
                                </Button>
                                
                                <div className="grid grid-cols-4 gap-1.5 pt-1">
                                  {(['P1', 'P2', 'T', 'P3'] as const).map((grade) => (
                                    <div key={grade} className="space-y-0.5">
                                      <Label className="text-[9px] uppercase text-muted-foreground">{grade}</Label>
                                      <Input
                                        type="number"
                                        min="0"
                                        max="10"
                                        step="0.1"
                                        className="h-7 text-[11px] px-1"
                                        value={m.notas[grade] !== undefined && m.notas[grade] !== null ? m.notas[grade] : ''}
                                        onChange={(e) => {
                                          const val = e.target.value === '' ? null : parseFloat(e.target.value);
                                          setTempMaterias(prev => prev.map((item, idx) => idx === i ? {
                                            ...item,
                                            notas: { ...item.notas, [grade]: val }
                                          } : item));
                                        }}
                                      />
                                    </div>
                                  ))}
                                  <div className="space-y-0.5 col-span-2">
                                    <Label className="text-[9px] text-muted-foreground">Aulas Totais</Label>
                                    <Input
                                      type="number"
                                      min="0"
                                      className="h-7 text-[11px] px-1"
                                      value={m.presenca.aulasTotais}
                                      onChange={(e) => {
                                        const val = parseInt(e.target.value, 10) || 0;
                                        setTempMaterias(prev => prev.map((item, idx) => idx === i ? {
                                          ...item,
                                          presenca: { ...item.presenca, aulasTotais: val }
                                        } : item));
                                      }}
                                    />
                                  </div>
                                  <div className="space-y-0.5 col-span-2">
                                    <Label className="text-[9px] text-muted-foreground">Faltas</Label>
                                    <Input
                                      type="number"
                                      min="0"
                                      className="h-7 text-[11px] px-1"
                                      value={m.presenca.faltas}
                                      onChange={(e) => {
                                        const val = parseInt(e.target.value, 10) || 0;
                                        setTempMaterias(prev => prev.map((item, idx) => idx === i ? {
                                          ...item,
                                          presenca: { ...item.presenca, faltas: val }
                                        } : item));
                                      }}
                                    />
                                  </div>
                                  <div className="space-y-0.5 col-span-2">
                                    <Label className="text-[9px] text-muted-foreground">Status</Label>
                                    <Select
                                      value={m.status || 'ativo'}
                                      onValueChange={(v) => {
                                        setTempMaterias(prev => prev.map((item, idx) => idx === i ? {
                                          ...item,
                                          status: v as any
                                        } : item));
                                      }}
                                    >
                                      <SelectTrigger className="h-7 text-[10px]"><SelectValue /></SelectTrigger>
                                      <SelectContent>
                                        <SelectItem value="ativo">Ativo</SelectItem>
                                        <SelectItem value="concluído">Concluído</SelectItem>
                                        <SelectItem value="reprovado">Reprovado</SelectItem>
                                        <SelectItem value="desistido">Desistido</SelectItem>
                                      </SelectContent>
                                    </Select>
                                  </div>
                                  <div className="space-y-0.5 col-span-2">
                                    <Label className="text-[9px] text-muted-foreground">Data Matrícula</Label>
                                    <Input
                                      type="date"
                                      className="h-7 text-[10px] px-1"
                                      value={m.dataMatricula || ''}
                                      onChange={(e) => {
                                        const val = e.target.value;
                                        setTempMaterias(prev => prev.map((item, idx) => idx === i ? {
                                          ...item,
                                          dataMatricula: val
                                        } : item));
                                      }}
                                    />
                                  </div>
                                </div>
                              </div>
                            ))}
                          </div>
                        ) : (
                          <p className="text-xs text-muted-foreground text-center py-6 border border-dashed rounded-lg bg-muted/10">Nenhuma disciplina vinculada.</p>
                        )}
                      </div>
                    )}

                    {form.role === 'professor' && (
                      <div className="space-y-4 p-4 border rounded-lg bg-card shadow-sm">
                        <h3 className="font-semibold text-sm">Disciplinas Ministradas</h3>
                        <Separator />
                        {subjectsTaught.length > 0 ? (
                          <div className="space-y-2 max-h-[350px] overflow-y-auto">
                            {subjectsTaught.map((sub) => (
                              <div key={sub._id} className="p-3 border rounded bg-muted/30 text-xs flex justify-between items-center">
                                <div>
                                  <p className="font-medium text-foreground">{sub.nome}</p>
                                  <p className="text-[10px] text-muted-foreground">Código: {sub.codigo}</p>
                                </div>
                                <span className="text-[10px] bg-secondary text-secondary-foreground py-0.5 px-2 rounded-full font-medium">
                                  {sub.semestre}º Semestre
                                </span>
                              </div>
                            ))}
                          </div>
                        ) : (
                          <p className="text-xs text-muted-foreground text-center py-6 border border-dashed rounded bg-muted/10">Nenhuma disciplina vinculada a este professor.</p>
                        )}
                      </div>
                    )}

                    {form.role === 'admin' && (
                      <div className="p-6 border border-dashed rounded-lg bg-muted/10 text-center space-y-2">
                        <p className="text-sm font-medium">Acesso Administrativo</p>
                        <p className="text-xs text-muted-foreground">Administradores possuem permissões globais sobre o sistema e não necessitam de cursos ou disciplinas vinculadas.</p>
                      </div>
                    )}
                  </div>
                </div>

                <Separator />

                <div className="flex gap-2">
                  <Button type="submit" disabled={createLoading} className="flex-1">
                    {createLoading ? 'Salvando...' : editingId ? 'Atualizar Usuário' : 'Criar Usuário'}
                  </Button>
                  {editingId && (
                    <Button type="button" variant="outline" onClick={resetForm}>
                      Cancelar
                    </Button>
                  )}
                </div>
              </form>
            </>
          )}

          <ResponsePanel data={createData} error={createError} loading={createLoading} />
          <DebugConsole />
        </TabsContent>

        {/* ─── Tab: Listar ─── */}
        <TabsContent value="listar" className="space-y-4 pt-2">
          <div className="flex items-center gap-4">
            <Button onClick={() => fetchUsers(1)} disabled={listLoading}>
              {listLoading ? 'Carregando...' : 'Listar Usuários'}
            </Button>
            <div className="flex items-center gap-2">
              <Label className="text-xs shrink-0">Filtrar por Papel</Label>
              <Select value={roleFilter} onValueChange={(v) => { setRoleFilter(v); fetchUsers(1, v); }}>
                <SelectTrigger className="w-40"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todos</SelectItem>
                  <SelectItem value="aluno">Alunos</SelectItem>
                  <SelectItem value="professor">Professores</SelectItem>
                  <SelectItem value="admin">Admins</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <Pagination meta={pagination} loading={listLoading} onChange={fetchUsers} />

          {users.length > 0 && !listError && (
            <div className="overflow-x-auto rounded border text-sm">
              <table className="w-full">
                <thead className="bg-muted text-xs uppercase">
                  <tr>
                    {['Nome', 'RA', 'Email', 'Curso', 'Role', 'Ações'].map((h) => (
                      <th key={h} className="px-3 py-2 text-left font-medium">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {users.map((u) => (
                    <tr key={u._id} className="border-t hover:bg-muted/40">
                      <td className="px-3 py-2 font-medium">{u.nome}</td>
                      <td className="px-3 py-2">{u.ra || '-'}</td>
                      <td className="px-3 py-2">{u.email}</td>
                      <td className="px-3 py-2">{cursoNome(u) ?? '-'}</td>
                      <td className="px-3 py-2 uppercase text-xs">
                        <Badge variant={u.role === 'admin' ? 'destructive' : u.role === 'professor' ? 'secondary' : 'outline'}>
                          {u.role}
                        </Badge>
                      </td>
                      <td className="px-3 py-2">
                        <div className="flex gap-1">
                          <Button variant="outline" size="sm" className="h-6 text-xs"
                            onClick={() => setDetailsUser(u)}>
                            Detalhes
                          </Button>
                          <Button variant="outline" size="sm" className="h-6 text-xs"
                            onClick={() => handleEditUser(u)}>
                            Editar
                          </Button>
                          <Button variant="outline" size="sm" className="h-6 text-xs text-red-500 hover:bg-red-50"
                            onClick={() => handleDeleteUser(u._id)}>
                            Deletar
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {detailsUser && (
            <div className="rounded border p-4 space-y-2 text-sm bg-card shadow-sm">
              <div className="flex items-center justify-between">
                <p className="font-semibold text-base">Detalhes do Usuário: {detailsUser.nome}</p>
                <Button variant="ghost" size="sm" className="h-6 text-xs" onClick={() => setDetailsUser(null)}>✕</Button>
              </div>
              <Separator />
              <div className="grid grid-cols-2 gap-x-4 gap-y-2 text-xs">
                {([
                  ['RA', detailsUser.ra || '-'],
                  ['CPF', detailsUser.cpf],
                  ['Email', detailsUser.email],
                  ['Role', detailsUser.role.toUpperCase()],
                  ['Curso', cursoNome(detailsUser)],
                  ['Progresso do Curso', `${detailsUser.progressoCurso ?? 0}%`],
                ] as [string, string][]).map(([k, v]) => (
                  <div key={k} className="flex justify-between py-1 border-b border-muted/40">
                    <span className="font-medium text-muted-foreground">{k}:</span> 
                    <span className="font-medium">{v}</span>
                  </div>
                ))}
              </div>
              {detailsUser.materias && detailsUser.materias.length > 0 && (
                <>
                  <Separator className="my-2" />
                  <p className="font-semibold text-xs mb-1">Matérias Matriculadas</p>
                  <table className="w-full text-xs">
                    <thead>
                      <tr className="text-left bg-muted/50">
                        {['Disciplina', 'P1', 'P2', 'T', 'P3', 'Presença', 'Status'].map((h) => (
                          <th key={h} className="px-2 py-1 font-semibold">{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {detailsUser.materias.map((m, i) => {
                        const pres = m.presenca;
                        return (
                          <tr key={i} className="border-t">
                            <td className="px-2 py-1 font-medium">{m.materiaName || (m.materia as any)?.nome || m.materia}</td>
                            <td className="px-2 py-1">{m.notas?.P1 ?? '-'}</td>
                            <td className="px-2 py-1">{m.notas?.P2 ?? '-'}</td>
                            <td className="px-2 py-1">{m.notas?.T ?? '-'}</td>
                            <td className="px-2 py-1">{m.notas?.P3 ?? '-'}</td>
                            <td className="px-2 py-1">
                              {pres ? `${pres.aulasTotais - pres.faltas}/${pres.aulasTotais}` : '-'}
                            </td>
                            <td className="px-2 py-1 text-[10px] uppercase font-bold text-muted-foreground">
                              {m.status || 'ativo'}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </>
              )}
            </div>
          )}

          <ResponsePanel data={listData} error={listError} loading={listLoading} />
          <DebugConsole />
        </TabsContent>
      </Tabs>
    </div>
  );
}

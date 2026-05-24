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

interface Course { _id: string; nome: string }
interface Subject { _id: string; nome: string }
interface TempMateria {
  materia: string;
  materiaName: string;
  notas: { P1: number; P2: number; T: number; P3: number };
  presenca: { aulasTotais: number; faltas: number };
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
  materias?: TempMateria[];
}

const emptyForm = {
  nome: '', email: '', cpf: '', senha: '', ra: '',
  role: 'aluno', curso: '', fotoPerfil: '', progressoCurso: '',
};

const emptyMateriaInput = {
  materiaId: '', p1: '', p2: '', t: '', p3: '', aulasTotais: '', faltas: '',
};

export function Users() {
  const [form, setForm] = useState(emptyForm);
  const [materiaInput, setMateriaInput] = useState(emptyMateriaInput);
  const [tempMaterias, setTempMaterias] = useState<TempMateria[]>([]);
  const [editingId, setEditingId] = useState<string | null>(null);

  const [courses, setCourses] = useState<Course[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);

  const [createData, setCreateData] = useState<unknown>();
  const [createError, setCreateError] = useState<string | null>(null);
  const [createLoading, setCreateLoading] = useState(false);

  const [listData, setListData] = useState<unknown>();
  const [listError, setListError] = useState<string | null>(null);
  const [listLoading, setListLoading] = useState(false);
  const [users, setUsers] = useState<UserRecord[]>([]);
  const [detailsUser, setDetailsUser] = useState<UserRecord | null>(null);
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState<PaginationMeta | null>(null);
  const [roleFilter, setRoleFilter] = useState<string>('aluno');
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
          P1: parseFloat(materiaInput.p1) || 0,
          P2: parseFloat(materiaInput.p2) || 0,
          T: parseFloat(materiaInput.t) || 0,
          P3: parseFloat(materiaInput.p3) || 0,
        },
        presenca: {
          aulasTotais: parseInt(materiaInput.aulasTotais) || 0,
          faltas: parseInt(materiaInput.faltas) || 0,
        },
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
      curso: form.curso,
      materias: tempMaterias,
      fotoPerfil: form.fotoPerfil || '',
      progressoCurso: parseFloat(form.progressoCurso) || 0,
    };

    try {
      const result = editingId
        ? await apiFetch(`/student/${editingId}`, 'PUT', payload, true)
        : await apiFetch('/student', 'POST', payload, true);
      setCreateData(result);
      resetForm();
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
  }

  function handleEditUser(user: UserRecord) {
    setEditingId(user._id);
    setForm({
      nome: user.nome ?? '',
      email: user.email ?? '',
      cpf: user.cpf ?? '',
      senha: '',
      ra: user.ra ?? '',
      role: user.role ?? 'aluno',
      curso: (typeof user.curso === 'object' ? user.curso?._id : user.curso) ?? '',
      fotoPerfil: '',
      progressoCurso: String(user.progressoCurso ?? 0),
    });
    setTempMaterias(user.materias ?? []);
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
    <div className="max-w-3xl space-y-4">
      <h2 className="text-lg font-semibold">Usuários</h2>

      <Tabs defaultValue="criar">
        <TabsList>
          <TabsTrigger value="criar">{editingId ? 'Editar Usuário' : 'Criar Usuário'}</TabsTrigger>
          <TabsTrigger value="listar">Listar Usuários</TabsTrigger>
        </TabsList>

        {/* ─── Tab: Criar / Editar ─── */}
        <TabsContent value="criar" className="space-y-4 pt-2">
          <div className="flex justify-end">
            <Button type="button" variant="outline" size="sm" onClick={handleGenerateRandom}>
              Gerar Aleatório
            </Button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label>Nome</Label>
                <Input value={form.nome} onChange={(e) => setField('nome', e.target.value)} required />
              </div>
              <div className="space-y-1">
                <Label>Email</Label>
                <Input type="email" value={form.email} onChange={(e) => setField('email', e.target.value)} required />
              </div>
              <div className="space-y-1">
                <Label>CPF</Label>
                <Input value={form.cpf} onChange={(e) => setField('cpf', e.target.value)} placeholder="000.000.000-00" required />
              </div>
              <div className="space-y-1">
                <Label>Senha</Label>
                <Input type="password" value={form.senha} onChange={(e) => setField('senha', e.target.value)} placeholder={editingId ? '(manter atual)' : ''} />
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
              <div className="space-y-1">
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
              <div className="space-y-1">
                <Label>Progresso do Curso (%)</Label>
                <Input type="number" min="0" max="100" value={form.progressoCurso} onChange={(e) => setField('progressoCurso', e.target.value)} />
              </div>
              <div className="space-y-1 col-span-2">
                <Label>URL Foto de Perfil</Label>
                <Input value={form.fotoPerfil} onChange={(e) => setField('fotoPerfil', e.target.value)} placeholder="https://..." />
              </div>
            </div>

            <Separator />

            {/* ─── Matérias ─── */}
            <div className="space-y-2">
              <p className="text-sm font-medium">Adicionar Matéria</p>
              <div className="grid grid-cols-3 gap-2">
                <div className="col-span-3 space-y-1">
                  <Label className="text-xs">Disciplina</Label>
                  <Select value={materiaInput.materiaId} onValueChange={(v) => setMateriaField('materiaId', v)}>
                    <SelectTrigger><SelectValue placeholder="Selecione uma disciplina" /></SelectTrigger>
                    <SelectContent>
                      {subjects.map((s) => (
                        <SelectItem key={s._id} value={s._id}>{s.nome}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                {(['p1', 'p2', 't', 'p3'] as const).map((f) => (
                  <div key={f} className="space-y-1">
                    <Label className="text-xs">{f.toUpperCase()}</Label>
                    <Input type="number" min="0" max="10" step="0.1" value={materiaInput[f]}
                      onChange={(e) => setMateriaField(f, e.target.value)} placeholder="0" />
                  </div>
                ))}
                <div className="space-y-1">
                  <Label className="text-xs">Aulas Totais</Label>
                  <Input type="number" min="0" value={materiaInput.aulasTotais}
                    onChange={(e) => setMateriaField('aulasTotais', e.target.value)} placeholder="0" />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">Faltas</Label>
                  <Input type="number" min="0" value={materiaInput.faltas}
                    onChange={(e) => setMateriaField('faltas', e.target.value)} placeholder="0" />
                </div>
              </div>
              <Button type="button" variant="outline" size="sm" onClick={addMateria}>
                + Adicionar Matéria
              </Button>

              {tempMaterias.length > 0 && (
                <ul className="space-y-1 text-sm">
                  {tempMaterias.map((m, i) => (
                    <li key={m.materia} className="flex items-center justify-between rounded border px-2 py-1">
                      <span>
                        <strong>{m.materiaName}</strong>{' '}
                        <span className="text-muted-foreground text-xs">
                          P1={m.notas.P1} P2={m.notas.P2} T={m.notas.T} P3={m.notas.P3} |{' '}
                          {m.presenca.aulasTotais - m.presenca.faltas}/{m.presenca.aulasTotais} aulas
                        </span>
                      </span>
                      <Button type="button" variant="ghost" size="sm" className="h-6 text-xs text-red-500"
                        onClick={() => removeMateria(i)}>
                        Remover
                      </Button>
                    </li>
                  ))}
                </ul>
              )}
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
                      <td className="px-3 py-2">{u.nome}</td>
                      <td className="px-3 py-2">{u.ra}</td>
                      <td className="px-3 py-2">{u.email}</td>
                      <td className="px-3 py-2">{cursoNome(u) ?? '-'}</td>
                      <td className="px-3 py-2">{u.role}</td>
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
                          <Button variant="outline" size="sm" className="h-6 text-xs text-red-500"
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
            <div className="rounded border p-4 space-y-2 text-sm">
              <div className="flex items-center justify-between">
                <p className="font-semibold">Detalhes: {detailsUser.nome}</p>
                <Button variant="ghost" size="sm" className="h-6 text-xs" onClick={() => setDetailsUser(null)}>✕</Button>
              </div>
              <Separator />
              <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-xs">
                {([
                  ['RA', detailsUser.ra],
                  ['CPF', detailsUser.cpf],
                  ['Email', detailsUser.email],
                  ['Role', detailsUser.role],
                  ['Curso', cursoNome(detailsUser)],
                  ['Progresso', `${detailsUser.progressoCurso ?? 0}%`],
                ] as [string, string][]).map(([k, v]) => (
                  <div key={k}><span className="font-medium">{k}:</span> {v}</div>
                ))}
              </div>
              {detailsUser.materias && detailsUser.materias.length > 0 && (
                <>
                  <Separator />
                  <p className="font-medium text-xs">Matérias Matriculadas</p>
                  <table className="w-full text-xs">
                    <thead><tr className="text-left">
                      {['Disciplina', 'P1', 'P2', 'T', 'P3', 'Presença'].map((h) => (
                        <th key={h} className="pr-3 py-1 font-medium">{h}</th>
                      ))}
                    </tr></thead>
                    <tbody>
                      {detailsUser.materias.map((m, i) => {
                        const pres = m.presenca;
                        return (
                          <tr key={i} className="border-t">
                            <td className="pr-3 py-1">{m.materiaName || (m.materia as unknown as { nome?: string })?.nome || m.materia}</td>
                            <td className="pr-3 py-1">{m.notas.P1}</td>
                            <td className="pr-3 py-1">{m.notas.P2}</td>
                            <td className="pr-3 py-1">{m.notas.T}</td>
                            <td className="pr-3 py-1">{m.notas.P3}</td>
                            <td className="pr-3 py-1">{pres.aulasTotais - pres.faltas}/{pres.aulasTotais}</td>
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

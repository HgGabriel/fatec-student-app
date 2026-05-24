import { useState, useEffect, type FormEvent } from 'react';
import { apiFetch } from '@/lib/api';
import { generateRandomCourse } from '@/lib/dataGenerator';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Separator } from '@/components/ui/separator';
import { ResponsePanel } from '@/components/ResponsePanel';
import { DebugConsole } from '@/components/DebugConsole';
import { Pagination, type PaginationMeta } from '@/components/Pagination';

interface Subject { _id: string; nome: string; codigo: string }
interface CourseRecord {
  _id: string;
  nome: string;
  codigo: string;
  descricao: string;
  duracao: number;
  coordenador: { nome: string; email: string };
  materias: Subject[];
}

const emptyForm = {
  nome: '',
  codigo: '',
  descricao: '',
  duracao: '4',
};

interface ProfessorRecord {
  _id: string;
  nome: string;
  email: string;
}

export function Courses() {
  const [form, setForm] = useState(emptyForm);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [selectedMaterias, setSelectedMaterias] = useState<string[]>([]);
  const [professors, setProfessors] = useState<ProfessorRecord[]>([]);
  const [selectedCoordenadorId, setSelectedCoordenadorId] = useState<string>('');

  const [createData, setCreateData] = useState<unknown>();
  const [createError, setCreateError] = useState<string | null>(null);
  const [createLoading, setCreateLoading] = useState(false);

  const [listData, setListData] = useState<unknown>();
  const [listError, setListError] = useState<string | null>(null);
  const [listLoading, setListLoading] = useState(false);
  const [courses, setCourses] = useState<CourseRecord[]>([]);
  const [detailsCourse, setDetailsCourse] = useState<CourseRecord | null>(null);
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState<PaginationMeta | null>(null);
  const LIMIT = 20;

  useEffect(() => {
    apiFetch('/subjects', 'GET', undefined, true)
      .then((r) => setSubjects((r as { data?: Subject[] }).data ?? (r as Subject[]) ?? []))
      .catch(() => {});
    loadProfessors();
  }, []);

  async function loadProfessors() {
    try {
      const r = await apiFetch('/professors', 'GET', undefined, true);
      const list = (r as { data?: ProfessorRecord[] }).data ?? (r as ProfessorRecord[]) ?? [];
      setProfessors(list);
    } catch {
      /* silently fail */
    }
  }

  function setField(key: keyof typeof emptyForm, value: string) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  function handleAddMateria(subjectId: string) {
    if (!subjectId || selectedMaterias.includes(subjectId)) return;
    setSelectedMaterias((prev) => [...prev, subjectId]);
  }

  function handleRemoveMateria(subjectId: string) {
    setSelectedMaterias((prev) => prev.filter((id) => id !== subjectId));
  }

  async function handleGenerateRandom() {
    const random = generateRandomCourse();
    setForm({
      nome: random.nome,
      codigo: random.codigo,
      descricao: random.descricao,
      duracao: String(random.duracao),
    });
    setSelectedMaterias([]);
    setSelectedCoordenadorId(professors[0]?._id ?? '');
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setCreateLoading(true);
    setCreateData(undefined);
    setCreateError(null);

    console.log('[API] Criando curso...');

    const payload = {
      nome: form.nome,
      codigo: form.codigo,
      descricao: form.descricao,
      duracao: parseInt(form.duracao, 10),
      // coordenador é opcional — só inclui se selecionado
      ...(selectedCoordenadorId && { coordenador: selectedCoordenadorId }),
      materias: selectedMaterias,
    };

    try {
      const result = await apiFetch('/courses', 'POST', payload, true);
      setCreateData(result);
      resetForm();
      await loadProfessors();
    } catch (err) {
      setCreateError(err instanceof Error ? err.message : 'Erro desconhecido');
    } finally {
      setCreateLoading(false);
    }
  }

  function resetForm() {
    setForm(emptyForm);
    setSelectedMaterias([]);
    setSelectedCoordenadorId('');
  }

  async function fetchCourses(targetPage = page) {
    setListLoading(true);
    setListData(undefined);
    setListError(null);
    setDetailsCourse(null);
    try {
      const result = await apiFetch(
        `/courses?page=${targetPage}&limit=${LIMIT}`,
        'GET',
        undefined,
        true,
      );
      const envelope = result as { data?: CourseRecord[]; pagination?: PaginationMeta };
      const list = envelope.data ?? (result as CourseRecord[]) ?? [];
      setCourses(list);
      setPagination(envelope.pagination ?? null);
      setPage(targetPage);
      setListData(result);
    } catch (err) {
      setListError(err instanceof Error ? err.message : 'Erro ao listar');
    } finally {
      setListLoading(false);
    }
  }

  return (
    <div className="max-w-3xl space-y-4">
      <h2 className="text-lg font-semibold">Cursos</h2>

      <Tabs defaultValue="criar">
        <TabsList>
          <TabsTrigger value="criar">Criar Curso</TabsTrigger>
          <TabsTrigger value="listar">Listar Cursos</TabsTrigger>
        </TabsList>

        {/* ─── Tab: Criar ─── */}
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
                <Label>Código</Label>
                <Input value={form.codigo} onChange={(e) => setField('codigo', e.target.value)} required />
              </div>
              <div className="col-span-2 space-y-1">
                <Label>Descrição</Label>
                <Input value={form.descricao} onChange={(e) => setField('descricao', e.target.value)} />
              </div>
              <div className="space-y-1">
                <Label>Duração (semestres)</Label>
                <Input type="number" min="1" value={form.duracao} onChange={(e) => setField('duracao', e.target.value)} required />
              </div>
              <div className="col-span-2 space-y-1">
                <Label>Selecionar Coordenador (opcional)</Label>
                <Select
                  value={selectedCoordenadorId}
                  onValueChange={(val) => setSelectedCoordenadorId(val)}
                >
                  <SelectTrigger>
                    <SelectValue placeholder={
                      professors.length === 0
                        ? 'Nenhum professor cadastrado — crie em "Users"'
                        : 'Selecione um coordenador (opcional)'
                    } />
                  </SelectTrigger>
                  <SelectContent>
                    {professors.map((p) => (
                      <SelectItem key={p._id} value={p._id}>
                        {p.nome} ({p.email})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {professors.length === 0 && (
                  <p className="text-xs text-muted-foreground">
                    Cadastre um usuário com <code>role=&quot;professor&quot;</code> na aba <strong>Users</strong> primeiro.
                  </p>
                )}
              </div>
            </div>

            <Separator />

            {/* ─── Matérias ─── */}
            <div className="space-y-2">
              <p className="text-sm font-medium">Adicionar Disciplinas</p>
              <div className="space-y-1">
                <Label className="text-xs">Disciplina</Label>
                <Select onValueChange={handleAddMateria}>
                  <SelectTrigger>
                    <SelectValue placeholder="Selecione uma disciplina" />
                  </SelectTrigger>
                  <SelectContent>
                    {subjects.map((s) => (
                      <SelectItem key={s._id} value={s._id}>
                        {s.nome} ({s.codigo})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {selectedMaterias.length > 0 && (
                <ul className="space-y-1 text-sm">
                  {selectedMaterias.map((id) => {
                    const subject = subjects.find((s) => s._id === id);
                    return (
                      <li key={id} className="flex items-center justify-between rounded border px-2 py-1">
                        <span>
                          <strong>{subject?.nome}</strong>
                          <span className="text-muted-foreground text-xs ml-1">({subject?.codigo})</span>
                        </span>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          className="h-6 text-xs text-red-500"
                          onClick={() => handleRemoveMateria(id)}
                        >
                          Remover
                        </Button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>

            <Separator />

            <div className="flex gap-2">
              <Button type="submit" disabled={createLoading} className="flex-1">
                {createLoading ? 'Criando...' : 'Criar Curso'}
              </Button>
              <Button type="button" variant="outline" onClick={resetForm}>
                Limpar
              </Button>
            </div>
          </form>

          <ResponsePanel data={createData} error={createError} loading={createLoading} />
          <DebugConsole />
        </TabsContent>

        {/* ─── Tab: Listar ─── */}
        <TabsContent value="listar" className="space-y-4 pt-2">
          <Button onClick={() => fetchCourses(1)} disabled={listLoading}>
            {listLoading ? 'Carregando...' : 'Listar Cursos'}
          </Button>

          <Pagination meta={pagination} loading={listLoading} onChange={fetchCourses} />

          {courses.length > 0 && !listError && (
            <div className="overflow-x-auto rounded border text-sm">
              <table className="w-full">
                <thead className="bg-muted text-xs uppercase">
                  <tr>
                    {['Nome', 'Código', 'Duração', 'Coordenador', 'Ações'].map((h) => (
                      <th key={h} className="px-3 py-2 text-left font-medium">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {courses.map((c) => (
                    <tr key={c._id} className="border-t hover:bg-muted/40">
                      <td className="px-3 py-2">{c.nome}</td>
                      <td className="px-3 py-2">{c.codigo}</td>
                      <td className="px-3 py-2">{c.duracao} sem.</td>
                      <td className="px-3 py-2">{c.coordenador?.nome ?? '-'}</td>
                      <td className="px-3 py-2">
                        <div className="flex gap-1">
                          <Button
                            variant="outline"
                            size="sm"
                            className="h-6 text-xs"
                            onClick={() => setDetailsCourse(c)}
                          >
                            Detalhes
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {detailsCourse && (
            <div className="rounded border p-4 space-y-2 text-sm">
              <div className="flex items-center justify-between">
                <p className="font-semibold">Detalhes: {detailsCourse.nome}</p>
                <Button variant="ghost" size="sm" className="h-6 text-xs" onClick={() => setDetailsCourse(null)}>
                  ✕
                </Button>
              </div>
              <Separator />
              <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-xs">
                {(
                  [
                    ['Código', detailsCourse.codigo],
                    ['Descrição', detailsCourse.descricao],
                    ['Duração', `${detailsCourse.duracao} semestres`],
                    ['Coordenador', detailsCourse.coordenador?.nome ?? '-'],
                    ['Email', detailsCourse.coordenador?.email ?? '-'],
                  ] as [string, string][]
                ).map(([k, v]) => (
                  <div key={k}>
                    <span className="font-medium">{k}:</span> {v}
                  </div>
                ))}
              </div>

              {detailsCourse.materias && detailsCourse.materias.length > 0 && (
                <>
                  <Separator />
                  <p className="font-medium text-xs">Disciplinas Associadas</p>
                  <ul className="space-y-1 text-xs">
                    {detailsCourse.materias.map((m) => (
                      <li key={m._id} className="rounded border px-2 py-1">
                        <strong>{m.nome}</strong>
                        <span className="text-muted-foreground ml-1">({m.codigo})</span>
                      </li>
                    ))}
                  </ul>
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

import { useState, useEffect, type FormEvent } from 'react';
import { apiFetch } from '@/lib/api';
import { generateRandomSubject } from '@/lib/dataGenerator';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Separator } from '@/components/ui/separator';
import { ResponsePanel } from '@/components/ResponsePanel';
import { DebugConsole } from '@/components/DebugConsole';
import { Pagination, type PaginationMeta } from '@/components/Pagination';

interface SubjectRecord {
  _id: string;
  nome: string;
  codigo: string;
  descricao: string;
  cargaHoraria: number;
  professor: { nome: string; email: string };
  semestre: number;
  preRequisitos: SubjectRecord[] | string[];
}

const emptyForm = {
  nome: '',
  codigo: '',
  descricao: '',
  cargaHoraria: '60',
  semestre: '1',
};

interface ProfessorRecord {
  _id: string;
  nome: string;
  email: string;
}

export function Subjects() {
  const [form, setForm] = useState(emptyForm);
  const [subjects, setSubjects] = useState<SubjectRecord[]>([]);
  const [selectedPreRequisitos, setSelectedPreRequisitos] = useState<string[]>([]);
  const [professors, setProfessors] = useState<ProfessorRecord[]>([]);
  const [selectedProfessorId, setSelectedProfessorId] = useState<string>('');

  const [createData, setCreateData] = useState<unknown>();
  const [createError, setCreateError] = useState<string | null>(null);
  const [createLoading, setCreateLoading] = useState(false);

  const [listData, setListData] = useState<unknown>();
  const [listError, setListError] = useState<string | null>(null);
  const [listLoading, setListLoading] = useState(false);
  const [subjectsList, setSubjectsList] = useState<SubjectRecord[]>([]);
  const [detailsSubject, setDetailsSubject] = useState<SubjectRecord | null>(null);
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState<PaginationMeta | null>(null);
  const LIMIT = 20;

  useEffect(() => {
    loadSubjects();
    loadProfessors();
  }, []);

  async function loadSubjects() {
    try {
      const r = await apiFetch('/subjects', 'GET', undefined, true);
      const list = (r as { data?: SubjectRecord[] }).data ?? (r as SubjectRecord[]) ?? [];
      setSubjects(list);
    } catch {
      /* silently fail */
    }
  }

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

  function handleAddPreRequisito(subjectId: string) {
    if (!subjectId || selectedPreRequisitos.includes(subjectId)) return;
    setSelectedPreRequisitos((prev) => [...prev, subjectId]);
  }

  function handleRemovePreRequisito(subjectId: string) {
    setSelectedPreRequisitos((prev) => prev.filter((id) => id !== subjectId));
  }

  async function handleGenerateRandom() {
    const random = generateRandomSubject();
    setForm({
      nome: random.nome,
      codigo: random.codigo,
      descricao: random.descricao,
      cargaHoraria: String(random.cargaHoraria),
      semestre: String(random.semestre),
    });
    setSelectedPreRequisitos([]);
    // Seleciona o primeiro professor disponível (se existir) — usuário pode trocar
    setSelectedProfessorId(professors[0]?._id ?? '');
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setCreateLoading(true);
    setCreateData(undefined);
    setCreateError(null);

    console.log('[API] Criando disciplina...');

    if (!selectedProfessorId) {
      setCreateError('Selecione um professor cadastrado. Cadastre-o em "Users" se necessário.');
      setCreateLoading(false);
      return;
    }

    const payload = {
      nome: form.nome,
      codigo: form.codigo,
      descricao: form.descricao,
      cargaHoraria: parseInt(form.cargaHoraria, 10),
      professor: selectedProfessorId,
      semestre: parseInt(form.semestre, 10),
      preRequisitos: selectedPreRequisitos,
    };

    try {
      const result = await apiFetch('/subjects', 'POST', payload, true);
      setCreateData(result);
      resetForm();
      await Promise.all([loadSubjects(), loadProfessors()]);
    } catch (err) {
      setCreateError(err instanceof Error ? err.message : 'Erro desconhecido');
    } finally {
      setCreateLoading(false);
    }
  }

  function resetForm() {
    setForm(emptyForm);
    setSelectedPreRequisitos([]);
    setSelectedProfessorId('');
  }

  async function fetchSubjects(targetPage = page) {
    setListLoading(true);
    setListData(undefined);
    setListError(null);
    setDetailsSubject(null);
    try {
      const result = await apiFetch(
        `/subjects?page=${targetPage}&limit=${LIMIT}`,
        'GET',
        undefined,
        true,
      );
      const envelope = result as { data?: SubjectRecord[]; pagination?: PaginationMeta };
      const list = envelope.data ?? (result as SubjectRecord[]) ?? [];
      setSubjectsList(list);
      setPagination(envelope.pagination ?? null);
      setPage(targetPage);
      setListData(result);
    } catch (err) {
      setListError(err instanceof Error ? err.message : 'Erro ao listar');
    } finally {
      setListLoading(false);
    }
  }

  const getPreRequisitosDisplay = (preReqs: SubjectRecord[] | string[] | undefined) => {
    if (!preReqs || preReqs.length === 0) return 'Nenhum';
    if (typeof preReqs[0] === 'object') {
      return (preReqs as SubjectRecord[]).map((pr) => pr.nome || pr.codigo).join(', ');
    }
    return `${preReqs.length} disciplina(s)`;
  };

  return (
    <div className="max-w-3xl space-y-4">
      <h2 className="text-lg font-semibold">Disciplinas</h2>

      <Tabs defaultValue="criar">
        <TabsList>
          <TabsTrigger value="criar">Criar Disciplina</TabsTrigger>
          <TabsTrigger value="listar">Listar Disciplinas</TabsTrigger>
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
                <Label>Carga Horária</Label>
                <Input type="number" min="1" value={form.cargaHoraria} onChange={(e) => setField('cargaHoraria', e.target.value)} required />
              </div>
              <div className="space-y-1">
                <Label>Semestre</Label>
                <Input type="number" min="1" max="8" value={form.semestre} onChange={(e) => setField('semestre', e.target.value)} required />
              </div>
              <div className="col-span-2 space-y-1">
                <Label>Selecionar Professor</Label>
                <Select
                  value={selectedProfessorId}
                  onValueChange={(val) => setSelectedProfessorId(val)}
                >
                  <SelectTrigger>
                    <SelectValue placeholder={
                      professors.length === 0
                        ? 'Nenhum professor cadastrado — crie em "Users"'
                        : 'Selecione um professor cadastrado'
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

            {/* ─── Pré-requisitos ─── */}
            <div className="space-y-2">
              <p className="text-sm font-medium">Adicionar Pré-requisitos</p>
              <div className="space-y-1">
                <Label className="text-xs">Disciplina</Label>
                <Select onValueChange={handleAddPreRequisito}>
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

              {selectedPreRequisitos.length > 0 && (
                <ul className="space-y-1 text-sm">
                  {selectedPreRequisitos.map((id) => {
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
                          onClick={() => handleRemovePreRequisito(id)}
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
                {createLoading ? 'Criando...' : 'Criar Disciplina'}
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
          <Button onClick={() => fetchSubjects(1)} disabled={listLoading}>
            {listLoading ? 'Carregando...' : 'Listar Disciplinas'}
          </Button>

          <Pagination meta={pagination} loading={listLoading} onChange={fetchSubjects} />

          {subjectsList.length > 0 && !listError && (
            <div className="overflow-x-auto rounded border text-sm">
              <table className="w-full">
                <thead className="bg-muted text-xs uppercase">
                  <tr>
                    {['Código', 'Nome', 'Professor', 'Semestre', 'Carga Horária', 'Pré-requisitos', 'Ações'].map((h) => (
                      <th key={h} className="px-3 py-2 text-left font-medium">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {subjectsList.map((s) => (
                    <tr key={s._id} className="border-t hover:bg-muted/40">
                      <td className="px-3 py-2">{s.codigo}</td>
                      <td className="px-3 py-2">{s.nome}</td>
                      <td className="px-3 py-2 text-xs">
                        {s.professor?.nome && <div>{s.professor.nome}</div>}
                        {s.professor?.email && <div className="text-muted-foreground">{s.professor.email}</div>}
                      </td>
                      <td className="px-3 py-2">{s.semestre}º</td>
                      <td className="px-3 py-2">{s.cargaHoraria}h</td>
                      <td className="px-3 py-2 text-xs">{getPreRequisitosDisplay(s.preRequisitos)}</td>
                      <td className="px-3 py-2">
                        <div className="flex gap-1">
                          <Button
                            variant="outline"
                            size="sm"
                            className="h-6 text-xs"
                            onClick={() => setDetailsSubject(s)}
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

          {detailsSubject && (
            <div className="rounded border p-4 space-y-2 text-sm">
              <div className="flex items-center justify-between">
                <p className="font-semibold">Detalhes: {detailsSubject.nome}</p>
                <Button variant="ghost" size="sm" className="h-6 text-xs" onClick={() => setDetailsSubject(null)}>
                  ✕
                </Button>
              </div>
              <Separator />
              <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-xs">
                {(
                  [
                    ['Código', detailsSubject.codigo],
                    ['Descrição', detailsSubject.descricao],
                    ['Carga Horária', `${detailsSubject.cargaHoraria}h`],
                    ['Semestre', `${detailsSubject.semestre}º`],
                    ['Professor', detailsSubject.professor?.nome ?? '-'],
                    ['Email', detailsSubject.professor?.email ?? '-'],
                    ['Pré-requisitos', getPreRequisitosDisplay(detailsSubject.preRequisitos)],
                  ] as [string, string][]
                ).map(([k, v]) => (
                  <div key={k}>
                    <span className="font-medium">{k}:</span> {v}
                  </div>
                ))}
              </div>
            </div>
          )}

          <ResponsePanel data={listData} error={listError} loading={listLoading} />
          <DebugConsole />
        </TabsContent>
      </Tabs>
    </div>
  );
}

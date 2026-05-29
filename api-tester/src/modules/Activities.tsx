import { useState, useEffect, type FormEvent } from 'react';
import { apiFetch } from '@/lib/api';
import { generateRandomActivity } from '@/lib/dataGenerator';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Textarea } from '@/components/ui/textarea';
import { Separator } from '@/components/ui/separator';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { ResponsePanel } from '@/components/ResponsePanel';
import { DebugConsole } from '@/components/DebugConsole';

interface Subject { _id: string; nome: string; codigo: string }
interface ActivityRecord {
  id: string;
  title: string;
  type: 'exam' | 'assignment' | 'presentation';
  date: string;
  subject: string;
  description?: string;
}

const emptyForm = {
  title: '',
  type: 'exam',
  date: '',
  subject: '',
  description: '',
};

type ActivityForm = typeof emptyForm;

const activityTypeLabels: Record<string, string> = {
  exam: 'Prova',
  assignment: 'Trabalho',
  presentation: 'Apresentação',
};

export function Activities() {
  const [form, setForm] = useState<ActivityForm>(emptyForm);
  const [subjects, setSubjects] = useState<Subject[]>([]);

  const [createData, setCreateData] = useState<unknown>();
  const [createError, setCreateError] = useState<string | null>(null);
  const [createLoading, setCreateLoading] = useState(false);

  const [listData, setListData] = useState<unknown>();
  const [listError, setListError] = useState<string | null>(null);
  const [listLoading, setListLoading] = useState(false);
  const [activities, setActivities] = useState<ActivityRecord[]>([]);
  const [detailsActivity, setDetailsActivity] = useState<ActivityRecord | null>(null);

  const [editingId, setEditingId] = useState<string | null>(null);

  useEffect(() => {
    apiFetch('/subjects', 'GET', undefined, true)
      .then((r) => setSubjects((r as { data?: Subject[] }).data ?? (r as Subject[]) ?? []))
      .catch(() => {});
  }, []);

  function setField(key: keyof ActivityForm, value: string) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  async function handleGenerateRandom() {
    const randomSubjectId = subjects.length > 0 ? subjects[Math.floor(Math.random() * subjects.length)]._id : '';
    const random = generateRandomActivity(randomSubjectId);
    setForm({
      title: random.title,
      type: random.type,
      date: random.date,
      subject: randomSubjectId,
      description: random.description || '',
    });
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setCreateLoading(true);
    setCreateError(null);

    try {
      const payload = {
        title: form.title,
        type: form.type,
        date: form.date,
        subject: form.subject,
        description: form.description || undefined,
      };

      const endpoint = editingId ? `/activities/${editingId}` : '/activities';
      const method = editingId ? 'PUT' : 'POST';

      const result = await apiFetch(endpoint, method, payload, true);
      setCreateData(result as unknown);
      setCreateError(null);
      setForm(emptyForm);
      setEditingId(null);

      // Reload list
      handleListActivities();
    } catch (err: unknown) {
      setCreateError(err instanceof Error ? err.message : String(err));
    } finally {
      setCreateLoading(false);
    }
  }

  async function handleListActivities() {
    setListLoading(true);
    setListError(null);

    try {
      const result = await apiFetch('/activities', 'GET', undefined, true);
      const data = Array.isArray(result) ? result : (result as { data?: ActivityRecord[] }).data ?? [];
      setActivities(data);
      setListData(result);
    } catch (err: unknown) {
      setListError(err instanceof Error ? err.message : String(err));
    } finally {
      setListLoading(false);
    }
  }

  async function handleEditActivity(activity: ActivityRecord) {
    setEditingId(activity.id);
    setForm({
      title: activity.title,
      type: activity.type,
      date: activity.date,
      subject: activity.subject,
      description: activity.description || '',
    });
  }

  async function handleDeleteActivity(activityId: string) {
    if (!confirm('Tem certeza que deseja deletar esta atividade?')) return;

    try {
      await apiFetch(`/activities/${activityId}`, 'DELETE', undefined, true);
      handleListActivities();
    } catch (err: unknown) {
      setListError(err instanceof Error ? err.message : String(err));
    }
  }

  function handleCancelEdit() {
    setEditingId(null);
    setForm(emptyForm);
  }

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold">Atividades</h2>

      <Tabs defaultValue="create" className="space-y-4">
        <TabsList>
          <TabsTrigger value="create">{editingId ? 'Editar' : 'Criar'}</TabsTrigger>
          <TabsTrigger value="list">Listar</TabsTrigger>
        </TabsList>

        <TabsContent value="create" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>{editingId ? 'Editar Atividade' : 'Criar Nova Atividade'}</CardTitle>
              <p className="text-sm text-muted-foreground">
                Logado como <strong>professor/admin</strong>, a atividade é <strong>da turma</strong>:
                aparece para todos os alunos matriculados na disciplina selecionada. Logado como{' '}
                <strong>aluno</strong>, a atividade é pessoal (só você a vê).
              </p>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <Label htmlFor="title">Título *</Label>
                  <Input
                    id="title"
                    value={form.title}
                    onChange={(e) => setField('title', e.target.value)}
                    required
                  />
                </div>

                <div>
                  <Label htmlFor="type">Tipo *</Label>
                  <Select value={form.type} onValueChange={(val) => setField('type', val)}>
                    <SelectTrigger id="type">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="exam">Prova</SelectItem>
                      <SelectItem value="assignment">Trabalho</SelectItem>
                      <SelectItem value="presentation">Apresentação</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label htmlFor="date">Data *</Label>
                  <Input
                    id="date"
                    type="date"
                    value={form.date}
                    onChange={(e) => setField('date', e.target.value)}
                    required
                  />
                </div>

                <div>
                  <Label htmlFor="subject">Disciplina *</Label>
                  <Select value={form.subject} onValueChange={(val) => setField('subject', val)}>
                    <SelectTrigger id="subject">
                      <SelectValue placeholder="Selecione uma disciplina" />
                    </SelectTrigger>
                    <SelectContent>
                      {subjects.map((s) => (
                        <SelectItem key={s._id} value={s._id}>
                          {s.nome}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label htmlFor="description">Descrição</Label>
                  <Textarea
                    id="description"
                    value={form.description}
                    onChange={(e) => setField('description', e.target.value)}
                    placeholder="Descrição opcional"
                    rows={3}
                  />
                </div>

                <div className="flex gap-2">
                  <Button type="submit" disabled={createLoading}>
                    {createLoading ? 'Enviando...' : editingId ? 'Atualizar' : 'Criar'}
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={handleGenerateRandom}
                  >
                    Gerar Aleatório
                  </Button>
                  {editingId && (
                    <Button
                      type="button"
                      variant="ghost"
                      onClick={handleCancelEdit}
                    >
                      Cancelar Edição
                    </Button>
                  )}
                </div>
              </form>
            </CardContent>
          </Card>

          <ResponsePanel data={createData} error={createError} loading={createLoading} />
        </TabsContent>

        <TabsContent value="list" className="space-y-4">
          <div className="flex gap-2">
            <Button onClick={handleListActivities} disabled={listLoading}>
              {listLoading ? 'Carregando...' : 'Listar Atividades'}
            </Button>
          </div>

          <ResponsePanel data={listData} error={listError} loading={listLoading} />

          {activities.length > 0 && (
            <div className="space-y-4">
              <div className="grid gap-4">
                {activities.map((activity) => (
                  <Card
                    key={activity.id}
                    className="cursor-pointer hover:bg-slate-50"
                    onClick={() => setDetailsActivity(activity)}
                  >
                    <CardHeader>
                      <div className="flex items-center justify-between">
                        <div className="flex-1">
                          <CardTitle className="text-lg">{activity.title}</CardTitle>
                          <p className="text-sm text-gray-600">{activity.subject}</p>
                        </div>
                        <Badge variant="outline">
                          {activityTypeLabels[activity.type]}
                        </Badge>
                      </div>
                    </CardHeader>
                    <CardContent className="space-y-2">
                      <p className="text-sm">
                        <strong>Data:</strong> {activity.date}
                      </p>
                      {activity.description && (
                        <p className="text-sm">
                          <strong>Descrição:</strong> {activity.description}
                        </p>
                      )}
                      <div className="flex gap-2 pt-2">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleEditActivity(activity);
                          }}
                        >
                          Editar
                        </Button>
                        <Button
                          size="sm"
                          variant="destructive"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleDeleteActivity(activity.id);
                          }}
                        >
                          Deletar
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>

              <Separator />

              {detailsActivity && (
                <Card>
                  <CardHeader>
                    <CardTitle>Detalhes</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <pre className="whitespace-pre-wrap break-words bg-gray-100 p-3 rounded text-sm max-h-96 overflow-auto">
                      {JSON.stringify(detailsActivity, null, 2)}
                    </pre>
                  </CardContent>
                </Card>
              )}
            </div>
          )}

          {activities.length === 0 && listData !== undefined && listData !== null && (
            <p className="text-gray-600">Nenhuma atividade encontrada.</p>
          )}
        </TabsContent>
      </Tabs>

      <DebugConsole />
    </div>
  );
}

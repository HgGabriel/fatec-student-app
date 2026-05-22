import { useState } from 'react';
import { apiFetch } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { ResponsePanel } from '@/components/ResponsePanel';
import { DebugConsole } from '@/components/DebugConsole';

interface StudentAggregates {
  averageGrade?: number | null;
  attendanceRate?: number | null;
  totalAbsences?: number | null;
}

export function Student() {
  const [data, setData] = useState<unknown>();
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [aggregates, setAggregates] = useState<StudentAggregates | null>(null);

  async function handleFetch() {
    setLoading(true);
    setError(null);
    setData(undefined);
    setAggregates(null);
    console.log('[API] Buscando dados do estudante autenticado...');
    try {
      const result = await apiFetch('/student', 'GET', undefined, true);
      setData(result);
      const r = result as Record<string, unknown>;
      setAggregates({
        averageGrade: r.averageGrade as number | null | undefined,
        attendanceRate: r.attendanceRate as number | null | undefined,
        totalAbsences: r.totalAbsences as number | null | undefined,
      });
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setLoading(false);
    }
  }

  function formatPct(v: number | null | undefined) {
    if (v == null) return '—';
    return `${(v * 100).toFixed(1)}%`;
  }

  function formatGrade(v: number | null | undefined) {
    if (v == null) return '—';
    return v.toFixed(2);
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold">Student — Dados do Usuário Autenticado</h2>
        <Badge variant="outline">Requer Auth</Badge>
      </div>
      <Separator />

      <Card>
        <CardHeader>
          <CardTitle className="text-base">GET /api/student</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <p className="text-sm text-muted-foreground">
            Retorna perfil completo com agregados calculados pelo backend.
          </p>
          <Button onClick={handleFetch} disabled={loading}>
            {loading ? 'Carregando...' : 'Buscar Dados'}
          </Button>
        </CardContent>
      </Card>

      {aggregates && (
        <div className="grid grid-cols-3 gap-3">
          <Card>
            <CardContent className="pt-4 text-center">
              <div className="text-2xl font-bold text-primary">
                {formatGrade(aggregates.averageGrade)}
              </div>
              <div className="text-xs text-muted-foreground mt-1">Média Geral</div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-4 text-center">
              <div className="text-2xl font-bold text-primary">
                {formatPct(aggregates.attendanceRate)}
              </div>
              <div className="text-xs text-muted-foreground mt-1">Frequência</div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-4 text-center">
              <div className="text-2xl font-bold text-primary">
                {aggregates.totalAbsences ?? '—'}
              </div>
              <div className="text-xs text-muted-foreground mt-1">Total de Faltas</div>
            </CardContent>
          </Card>
        </div>
      )}

      <ResponsePanel data={data} error={error} />
      <DebugConsole />
    </div>
  );
}

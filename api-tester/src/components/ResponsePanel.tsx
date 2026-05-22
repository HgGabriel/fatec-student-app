interface ResponsePanelProps {
  data?: unknown;
  error?: string | null;
  loading?: boolean;
}

export function ResponsePanel({ data, error, loading }: ResponsePanelProps) {
  if (loading) {
    return (
      <div className="mt-4 rounded-md border border-border bg-muted p-4">
        <p className="text-sm text-muted-foreground">Carregando...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="mt-4 rounded-md border border-red-300 bg-red-50 p-4">
        <p className="text-sm font-medium text-red-700">Erro: {error}</p>
      </div>
    );
  }

  if (data === undefined || data === null) return null;

  return (
    <div className="mt-4 rounded-md border border-green-300 bg-green-50 p-4">
      <pre className="text-xs text-green-900 overflow-auto max-h-96 whitespace-pre-wrap break-all">
        {JSON.stringify(data, null, 2)}
      </pre>
    </div>
  );
}

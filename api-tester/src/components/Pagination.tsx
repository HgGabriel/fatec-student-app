import { Button } from '@/components/ui/button';

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

interface Props {
  meta: PaginationMeta | null;
  loading?: boolean;
  onChange: (page: number) => void;
}

export function Pagination({ meta, loading, onChange }: Props) {
  if (!meta || meta.totalPages <= 1) return null;

  const { page, limit, total, totalPages } = meta;
  const start = (page - 1) * limit + 1;
  const end = Math.min(page * limit, total);

  return (
    <div className="flex items-center justify-between text-xs text-muted-foreground">
      <span>
        Exibindo {start}–{end} de {total}
      </span>
      <div className="flex items-center gap-1">
        <Button
          variant="outline"
          size="sm"
          className="h-7"
          disabled={loading || page <= 1}
          onClick={() => onChange(page - 1)}
        >
          ← Anterior
        </Button>
        <span className="px-2">
          Página {page} / {totalPages}
        </span>
        <Button
          variant="outline"
          size="sm"
          className="h-7"
          disabled={loading || page >= totalPages}
          onClick={() => onChange(page + 1)}
        >
          Próxima →
        </Button>
      </div>
    </div>
  );
}

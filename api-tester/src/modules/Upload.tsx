import { useState, useRef, type ChangeEvent } from 'react';
import { getToken } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { ResponsePanel } from '@/components/ResponsePanel';
import { DebugConsole } from '@/components/DebugConsole';

const BASE_URL = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:3000/api';

export function Upload() {
  const [file, setFile] = useState<File | null>(null);
  const [localPreview, setLocalPreview] = useState<string | null>(null);
  const [uploadedUrl, setUploadedUrl] = useState<string | null>(null);
  const [data, setData] = useState<unknown>();
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  function handleFileChange(e: ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0] ?? null;
    setFile(f);
    setUploadedUrl(null);
    setData(undefined);
    setError(null);
    if (f) {
      const url = URL.createObjectURL(f);
      setLocalPreview(url);
    } else {
      setLocalPreview(null);
    }
  }

  async function handleUpload() {
    if (!file) return;
    setLoading(true);
    setError(null);
    setData(undefined);
    setUploadedUrl(null);

    const token = getToken();
    console.log(`[API] POST ${BASE_URL}/upload/avatar`);
    if (token) {
      console.log(`[AUTH] Token adicionado (${token.substring(0, 20)}...)`);
    } else {
      console.warn('[AUTH] Requisição requer auth mas nenhum token encontrado');
    }

    const formData = new FormData();
    formData.append('avatar', file);

    try {
      const response = await fetch(`${BASE_URL}/upload/avatar`, {
        method: 'POST',
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        body: formData,
      });

      console.log(`[API] Status: ${response.status} ${response.statusText}`);
      const result = await response.json();

      if (!response.ok) {
        console.error(`[API] Erro ${response.status}:`, result);
        if (response.status === 401) {
          console.warn('[AUTH] Token inválido ou expirado — disparando authError');
          window.dispatchEvent(
            new CustomEvent('authError', {
              detail: { message: result.message ?? 'Sessão expirada', status: 401 },
            })
          );
        }
        throw new Error(result.message ?? 'Erro no upload.');
      }

      console.log('[API] Sucesso:', result);
      const r = result as Record<string, unknown>;
      const url = (r.url ?? r.avatarUrl ?? r.imageUrl ?? r.data) as string | undefined;
      if (url) setUploadedUrl(url);
      setData({ ...result, status: response.status });
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold">Upload — Avatar do Usuário</h2>
        <Badge variant="outline">Requer Auth</Badge>
      </div>
      <Separator />

      <Card>
        <CardHeader>
          <CardTitle className="text-base">POST /api/upload/avatar</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-sm text-muted-foreground">
            Envia imagem via <code>multipart/form-data</code> (campo <code>avatar</code>) para o Cloudflare R2.
          </p>

          <div className="flex items-center gap-3">
            <Button variant="outline" onClick={() => inputRef.current?.click()} disabled={loading}>
              Escolher Arquivo
            </Button>
            <span className="text-sm text-muted-foreground">
              {file ? file.name : 'Nenhum arquivo selecionado'}
            </span>
            <input
              ref={inputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={handleFileChange}
            />
          </div>

          {localPreview && (
            <div className="space-y-1">
              <p className="text-xs text-muted-foreground">Preview local:</p>
              <img
                src={localPreview}
                alt="preview local"
                className="h-32 w-32 rounded-md object-cover border"
              />
            </div>
          )}

          <Button onClick={handleUpload} disabled={!file || loading}>
            {loading ? 'Enviando...' : 'Fazer Upload'}
          </Button>
        </CardContent>
      </Card>

      {uploadedUrl && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base text-green-700">Avatar publicado</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <p className="text-xs font-mono break-all text-muted-foreground">{uploadedUrl}</p>
            <img
              src={uploadedUrl}
              alt="avatar publicado"
              className="h-32 w-32 rounded-full object-cover border"
            />
          </CardContent>
        </Card>
      )}

      <ResponsePanel data={data} error={error} />
      <DebugConsole />
    </div>
  );
}

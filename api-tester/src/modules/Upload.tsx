import { useState, useRef, type ChangeEvent } from 'react';
import { getToken } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { ResponsePanel } from '@/components/ResponsePanel';
import { DebugConsole } from '@/components/DebugConsole';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

const BASE_URL = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:3000/api';

export function Upload() {
  const [file, setFile] = useState<File | null>(null);
  const [localPreview, setLocalPreview] = useState<string | null>(null);
  const [uploadedUrl, setUploadedUrl] = useState<string | null>(null);
  const [data, setData] = useState<unknown>();
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [fieldName, setFieldName] = useState<string>('avatar'); // Padrão 'avatar' para demonstrar o problema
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
    console.log(`[API] === INICIANDO UPLOAD DE AVATAR ===`);
    console.log(`[API] POST ${BASE_URL}/upload/avatar`);
    console.log(`[API] Detalhes do Arquivo: name="${file.name}", size=${file.size} bytes, type="${file.type}"`);
    console.log(`[API] Parâmetro do FormData: key="${fieldName}"`);

    if (token) {
      console.log(`[AUTH] Token adicionado (${token.substring(0, 20)}...)`);
    } else {
      console.warn('[AUTH] Alerta: Nenhum token de autenticação encontrado');
    }

    const formData = new FormData();
    formData.append(fieldName, file);

    const headers: Record<string, string> = {};
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    console.log('[API] Cabeçalhos enviados:', headers);

    try {
      const response = await fetch(`${BASE_URL}/upload/avatar`, {
        method: 'POST',
        headers,
        body: formData,
      });

      console.log(`[API] Status da Resposta: ${response.status} ${response.statusText}`);
      
      // Capturar e exibir todos os cabeçalhos de resposta para diagnóstico
      const responseHeaders: Record<string, string> = {};
      response.headers.forEach((val, key) => {
        responseHeaders[key] = val;
      });
      console.log('[API] Cabeçalhos de resposta recebidos:', responseHeaders);

      // Ler resposta bruta como texto primeiro para evitar falha no JSON parser (ex: se o Render retornar HTML de erro 500)
      let bodyText = '';
      try {
        bodyText = await response.text();
        console.log(`[API] Corpo bruto da resposta (${bodyText.length} bytes):`, bodyText);
      } catch (readErr) {
        console.error('[API] Falha ao ler corpo da resposta:', readErr);
      }

      let result: any = null;
      const contentType = response.headers.get('content-type') || '';
      if (contentType.includes('application/json') && bodyText) {
        try {
          result = JSON.parse(bodyText);
          console.log('[API] Corpo JSON parseado com sucesso:', result);
        } catch (jsonErr) {
          console.error('[API] Falha ao parsear JSON da resposta:', jsonErr);
        }
      } else {
        console.warn(`[API] Tipo de conteúdo da resposta não é JSON (Content-Type: "${contentType}")`);
      }

      const displayData = result || { rawResponse: bodyText, status: response.status };

      if (!response.ok) {
        console.error(`[API] Erro no upload (Status ${response.status}):`, displayData);
        if (response.status === 401) {
          console.warn('[AUTH] Token inválido ou expirado — disparando authError');
          window.dispatchEvent(
            new CustomEvent('authError', {
              detail: { message: result?.message ?? 'Sessão expirada', status: 401 },
            })
          );
        }

        // Adicionar dica explícita sobre a possível causa do erro 500
        if (response.status === 500) {
          console.error(
            `[API] DIAGNÓSTICO: Um erro 500 pode ocorrer se o backend esperar o campo "photo" (Multer upload.single("photo")) mas o frontend enviou "${fieldName}". Tente alterar o "Nome do Campo no FormData" no input acima para "photo" e enviar novamente.`
          );
        }

        throw new Error(result?.message ?? `Erro interno do servidor (Status ${response.status}).`);
      }

      console.log('[API] Upload bem-sucedido:', result);
      const r = result as Record<string, unknown>;
      // Tratar r.fotoPerfil retornado pelo controller de upload do backend
      const url = (r.url ?? r.avatarUrl ?? r.imageUrl ?? r.fotoPerfil ?? r.data) as string | undefined;
      if (url) {
        console.log(`[API] URL da imagem publicada: "${url}"`);
        setUploadedUrl(url);
      } else {
        console.warn('[API] Aviso: Nenhuma URL de imagem foi encontrada nos dados de resposta.');
      }
      setData({ ...result, status: response.status });
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setLoading(false);
      console.log(`[API] === FIM DO FLUXO DE UPLOAD ===`);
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
            Envia imagem via <code>multipart/form-data</code> para o Cloudflare R2.
          </p>

          <div className="space-y-2 max-w-sm">
            <Label htmlFor="fieldName">Nome do Campo no FormData (Key)</Label>
            <Input
              id="fieldName"
              value={fieldName}
              onChange={(e) => setFieldName(e.target.value)}
              placeholder="Ex: photo ou avatar"
              disabled={loading}
            />
            <p className="text-xs text-muted-foreground">
              O backend espera o campo <code>photo</code> (configurado via Multer <code>upload.single("photo")</code>). O tester antigamente usava o campo <code>avatar</code> por padrão.
            </p>
          </div>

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

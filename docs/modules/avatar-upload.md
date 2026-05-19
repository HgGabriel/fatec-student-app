# Módulo — Upload de Avatar

**Escopo:** Frontend
**Arquivos primários:** [`app/(app)/perfil.tsx`](../../frontend/app/(app)/perfil.tsx)

## Resumo

Tela de perfil oferece "Tirar foto" ou "Escolher da galeria" via `expo-image-picker`, faz upload multipart para `POST /api/upload/avatar` e recarrega `useStudent` para refletir a URL nova. **Não passa pelo `lib/api.ts`** — usa `axios` ad-hoc com token recuperado manualmente do `AsyncStorage`.

## Pontos de entrada

- [`handleEditPhoto` em perfil.tsx:31](../../frontend/app/(app)/perfil.tsx#L31) — `Alert.alert` com opções câmera/galeria.
- [`pickImage(useCamera)` em perfil.tsx:48](../../frontend/app/(app)/perfil.tsx#L48) — solicita permissão e abre o picker.
- [`uploadImage(asset)` em perfil.tsx:86](../../frontend/app/(app)/perfil.tsx#L86) — monta `FormData` e faz `POST` com `Authorization` header.

## Pipeline

```
handleEditPhoto → Alert (Câmera | Galeria | Cancelar)
  pickImage(true|false)
    ├─ requestCameraPermissionsAsync OU requestMediaLibraryPermissionsAsync
    ├─ launchCameraAsync OU launchImageLibraryAsync
    │    mediaTypes: Images, allowsEditing: true, aspect [1,1], quality 0.8
    └─ result.assets[0] → uploadImage(asset)
        ├─ FormData.append('photo', { uri, name, type })
        ├─ getToken() → AsyncStorage
        ├─ axios.post(`${EXPO_PUBLIC_API_URL}/api/upload/avatar`, formData, { Bearer })
        └─ refetch()  ← força reload de useStudent → URL nova
```

## Invariantes e decisões

- **Crop quadrado e qualidade 0.8** ([`perfil.tsx:60-61,72-73`](../../frontend/app/(app)/perfil.tsx#L60-L73)) — alinhado com avatares redondos no UI.
- **`allowsEditing: true`** força o crop nativo. Garante aspect 1:1 antes do upload.
- **Token lido a cada upload via `getToken`** ([`perfil.tsx:100`](../../frontend/app/(app)/perfil.tsx#L100)) — evita confiar no axios singleton (que pode não ter `setAuthToken` chamado se o app foi aberto em estado parcial). Defensivo, mas inconsistente com o resto do código que confia em `apiClient.defaults`.
- **`refetch()` após sucesso** ([`perfil.tsx:119`](../../frontend/app/(app)/perfil.tsx#L119)) — recarrega `Student` para puxar a nova `profilePhoto`. Não há cache local — o app re-renderiza com a URL R2.
- **Tamanho 5 MB enforce no backend, não no frontend.** Cliente não verifica tamanho antes de mandar; multer rejeita.

## Dependências externas

- `expo-image-picker` — câmera + galeria + permissões.
- `axios` (instância nova, **não** o singleton de `lib/api.ts`).
- `@react-native-async-storage/async-storage` via `getToken`.

## Pegadinhas conhecidas

- **`FormData` em React Native usa shape não-padrão.** Linha 94: `formData.append('photo', { uri, name, type })`. Web/Node esperam `Blob` ou `File`; RN aceita esse objeto. O `@ts-ignore` em [`perfil.tsx:93`](../../frontend/app/(app)/perfil.tsx#L93) é necessário.
- **Sem feedback de progresso.** `axios.post` não usa `onUploadProgress` — usuário vê só `setUploading(true/false)` (spinner). Para arquivos próximos do limite, sensação é de "travou".
- **Sem otimização de tamanho.** A imagem pode chegar até 5 MB; com `quality: 0.8` e crop 1:1, normalmente fica menor, mas não há resize forçado.
- **`asset.fileName` pode ser `undefined` no Android em algumas versões** — fallback `'photo.jpg'` cobre. `asset.mimeType` idem.
- **Bypassa `lib/api.ts`** — todo error handling normalizado (`ApiError`) não se aplica aqui; usa `error.response?.data?.message` direto. Manter consistência se refatorar para singleton.

## Não coberto

- Backend: rota + R2 + cleanup → [api/upload-and-profile.md](../api/upload-and-profile.md).
- Componente visual do avatar → [`frontend/components/profile/ProfileHeader.tsx`](../../frontend/components/profile/ProfileHeader.tsx).

---
**Verificado contra:** `0c757b1` em 2026-05-18
**Arquivos cobertos:** frontend/app/(app)/perfil.tsx

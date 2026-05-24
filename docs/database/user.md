# Database — User

**Escopo:** Backend
**Arquivos primários:** [`models/User.js`](../../backend/api/models/User.js)

## Resumo

Collection única para **alunos, professores e admins** (distinção por `role`). Aluno carrega `materias` como array embedded com notas e presença por matéria — não há collection separada de matrículas. Este desenho concentra toda agregação acadêmica num único documento.

> **Unificação Professor → User (Fase 3).** Anteriormente existia uma collection `Professor` separada referenciada por `Subject.professor` e `Course.coordenador`. Foi eliminada: professor agora é `User` com `role="professor"` e campos opcionais `departamento` e `ativo`. Subject/Course referenciam diretamente `User._id`. Ver [migrate-professor-to-user.js](../../backend/api/scripts/migrate-professor-to-user.js).

## Campos

### Schema principal — `userSchema` ([`User.js:82-142`](../../backend/api/models/User.js#L82-L142))

| Campo | Tipo | Required | Único | Observações |
|---|---|---|---|---|
| `role` | String enum `aluno`/`professor`/`admin` | ✓ | — | Define o tipo de usuário |
| `cpf` | String | ✓ | ✓ | Validado por [`isValidCpf`](../../backend/api/utils/cpfValidator.js); persistido só com dígitos |
| `senha` | String | ✓ | — | `select: false`; hash bcrypt aplicado em `pre('save')` ([`User.js:145-156`](../../backend/api/models/User.js#L145-L156)) |
| `ra` | String | — | ✓ | Registro acadêmico (apenas alunos) |
| `nome` | String | ✓ | — | |
| `email` | String | ✓ | ✓ | `lowercase`, `trim` |
| `curso` | ObjectId → `Course` | — | — | Aluno tem um curso; admin/professor pode ficar sem |
| `materias` | `[materiaMatriculadaSchema]` | — | — | Subdocs embedded (ver abaixo) |
| `fotoPerfil` | String | — | — | URL pública do R2 (preenchido pelo upload) |
| `departamento` | String enum | condicional | — | **Obrigatório quando `role="professor"`** — validado em `pre('save')`. Lista em [`constants/departamentos.js`](../../backend/api/constants/departamentos.js) |
| `ativo` | Boolean | — | — | Default `true`. Usado por `GET /api/professors` para filtrar professores ativos |
| `progressoCurso` | Number 0-100 | — | — | Default 0; sem trigger automático — só atualizado manualmente |
| `createdAt`, `updatedAt` | Date | — | — | `updatedAt` é setado pelo `pre('save')` |

### Subdoc `materiaMatriculadaSchema` ([`User.js:63-79`](../../backend/api/models/User.js#L63-L79))

| Campo | Tipo | Required | Observações |
|---|---|---|---|
| `materia` | ObjectId → `Subject` | ✓ | |
| `notas` | `notasSchema` ({P1, P2, T, P3}, todos 0-10, opcionais) | — | |
| `faltas` | Number | — | **Campo morto** — controllers leem apenas `presenca.faltas` |
| `presenca.aulasTotais` | Number | ✓ | |
| `presenca.faltas` | Number | ✓ (default 0) | Fonte real de faltas |

## Índices

```js
{ cpf: 1 }, { ra: 1 }, { email: 1 }, { role: 1 }
```

`cpf` e `email` já têm índice único implícito por `unique: true`. Estes são redundantes mas inofensivos. Ver [`User.js:174-177`](../../backend/api/models/User.js#L174-L177).

## Hooks e métodos

- **`pre('save')` bcrypt** ([`User.js:145-156`](../../backend/api/models/User.js#L145-L156)) — só hasheia se `senha` modificada. Salt rounds = 10.
- **`pre('save')` updatedAt** ([`User.js:159-162`](../../backend/api/models/User.js#L159-L162)) — segundo hook separado; ambos rodam.
- **`comparePassword(candidate)`** ([`User.js:165-171`](../../backend/api/models/User.js#L165-L171)) — método de instância. **Nunca usado** — `authController` chama `bcrypt.compare` direto.

## Invariantes e decisões

- **`materias` embedded em vez de collection separada.** Trade-off: lê tudo do aluno em uma query, mas atualizar nota de um aluno requer `$set` em path aninhado e dispara write do documento inteiro. Aceita para o volume FATEC.
- **`cpf` sempre persistido sem máscara.** Validação aceita formatado (chama `format` antes de `isValidCpf` em [`User.js:94-95`](../../backend/api/models/User.js#L94-L95)), mas controllers normalizam para 11 dígitos antes do `save`. Inconsistência seria devastadora — manter convenção.
- **`role` é parte do schema** — não há collections separadas `Admin`, `Professor`. Mudar `role` de um documento muda o "tipo" do usuário; preserve isso ao migrar.
- **`presenca.aulasTotais` é required** ([`User.js:76`](../../backend/api/models/User.js#L76)) — adicionar matéria sem esse campo falha. Seeds devem incluir.

## Pegadinhas conhecidas

- **Campo `faltas` duplicado.** O schema `materiaMatriculadaSchema` tem `faltas` no nível raiz **e** dentro de `presenca`. Apenas `presenca.faltas` é usado pelos controllers e pelo mapeamento de resposta ([`studentController.js:107`](../../backend/api/controllers/studentController.js#L107)). O `faltas` raiz é dead — remover requer migração de docs antigos.
- **`comparePassword` é código morto.** Mantido por convenção Mongoose, mas o login bypass via `bcrypt.compare` direto. Sem efeito prático, mas pode confundir quem mexer depois.
- **CPF `"11111111111"` falha na validação do schema** (regra do `isValidCpf` rejeita dígitos repetidos em [`cpfValidator.js:10`](../../backend/api/utils/cpfValidator.js#L10)). O backdoor de login existe só na `authController.js`; não dá para *criar* um user com esse CPF via `save`. Ver [api/auth.md](../api/auth.md).
- **`User.materias[].notas` é subdoc Mongoose**, não objeto plano — vai ter `_id` por default ao salvar. Pode confundir frontend que espera `{ P1, P2, T, P3 }`.

## Não coberto

- Consumo por `studentController` (agregação) → [api/student.md](../api/student.md).
- Schemas referenciados → [database/course-subject.md](../database/course-subject.md).

---
**Verificado contra:** `0c757b1` em 2026-05-18
**Arquivos cobertos:** backend/api/models/User.js

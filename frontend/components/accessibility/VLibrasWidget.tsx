/**
 * VLibrasWidget (nativo) — no-op.
 *
 * O VLibras é um plugin web do governo (injeção de <script> no DOM), sem
 * equivalente nativo. A implementação real fica em VLibrasWidget.web.tsx; aqui
 * apenas garantimos que nada renderiza no mobile.
 */
export default function VLibrasWidget(_: { enabled: boolean }) {
  return null;
}

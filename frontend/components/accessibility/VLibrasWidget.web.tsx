/**
 * VLibrasWidget (web)
 *
 * Injeta o tradutor oficial de Libras (VLibras / vlibras.gov.br) no DOM quando o
 * usuário habilita a opção no perfil. Carrega o plugin uma vez e reinicializa o
 * widget a cada vez que é reativado; ao desativar, remove o container do DOM.
 */
import { useEffect } from 'react';

const APP_URL = 'https://vlibras.gov.br/app';
const PLUGIN_SRC = `${APP_URL}/vlibras-plugin.js`;
const SCRIPT_ID = 'vlibras-plugin-script';
const CONTAINER_ID = 'vlibras-widget-container';

const WIDGET_MARKUP = `
  <div vw class="enabled">
    <div vw-access-button class="active"></div>
    <div vw-plugin-wrapper>
      <div class="vw-plugin-top-wrapper"></div>
    </div>
  </div>
`;

function initWidget() {
  if (window.VLibras) {
    // eslint-disable-next-line no-new
    new window.VLibras.Widget(APP_URL);
  }
}

function inject() {
  if (document.getElementById(CONTAINER_ID)) return; // já injetado

  const container = document.createElement('div');
  container.id = CONTAINER_ID;
  container.innerHTML = WIDGET_MARKUP;
  document.body.appendChild(container);

  const existingScript = document.getElementById(SCRIPT_ID) as HTMLScriptElement | null;
  if (window.VLibras) {
    initWidget();
  } else if (!existingScript) {
    const script = document.createElement('script');
    script.id = SCRIPT_ID;
    script.src = PLUGIN_SRC;
    script.onload = initWidget;
    document.body.appendChild(script);
  } else {
    existingScript.addEventListener('load', initWidget, { once: true });
  }
}

function remove() {
  document.getElementById(CONTAINER_ID)?.remove();
}

export default function VLibrasWidget({ enabled }: { enabled: boolean }) {
  useEffect(() => {
    if (typeof document === 'undefined') return;
    if (enabled) {
      inject();
    } else {
      remove();
    }
    return () => {
      if (!enabled) return;
      // limpeza ao desmontar enquanto habilitado
      remove();
    };
  }, [enabled]);

  return null;
}

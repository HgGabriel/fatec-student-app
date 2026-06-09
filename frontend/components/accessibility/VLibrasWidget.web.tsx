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

// Guard para evitar dupla inicialização (React Strict Mode executa effects duas
// vezes em dev; sem o guard, dois `new VLibras.Widget()` quebram o widget).
let widgetInitialized = false;

function initWidget() {
  if (!window.VLibras || widgetInitialized) return;
  widgetInitialized = true;
  try {
    new window.VLibras.Widget(APP_URL);
    
    // Se o documento já foi carregado (o que é comum em SPAs), o evento window.onload
    // não será disparado novamente pelo navegador. Como o script do VLibras assina
    // window.onload para inicializar o player, forçamos a execução manualmente.
    if (document.readyState === 'complete' || document.readyState === 'interactive') {
      if (typeof window.onload === 'function') {
        window.onload(new Event('load'));
      }
    }
  } catch (err) {
    console.error('[VLibrasWidget.web] Erro ao instanciar window.VLibras.Widget:', err);
  }
}

function inject() {
  if (document.getElementById(CONTAINER_ID)) return; // já injetado

  const container = document.createElement('div');
  container.id = CONTAINER_ID;
  container.innerHTML = WIDGET_MARKUP;
  document.body.appendChild(container);

  if (window.VLibras) {
    initWidget();
    return;
  }

  const existingScript = document.getElementById(SCRIPT_ID) as HTMLScriptElement | null;
  if (!existingScript) {
    const script = document.createElement('script');
    script.id = SCRIPT_ID;
    script.src = PLUGIN_SRC;
    script.addEventListener('load', () => {
      initWidget();
    }, { once: true });
    script.addEventListener('error', () => {
      console.error('[VLibras] Falha ao carregar o plugin. URL:', PLUGIN_SRC);
    }, { once: true });
    document.body.appendChild(script);
  } else {
    existingScript.addEventListener('load', () => {
      initWidget();
    }, { once: true });
  }
}

function remove() {
  document.getElementById(CONTAINER_ID)?.remove();
  widgetInitialized = false;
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

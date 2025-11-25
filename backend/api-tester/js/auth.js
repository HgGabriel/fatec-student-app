// js/auth.js

const TOKEN_KEY = 'siga_jwt_token';
const USER_KEY = 'siga_user_info';

/**
 * Armazena o JWT token no localStorage após login bem-sucedido.
 * @param {string} token - O JWT token recebido da API.
 * @param {object} [userInfo=null] - Informações opcionais do usuário (nome, email, etc).
 */
export function setToken(token, userInfo = null) {
  console.log('💾 [AUTH] setToken() chamado');
  
  if (!token) {
    console.error('❌ [AUTH] Token inválido fornecido para setToken');
    return;
  }
  
  console.log('🔑 [AUTH] Armazenando token no localStorage:', token.substring(0, 20) + '...');
  localStorage.setItem(TOKEN_KEY, token);
  
  if (userInfo) {
    console.log('👤 [AUTH] Armazenando informações do usuário:', userInfo);
    localStorage.setItem(USER_KEY, JSON.stringify(userInfo));
  } else {
    console.warn('⚠️ [AUTH] Nenhuma informação de usuário fornecida');
  }
  
  // Dispara evento customizado para notificar mudança de autenticação
  console.log('📢 [AUTH] Disparando evento authStateChanged');
  window.dispatchEvent(new CustomEvent('authStateChanged', { 
    detail: { authenticated: true, userInfo } 
  }));
  
  console.log('🔄 [AUTH] Atualizando status de autenticação na UI');
  updateAuthStatus();
  console.log('✅ [AUTH] Token armazenado com sucesso!');
}

/**
 * Recupera o JWT token armazenado no localStorage.
 * @returns {string|null} O token armazenado ou null se não existir.
 */
export function getToken() {
  return localStorage.getItem(TOKEN_KEY);
}

/**
 * Remove o JWT token do localStorage (logout).
 */
export function clearToken() {
  console.log('🗑️ [AUTH] clearToken() chamado - removendo autenticação');
  
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
  console.log('✅ [AUTH] Token e informações do usuário removidos do localStorage');
  
  // Dispara evento customizado para notificar mudança de autenticação
  console.log('📢 [AUTH] Disparando evento authStateChanged (authenticated: false)');
  window.dispatchEvent(new CustomEvent('authStateChanged', { 
    detail: { authenticated: false } 
  }));
  
  console.log('🔄 [AUTH] Atualizando status de autenticação na UI');
  updateAuthStatus();
  console.log('✅ [AUTH] Logout concluído');
}

/**
 * Verifica se o usuário está autenticado (possui token válido).
 * @returns {boolean} True se autenticado, false caso contrário.
 */
export function isAuthenticated() {
  const token = getToken();
  return token !== null && token !== '';
}

/**
 * Retorna os headers HTTP com o token de autenticação para requisições à API.
 * @returns {object} Objeto com headers incluindo Authorization se autenticado.
 */
export function getAuthHeaders() {
  const headers = {
    'Content-Type': 'application/json'
  };
  
  const token = getToken();
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }
  
  return headers;
}

/**
 * Recupera informações do usuário armazenadas.
 * @returns {object|null} Informações do usuário ou null se não existir.
 */
export function getUserInfo() {
  const userInfoStr = localStorage.getItem(USER_KEY);
  if (!userInfoStr) return null;
  
  try {
    return JSON.parse(userInfoStr);
  } catch (error) {
    console.error('Erro ao parsear informações do usuário:', error);
    return null;
  }
}

/**
 * Atualiza a UI com o status de autenticação atual.
 * Exibe indicador visual no header mostrando se usuário está logado.
 */
export function updateAuthStatus() {
  console.log('🔄 [AUTH] updateAuthStatus() chamado');
  
  const authenticated = isAuthenticated();
  const userInfo = getUserInfo();
  
  console.log('🔍 [AUTH] Status de autenticação:', authenticated);
  console.log('👤 [AUTH] Informações do usuário:', userInfo);
  
  // Busca elementos de status de autenticação (suporta múltiplos IDs)
  let authStatusElement = document.getElementById('authStatus') || document.getElementById('auth-status');
  
  if (!authStatusElement) {
    console.warn('⚠️ [AUTH] Elemento de status de autenticação não encontrado, criando novo...');
    // Cria o elemento se não existir
    authStatusElement = document.createElement('div');
    authStatusElement.id = 'auth-status';
    authStatusElement.className = 'auth-status';
    
    // Insere no sidebar header
    const sidebarHeader = document.querySelector('.sidebar-header');
    if (sidebarHeader) {
      sidebarHeader.appendChild(authStatusElement);
      console.log('✅ [AUTH] Elemento de status criado e inserido no sidebar');
    } else {
      console.error('❌ [AUTH] Sidebar header não encontrado!');
    }
  }
  
  // Atualiza também os elementos do HTML original
  const authStatusText = document.getElementById('authStatusText');
  const btnLogout = document.getElementById('btnLogout');
  
  if (authenticated) {
    const userName = userInfo?.nome || userInfo?.email || 'Usuário';
    console.log('✅ [AUTH] Usuário autenticado:', userName);
    
    authStatusElement.className = 'auth-status authenticated';
    authStatusElement.innerHTML = `
      <div class="auth-status-content">
        <span class="auth-icon">✓</span>
        <div class="auth-info">
          <span class="auth-label">Logado como:</span>
          <span class="auth-user">${userName}</span>
        </div>
        <button id="btn-logout" class="btn-logout" title="Fazer logout">Sair</button>
      </div>
    `;
    
    // Atualiza elementos do HTML original se existirem
    if (authStatusText) {
      authStatusText.textContent = `Autenticado como ${userName}`;
      authStatusText.style.color = '#10b981';
    }
    if (btnLogout) {
      btnLogout.style.display = 'block';
    }
    
    // Adiciona listener ao botão de logout
    const btnLogoutNew = document.getElementById('btn-logout');
    if (btnLogoutNew) {
      btnLogoutNew.addEventListener('click', handleLogout);
      console.log('🔘 [AUTH] Listener de logout adicionado');
    }
    
    // Adiciona listener ao botão original também
    if (btnLogout) {
      btnLogout.addEventListener('click', handleLogout);
    }
  } else {
    console.log('⚠️ [AUTH] Usuário não autenticado');
    
    authStatusElement.className = 'auth-status not-authenticated';
    authStatusElement.innerHTML = `
      <div class="auth-status-content">
        <span class="auth-icon">⚠</span>
        <span class="auth-label">Não autenticado</span>
      </div>
    `;
    
    // Atualiza elementos do HTML original se existirem
    if (authStatusText) {
      authStatusText.textContent = 'Não autenticado';
      authStatusText.style.color = '#ef4444';
    }
    if (btnLogout) {
      btnLogout.style.display = 'none';
    }
  }
  
  console.log('✅ [AUTH] Status de autenticação atualizado na UI');
}

/**
 * Handler para o botão de logout.
 */
function handleLogout() {
  if (confirm('Deseja realmente fazer logout?')) {
    clearToken();
    
    // Redireciona para a seção de login
    const loginLink = document.querySelector('[data-target="login"]');
    if (loginLink) {
      loginLink.click();
    }
    
    // Exibe mensagem de sucesso
    const respostaLogin = document.getElementById('respostaLogin');
    if (respostaLogin) {
      respostaLogin.className = 'response-area success';
      respostaLogin.innerHTML = '<strong>Logout realizado com sucesso!</strong>';
    }
  }
}

/**
 * Inicializa o sistema de autenticação.
 * Deve ser chamado quando o DOM estiver pronto.
 */
export function initAuth() {
  console.log('🚀 [AUTH] Inicializando sistema de autenticação...');
  
  // Verifica se já existe token armazenado
  const existingToken = getToken();
  if (existingToken) {
    console.log('🔑 [AUTH] Token existente encontrado no localStorage');
  } else {
    console.log('⚠️ [AUTH] Nenhum token encontrado no localStorage');
  }
  
  // Atualiza o status inicial
  updateAuthStatus();
  
  // Escuta mudanças no localStorage de outras abas
  window.addEventListener('storage', (e) => {
    if (e.key === TOKEN_KEY) {
      console.log('🔄 [AUTH] Token alterado em outra aba, atualizando...');
      updateAuthStatus();
    }
  });
  
  // Escuta eventos customizados de mudança de autenticação
  window.addEventListener('authStateChanged', (event) => {
    const { authenticated, userInfo } = event.detail;
    console.log('📢 [AUTH] Evento authStateChanged recebido:', { authenticated, userInfo });
  });
  
  console.log('✅ [AUTH] Sistema de autenticação inicializado com sucesso');
}

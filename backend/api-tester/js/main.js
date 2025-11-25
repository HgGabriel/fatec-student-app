// js/main.js
// Importa funções da API
import { registerStudent, login, getAllStudents} from './api.js';

// Importa utilitários de UI
import { displayResponse, displayError, setupNavigation } from './ui.js';

// Importa sistema de autenticação
import { initAuth, setToken, updateAuthStatus, clearToken } from './auth.js';

// Importa todos os módulos de funcionalidades
import { initSubjectsModule } from './modules/subjects.js';
import { initCoursesModule } from './modules/courses.js';
import { initUsersModule } from './modules/users.js';
import { initActivitiesModule } from './modules/activities.js';

/**
 * Inicializa todos os módulos do sistema
 */
function initializeModules() {
    console.log('Inicializando módulos do sistema...');
    
    // Inicializa o módulo de disciplinas (sem dependências)
    initSubjectsModule();
    
    // Inicializa o módulo de cursos (depende de disciplinas)
    initCoursesModule();
    
    // Inicializa o módulo de usuários (depende de cursos e disciplinas)
    initUsersModule();
    
    // Inicializa o módulo de atividades (depende de usuários e disciplinas)
    initActivitiesModule();
    
    console.log('Todos os módulos inicializados com sucesso');
}

/**
 * Configura listeners para eventos de autenticação
 */
function setupAuthListeners() {
    // Listener para mudanças no estado de autenticação
    window.addEventListener('authStateChanged', (event) => {
        const { authenticated, userInfo } = event.detail;
        
        if (authenticated) {
            console.log('Usuário autenticado:', userInfo?.nome || 'Desconhecido');
            
            // Pode adicionar lógica adicional quando usuário faz login
            // Por exemplo: recarregar dados, habilitar funcionalidades, etc.
        } else {
            console.log('Usuário desautenticado');
            
            // Pode adicionar lógica adicional quando usuário faz logout
            // Por exemplo: limpar caches, desabilitar funcionalidades, etc.
        }
    });
    
    // Listener para erros de autenticação (401)
    window.addEventListener('authError', (event) => {
        const { message } = event.detail;
        console.error('Erro de autenticação:', message);
        
        // Limpa token e atualiza UI
        clearToken();
        
        // Redireciona para login
        const loginLink = document.querySelector('[data-target="login"]');
        if (loginLink) {
            loginLink.click();
        }
        
        // Exibe mensagem de erro
        const respostaLogin = document.getElementById('respostaLogin');
        if (respostaLogin) {
            respostaLogin.className = 'response-area error';
            respostaLogin.innerHTML = `<strong>Sessão expirada:</strong> ${message}. Por favor, faça login novamente.`;
        }
    });
}

/**
 * Adiciona uma mensagem ao console de debug visual
 */
function addDebugLog(message, type = 'info') {
    const debugLog = document.getElementById('debugLog');
    if (!debugLog) return;
    
    const timestamp = new Date().toLocaleTimeString('pt-BR');
    const colors = {
        info: '#60a5fa',
        success: '#10b981',
        error: '#ef4444',
        warning: '#f59e0b'
    };
    
    const logEntry = document.createElement('div');
    logEntry.style.marginBottom = '5px';
    logEntry.style.color = colors[type] || colors.info;
    logEntry.innerHTML = `<span style="color: #64748b;">[${timestamp}]</span> ${message}`;
    
    // Remove mensagem inicial se existir
    const initialMsg = debugLog.querySelector('div[style*="color: #64748b"]');
    if (initialMsg && initialMsg.textContent === 'Aguardando ações...') {
        initialMsg.remove();
    }
    
    debugLog.appendChild(logEntry);
    debugLog.scrollTop = debugLog.scrollHeight;
}

// Sobrescreve console.log para capturar logs
const originalConsoleLog = console.log;
const originalConsoleError = console.error;
const originalConsoleWarn = console.warn;

console.log = function(...args) {
    originalConsoleLog.apply(console, args);
    const message = args.join(' ');
    if (message.includes('[LOGIN]') || message.includes('[API]') || message.includes('[AUTH]')) {
        addDebugLog(message, 'info');
    }
};

console.error = function(...args) {
    originalConsoleError.apply(console, args);
    const message = args.join(' ');
    if (message.includes('[LOGIN]') || message.includes('[API]') || message.includes('[AUTH]')) {
        addDebugLog(message, 'error');
    }
};

console.warn = function(...args) {
    originalConsoleWarn.apply(console, args);
    const message = args.join(' ');
    if (message.includes('[LOGIN]') || message.includes('[API]') || message.includes('[AUTH]')) {
        addDebugLog(message, 'warning');
    }
};

/**
 * Ponto de entrada principal da aplicação
 */
document.addEventListener('DOMContentLoaded', () => {
    console.log('Aplicação SIGA Frontend iniciando...');
    addDebugLog('🚀 Aplicação SIGA Frontend iniciando...', 'info');
    
    // 1. Inicializa o sistema de autenticação
    initAuth();
    
    // 2. Configura o sistema de navegação entre módulos
    setupNavigation();
    
    // 3. Inicializa todos os módulos de funcionalidades
    initializeModules();
    
    // 4. Configura listeners para eventos de autenticação
    setupAuthListeners();
    
    // 5. Configura botão de limpar debug log
    const btnClearDebugLog = document.getElementById('btnClearDebugLog');
    if (btnClearDebugLog) {
        btnClearDebugLog.addEventListener('click', () => {
            const debugLog = document.getElementById('debugLog');
            if (debugLog) {
                debugLog.innerHTML = '<div style="color: #64748b;">Log limpo. Aguardando ações...</div>';
                addDebugLog('🧹 Console de debug limpo', 'info');
            }
        });
    }

    // O restante do código permanece EXATAMENTE O MESMO
    const alunoForm = document.getElementById('alunoForm');
    const respostaCadastro = document.getElementById('respostaCadastro');
    const loginForm = document.getElementById('loginForm');
    const respostaLogin = document.getElementById('respostaLogin');
    const btnListarAlunos = document.getElementById('btnListarAlunos');
    const respostaListaAlunos = document.getElementById('respostaListaAlunos');

    console.log('🔍 [DEBUG] Elementos encontrados:');
    console.log('  - loginForm:', loginForm);
    console.log('  - respostaLogin:', respostaLogin);
    console.log('  - alunoForm:', alunoForm);
    console.log('  - btnListarAlunos:', btnListarAlunos);

    if (!loginForm) {
        console.error('❌ [ERROR] loginForm não encontrado! Verifique o ID no HTML.');
        addDebugLog('❌ loginForm não encontrado no DOM!', 'error');
    }

    if (alunoForm) {
        alunoForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const formData = new FormData(alunoForm);
        const alunoData = Object.fromEntries(formData.entries());

        try {
            const result = await registerStudent(alunoData);
            displayResponse(respostaCadastro, result, 'Aluno cadastrado com sucesso!');
            alunoForm.reset();
        } catch (error) {
            displayError(respostaCadastro, error);
        }
        });
    } else {
        console.warn('⚠️ [WARN] alunoForm não encontrado, listener não registrado');
    }

    // Botão de teste de submit
    const btnTestSubmit = document.getElementById('btnTestSubmit');
    if (btnTestSubmit) {
        btnTestSubmit.addEventListener('click', () => {
            console.log('🧪 [TEST] Botão de teste clicado - disparando submit manualmente');
            addDebugLog('🧪 Teste: Disparando submit do formulário', 'warning');
            if (loginForm) {
                loginForm.dispatchEvent(new Event('submit', { cancelable: true, bubbles: true }));
            } else {
                console.error('❌ [TEST] loginForm não encontrado!');
                addDebugLog('❌ loginForm não existe!', 'error');
            }
        });
    }

    if (loginForm) {
        console.log('✅ [DEBUG] Registrando listener de submit no loginForm...');
        addDebugLog('✅ Listener de login registrado', 'success');
        
        loginForm.addEventListener('submit', async (e) => {
            console.log('🎯 [LOGIN] Evento submit disparado!');
            addDebugLog('🎯 Formulário de login submetido!', 'info');
            
            e.preventDefault();
            const formData = new FormData(loginForm);
            const loginData = Object.fromEntries(formData.entries());

            console.log('🔐 [LOGIN] Iniciando processo de login...');
            console.log('📤 [LOGIN] Dados enviados:', { cpf: loginData.cpf, senha: '***' });

        try {
            const result = await login(loginData);
            console.log('✅ [LOGIN] Resposta recebida do backend:', result);
            
            // Armazena o token JWT se o login foi bem-sucedido
            if (result.token) {
                console.log('🔑 [LOGIN] Token JWT recebido:', result.token.substring(0, 20) + '...');
                
                // Extrai informações do usuário da resposta
                const userInfo = {
                    nome: result.user?.nome || result.nome || 'Usuário',
                    email: result.user?.email || result.email || loginData.cpf,
                    role: result.user?.role || result.role || 'aluno'
                };
                
                console.log('👤 [LOGIN] Informações do usuário extraídas:', userInfo);
                
                // Usa setToken() do auth.js para armazenar token e informações do usuário
                setToken(result.token, userInfo);
                console.log('💾 [LOGIN] Token e informações armazenados no localStorage');
                
                // updateAuthStatus() já é chamado automaticamente por setToken()
            } else {
                console.warn('⚠️ [LOGIN] Resposta não contém token JWT!');
            }
            
            displayResponse(respostaLogin, result, 'Login realizado com sucesso!');
            loginForm.reset();
            console.log('🎉 [LOGIN] Login concluído com sucesso!');
        } catch (error) {
            console.error('❌ [LOGIN] Erro durante o login:', error);
            console.error('❌ [LOGIN] Mensagem de erro:', error.message);
            displayError(respostaLogin, error);
        }
        });
        
        console.log('✅ [DEBUG] Listener de submit registrado com sucesso!');
    } else {
        console.error('❌ [ERROR] loginForm é null! Não foi possível registrar o listener.');
        addDebugLog('❌ ERRO: loginForm não encontrado! Verifique o HTML.', 'error');
    }

    if (btnListarAlunos) {
        btnListarAlunos.addEventListener('click', async () => {
        try {
            // Limpa a área de resposta antes de buscar
            respostaListaAlunos.innerHTML = 'Buscando...';
            respostaListaAlunos.className = 'response-area';
            
            const result = await getAllStudents();
            displayResponse(respostaListaAlunos, result, 'Lista de alunos carregada com sucesso!');
        } catch (error) {
            displayError(respostaListaAlunos, error);
        }
        });
    } else {
        console.warn('⚠️ [WARN] btnListarAlunos não encontrado');
    }
    
    console.log('✅ [DEBUG] Inicialização completa!');
    addDebugLog('✅ Sistema inicializado - pronto para uso', 'success');
});
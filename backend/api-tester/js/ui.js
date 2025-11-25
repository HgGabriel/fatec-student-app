// js/ui.js

// A função displayResponse e displayError continuam EXATAMENTE as mesmas.

// ... (código anterior de displayResponse e displayError)
export function displayResponse(element, data, successMessage = "") {
    element.className = "response-area success";
    const { status, ...displayData } = data;
    const message = successMessage ? `<strong>${successMessage} (Status: ${status})</strong>\n\n` : '';
    element.innerHTML = `${message}<pre><code>${JSON.stringify(displayData, null, 2)}</code></pre>`;
}

export function displayError(element, error) {
    element.className = "response-area error";
    element.innerHTML = `<strong>Erro:</strong> ${error.message}`;
}


/**
 * Controla a navegação principal, trocando o conteúdo exibido.
 */
export function setupNavigation() {
    const navLinks = document.querySelectorAll(".sidebar-link");
    const formContainers = document.querySelectorAll(".form-container");

    navLinks.forEach(link => {
        link.addEventListener("click", (e) => {
            e.preventDefault(); // Impede que o link mude a URL

            // Desativa todos
            navLinks.forEach(l => l.classList.remove("active"));
            formContainers.forEach(container => container.classList.remove("active"));

            // Ativa o clicado
            link.classList.add("active");
            const targetId = link.dataset.target;
            document.getElementById(targetId)?.classList.add("active");
        });
    });
}

/**
 * Exibe dados em formato de tabela
 * @param {HTMLElement} container - Container onde a tabela será renderizada
 * @param {Array} data - Array de objetos com os dados
 * @param {Array} columns - Array de objetos definindo as colunas {key, label, formatter}
 */
export function renderTable(container, data, columns) {
    if (!data || data.length === 0) {
        container.innerHTML = '<p class="no-data">Nenhum dado encontrado.</p>';
        return;
    }

    let tableHTML = '<table class="data-table"><thead><tr>';
    
    // Cabeçalhos
    columns.forEach(col => {
        tableHTML += `<th>${col.label}</th>`;
    });
    tableHTML += '</tr></thead><tbody>';
    
    // Linhas de dados
    data.forEach(item => {
        tableHTML += '<tr>';
        columns.forEach(col => {
            let value = item[col.key];
            
            // Aplica formatter se fornecido
            if (col.formatter && typeof col.formatter === 'function') {
                value = col.formatter(value, item);
            } else if (value === null || value === undefined) {
                value = '-';
            } else if (typeof value === 'object') {
                value = JSON.stringify(value);
            }
            
            tableHTML += `<td>${value}</td>`;
        });
        tableHTML += '</tr>';
    });
    
    tableHTML += '</tbody></table>';
    container.innerHTML = tableHTML;
}

/**
 * Exibe dados em formato de cards
 * @param {HTMLElement} container - Container onde os cards serão renderizados
 * @param {Array} data - Array de objetos com os dados
 * @param {Function} template - Função que recebe um item e retorna HTML do card
 */
export function renderCard(container, data, template) {
    if (!data || data.length === 0) {
        container.innerHTML = '<p class="no-data">Nenhum dado encontrado.</p>';
        return;
    }

    let cardsHTML = '<div class="cards-container">';
    
    data.forEach(item => {
        const cardContent = template(item);
        cardsHTML += `<div class="card">${cardContent}</div>`;
    });
    
    cardsHTML += '</div>';
    container.innerHTML = cardsHTML;
}

/**
 * Exibe JSON formatado com syntax highlighting
 * @param {HTMLElement} container - Container onde o JSON será renderizado
 * @param {Object} data - Objeto a ser exibido como JSON
 */
export function renderJSON(container, data) {
    const jsonString = JSON.stringify(data, null, 2);
    
    // Syntax highlighting simples
    const highlighted = jsonString
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"([^"]+)":/g, '<span class="json-key">"$1"</span>:')
        .replace(/: "([^"]*)"/g, ': <span class="json-string">"$1"</span>')
        .replace(/: (\d+)/g, ': <span class="json-number">$1</span>')
        .replace(/: (true|false)/g, ': <span class="json-boolean">$1</span>')
        .replace(/: null/g, ': <span class="json-null">null</span>');
    
    container.innerHTML = `<pre class="json-viewer"><code>${highlighted}</code></pre>`;
}

/**
 * Exibe indicador de loading
 * @param {HTMLElement} container - Container onde o loading será exibido
 * @param {string} message - Mensagem opcional a ser exibida
 */
export function displayLoading(container, message = 'Carregando...') {
    container.className = "response-area loading";
    container.innerHTML = `
        <div class="loading-spinner">
            <div class="spinner"></div>
            <p>${message}</p>
        </div>
    `;
}

/**
 * Limpa todos os campos de um formulário
 * @param {string} formId - ID do formulário a ser limpo
 */
export function clearForm(formId) {
    const form = document.getElementById(formId);
    if (!form) {
        console.error(`Formulário com ID "${formId}" não encontrado`);
        return;
    }
    
    form.reset();
    
    // Limpa também campos que não são resetados automaticamente
    const selects = form.querySelectorAll('select[multiple]');
    selects.forEach(select => {
        Array.from(select.options).forEach(option => {
            option.selected = false;
        });
    });
}

/**
 * Popula um formulário com dados
 * @param {string} formId - ID do formulário
 * @param {Object} data - Objeto com os dados para popular o formulário
 */
export function populateForm(formId, data) {
    const form = document.getElementById(formId);
    if (!form) {
        console.error(`Formulário com ID "${formId}" não encontrado`);
        return;
    }
    
    Object.keys(data).forEach(key => {
        const input = form.elements[key];
        if (!input) return;
        
        const value = data[key];
        
        if (input.type === 'checkbox') {
            input.checked = !!value;
        } else if (input.type === 'radio') {
            const radio = form.querySelector(`input[name="${key}"][value="${value}"]`);
            if (radio) radio.checked = true;
        } else if (input.tagName === 'SELECT' && input.multiple) {
            // Multi-select
            Array.from(input.options).forEach(option => {
                option.selected = Array.isArray(value) && value.includes(option.value);
            });
        } else if (input.type === 'date' && value) {
            // Formata data para input type="date"
            const date = new Date(value);
            input.value = date.toISOString().split('T')[0];
        } else {
            input.value = value || '';
        }
    });
}

/**
 * Extrai dados de um formulário
 * @param {string} formId - ID do formulário
 * @returns {Object} Objeto com os dados do formulário
 */
export function getFormData(formId) {
    const form = document.getElementById(formId);
    if (!form) {
        console.error(`Formulário com ID "${formId}" não encontrado`);
        return {};
    }
    
    const formData = new FormData(form);
    const data = {};
    
    // Processa campos normais
    for (let [key, value] of formData.entries()) {
        // Se já existe a chave, transforma em array (para multi-select)
        if (data.hasOwnProperty(key)) {
            if (!Array.isArray(data[key])) {
                data[key] = [data[key]];
            }
            data[key].push(value);
        } else {
            data[key] = value;
        }
    }
    
    // Processa checkboxes não marcados (FormData não inclui)
    const checkboxes = form.querySelectorAll('input[type="checkbox"]');
    checkboxes.forEach(checkbox => {
        if (!checkbox.checked && checkbox.name) {
            data[checkbox.name] = false;
        }
    });
    
    // Processa multi-selects
    const multiSelects = form.querySelectorAll('select[multiple]');
    multiSelects.forEach(select => {
        const selectedValues = Array.from(select.selectedOptions).map(opt => opt.value);
        data[select.name] = selectedValues;
    });
    
    return data;
}

/**
 * Popula um dropdown (select) dinamicamente
 * @param {string} selectId - ID do elemento select
 * @param {Array} items - Array de objetos com os dados
 * @param {string} valueKey - Chave do objeto para o valor da option
 * @param {string} labelKey - Chave do objeto para o label da option
 * @param {string} placeholder - Texto da opção placeholder (opcional)
 */
export function populateDropdown(selectId, items, valueKey, labelKey, placeholder = 'Selecione...') {
    const select = document.getElementById(selectId);
    if (!select) {
        console.error(`Select com ID "${selectId}" não encontrado`);
        return;
    }
    
    // Limpa opções existentes (exceto placeholder se existir)
    select.innerHTML = '';
    
    // Adiciona placeholder se fornecido
    if (placeholder && !select.multiple) {
        const placeholderOption = document.createElement('option');
        placeholderOption.value = '';
        placeholderOption.textContent = placeholder;
        placeholderOption.disabled = true;
        placeholderOption.selected = true;
        select.appendChild(placeholderOption);
    }
    
    // Adiciona opções
    items.forEach(item => {
        const option = document.createElement('option');
        option.value = item[valueKey];
        option.textContent = item[labelKey];
        select.appendChild(option);
    });
}
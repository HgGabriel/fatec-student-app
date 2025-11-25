// js/modules/activities.js

import { 
    createActivity, 
    getAllActivities, 
    updateActivity, 
    deleteActivity,
    getAllSubjects,
    getAllStudents 
} from '../api.js';
import { 
    displayResponse, 
    displayError, 
    displayLoading, 
    renderCard, 
    populateDropdown, 
    getFormData, 
    clearForm,
    populateForm 
} from '../ui.js';
import { generateRandomActivity, fillFormWithData } from '../utils/dataGenerator.js';

// Variável para rastrear se estamos em modo de edição
let editingActivityId = null;

/**
 * Inicializa o módulo de atividades.
 * Configura event listeners e carrega dados necessários.
 */
export function initActivitiesModule() {
    const createActivityForm = document.getElementById('createActivityForm');
    const btnListActivities = document.getElementById('btnListActivities');
    const respostaCreateActivity = document.getElementById('respostaCreateActivity');
    const respostaListActivities = document.getElementById('respostaListActivities');

    // Handler para criação/edição de atividade
    if (createActivityForm) {
        createActivityForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            
            try {
                const formData = getFormData('createActivityForm');
                
                // Monta o objeto de atividade conforme o model
                const activityData = {
                    title: formData.title,
                    type: formData.type,
                    date: formData.date,
                    subject: formData.subject,
                    student: formData.student,
                    description: formData.description || ''
                };
                
                if (editingActivityId) {
                    // Modo de edição
                    displayLoading(respostaCreateActivity, 'Atualizando atividade...');
                    const result = await updateActivity(editingActivityId, activityData);
                    displayResponse(respostaCreateActivity, result, 'Atividade atualizada com sucesso!');
                    
                    // Reseta o modo de edição
                    resetEditMode();
                    
                    // Atualiza a lista de atividades
                    if (btnListActivities) {
                        btnListActivities.click();
                    }
                } else {
                    // Modo de criação
                    displayLoading(respostaCreateActivity, 'Criando atividade...');
                    const result = await createActivity(activityData);
                    displayResponse(respostaCreateActivity, result, 'Atividade criada com sucesso!');
                }
                
                clearForm('createActivityForm');
                
            } catch (error) {
                displayError(respostaCreateActivity, error);
            }
        });
    }

    // Handler para listagem de atividades
    if (btnListActivities) {
        btnListActivities.addEventListener('click', async () => {
            try {
                displayLoading(respostaListActivities, 'Carregando atividades...');
                
                const activities = await getAllActivities();
                
                // Verifica se há atividades
                if (!Array.isArray(activities) || activities.length === 0) {
                    respostaListActivities.className = 'response-area';
                    respostaListActivities.innerHTML = '<p>Nenhuma atividade encontrada.</p>';
                    return;
                }
                
                // Renderiza as atividades em cards
                respostaListActivities.className = 'response-area success';
                renderCard(respostaListActivities, activities, (activity) => {
                    return createActivityCard(activity);
                });
                
                // Adiciona event listeners aos botões de ação
                attachActivityActionListeners();
                
            } catch (error) {
                displayError(respostaListActivities, error);
            }
        });
    }

    // Handler para gerar atividade aleatória
    const btnGenerateRandomActivity = document.getElementById('btnGenerateRandomActivity');
    if (btnGenerateRandomActivity) {
        btnGenerateRandomActivity.addEventListener('click', async () => {
            try {
                // Busca disciplina e estudante aleatórios
                const subjects = await getAllSubjects();
                const students = await getAllStudents();
                const studentsList = students.students || students;
                
                let subjectId = '';
                let studentId = '';
                
                if (Array.isArray(subjects) && subjects.length > 0) {
                    const randomSubject = subjects[Math.floor(Math.random() * subjects.length)];
                    subjectId = randomSubject._id;
                }
                
                if (Array.isArray(studentsList) && studentsList.length > 0) {
                    const randomStudent = studentsList[Math.floor(Math.random() * studentsList.length)];
                    studentId = randomStudent._id;
                }
                
                const randomData = generateRandomActivity(subjectId, studentId);
                fillFormWithData('createActivityForm', randomData);
            } catch (error) {
                console.error('Erro ao gerar atividade aleatória:', error);
                // Gera sem IDs se houver erro
                const randomData = generateRandomActivity();
                fillFormWithData('createActivityForm', randomData);
            }
        });
    }

    // Carrega disciplinas e estudantes para os dropdowns ao inicializar
    loadSubjectsForActivities();
    loadStudentsForActivities();
}

/**
 * Cria o HTML de um card de atividade.
 */
function createActivityCard(activity) {
    const activityDate = new Date(activity.date).toLocaleDateString('pt-BR');
    const subjectName = activity.subject?.nome || activity.subject || 'N/A';
    const studentName = activity.student?.nome || activity.student || 'N/A';
    
    // Traduz o tipo de atividade
    const typeTranslations = {
        'exam': 'Prova',
        'assignment': 'Trabalho',
        'presentation': 'Apresentação'
    };
    const typeLabel = typeTranslations[activity.type] || activity.type;
    
    return `
        <div class="activity-card-header">
            <h4>${activity.title}</h4>
            <span class="activity-type-badge type-${activity.type}">${typeLabel}</span>
        </div>
        <div class="activity-card-body">
            <p><strong>Data:</strong> ${activityDate}</p>
            <p><strong>Disciplina:</strong> ${subjectName}</p>
            <p><strong>Estudante:</strong> ${studentName}</p>
            ${activity.description ? `<p><strong>Descrição:</strong> ${activity.description}</p>` : ''}
        </div>
        <div class="activity-card-actions">
            <button class="btn-edit-activity" data-activity-id="${activity._id}">Editar</button>
            <button class="btn-delete-activity" data-activity-id="${activity._id}">Deletar</button>
        </div>
    `;
}

/**
 * Adiciona event listeners aos botões de editar e deletar.
 */
function attachActivityActionListeners() {
    const respostaListActivities = document.getElementById('respostaListActivities');
    
    if (!respostaListActivities) return;
    
    // Botões de editar
    const editButtons = respostaListActivities.querySelectorAll('.btn-edit-activity');
    editButtons.forEach(btn => {
        btn.addEventListener('click', async () => {
            const activityId = btn.dataset.activityId;
            await handleEditActivity(activityId);
        });
    });
    
    // Botões de deletar
    const deleteButtons = respostaListActivities.querySelectorAll('.btn-delete-activity');
    deleteButtons.forEach(btn => {
        btn.addEventListener('click', async () => {
            const activityId = btn.dataset.activityId;
            await handleDeleteActivity(activityId);
        });
    });
}

/**
 * Handler para editar uma atividade.
 */
async function handleEditActivity(activityId) {
    try {
        // Busca todas as atividades e encontra a específica
        const activities = await getAllActivities();
        const activity = Array.isArray(activities) 
            ? activities.find(a => a._id === activityId || a.id === activityId)
            : null;
        
        if (!activity) {
            alert('Atividade não encontrada');
            return;
        }
        
        // Entra em modo de edição
        editingActivityId = activityId;
        
        // Popula o formulário com os dados da atividade
        const formData = {
            title: activity.title,
            type: activity.type,
            date: activity.date,
            subject: activity.subject?._id || activity.subject,
            student: activity.student?._id || activity.student,
            description: activity.description || ''
        };
        
        populateForm('createActivityForm', formData);
        
        // Altera o texto do botão de submit
        const submitButton = document.querySelector('#createActivityForm button[type="submit"]');
        if (submitButton) {
            submitButton.textContent = 'Atualizar Atividade';
            submitButton.classList.add('btn-update');
        }
        
        // Adiciona botão de cancelar edição
        addCancelEditButton();
        
        // Scroll para o formulário
        document.getElementById('createActivityForm').scrollIntoView({ behavior: 'smooth' });
        
    } catch (error) {
        console.error('Erro ao carregar atividade para edição:', error);
        alert('Erro ao carregar atividade para edição');
    }
}

/**
 * Handler para deletar uma atividade.
 */
async function handleDeleteActivity(activityId) {
    if (!confirm('Tem certeza que deseja deletar esta atividade?')) {
        return;
    }
    
    try {
        const respostaListActivities = document.getElementById('respostaListActivities');
        displayLoading(respostaListActivities, 'Deletando atividade...');
        
        await deleteActivity(activityId);
        
        // Atualiza a lista de atividades
        const btnListActivities = document.getElementById('btnListActivities');
        if (btnListActivities) {
            btnListActivities.click();
        }
        
    } catch (error) {
        const respostaListActivities = document.getElementById('respostaListActivities');
        displayError(respostaListActivities, error);
    }
}

/**
 * Adiciona botão de cancelar edição ao formulário.
 */
function addCancelEditButton() {
    // Remove botão existente se houver
    const existingBtn = document.getElementById('btnCancelEdit');
    if (existingBtn) {
        existingBtn.remove();
    }
    
    const form = document.getElementById('createActivityForm');
    const submitButton = form.querySelector('button[type="submit"]');
    
    const cancelButton = document.createElement('button');
    cancelButton.type = 'button';
    cancelButton.id = 'btnCancelEdit';
    cancelButton.className = 'btn-cancel';
    cancelButton.textContent = 'Cancelar Edição';
    
    cancelButton.addEventListener('click', resetEditMode);
    
    // Insere o botão após o botão de submit
    submitButton.parentNode.insertBefore(cancelButton, submitButton.nextSibling);
}

/**
 * Reseta o modo de edição para modo de criação.
 */
function resetEditMode() {
    editingActivityId = null;
    
    // Restaura o texto do botão de submit
    const submitButton = document.querySelector('#createActivityForm button[type="submit"]');
    if (submitButton) {
        submitButton.textContent = 'Criar Atividade';
        submitButton.classList.remove('btn-update');
    }
    
    // Remove o botão de cancelar
    const cancelButton = document.getElementById('btnCancelEdit');
    if (cancelButton) {
        cancelButton.remove();
    }
    
    // Limpa o formulário
    clearForm('createActivityForm');
}

/**
 * Carrega a lista de disciplinas e popula o dropdown.
 */
async function loadSubjectsForActivities() {
    try {
        const subjects = await getAllSubjects();
        
        if (Array.isArray(subjects) && subjects.length > 0) {
            populateDropdown(
                'activitySubjectSelect',
                subjects,
                '_id',
                'nome',
                'Selecione uma disciplina'
            );
        }
    } catch (error) {
        console.error('Erro ao carregar disciplinas para atividades:', error);
    }
}

/**
 * Carrega a lista de estudantes e popula o dropdown.
 */
async function loadStudentsForActivities() {
    try {
        const students = await getAllStudents();
        
        // A API de students retorna { students: [...] }
        const studentsList = students.students || students;
        
        if (Array.isArray(studentsList) && studentsList.length > 0) {
            populateDropdown(
                'activityStudentSelect',
                studentsList,
                '_id',
                'nome',
                'Selecione um estudante'
            );
        }
    } catch (error) {
        console.error('Erro ao carregar estudantes para atividades:', error);
    }
}

// js/modules/subjects.js

import { createSubject, getAllSubjects } from '../api.js';
import { displayResponse, displayError, displayLoading, renderTable, populateDropdown, getFormData, clearForm } from '../ui.js';
import { generateRandomSubject, fillFormWithData } from '../utils/dataGenerator.js';

/**
 * Inicializa o módulo de disciplinas.
 * Configura event listeners e carrega dados necessários.
 */
export function initSubjectsModule() {
    const createSubjectForm = document.getElementById('createSubjectForm');
    const btnListSubjects = document.getElementById('btnListSubjects');
    const respostaCreateSubject = document.getElementById('respostaCreateSubject');
    const respostaListSubjects = document.getElementById('respostaListSubjects');

    // Handler para criação de disciplina
    if (createSubjectForm) {
        createSubjectForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            
            try {
                displayLoading(respostaCreateSubject, 'Criando disciplina...');
                
                const formData = getFormData('createSubjectForm');
                
                // Monta o objeto de disciplina conforme o model
                const subjectData = {
                    nome: formData.nome,
                    codigo: formData.codigo,
                    descricao: formData.descricao,
                    cargaHoraria: parseInt(formData.cargaHoraria),
                    professor: {
                        nome: formData.professorNome,
                        email: formData.professorEmail
                    },
                    semestre: parseInt(formData.semestre),
                    preRequisitos: formData.preRequisitos || []
                };
                
                const result = await createSubject(subjectData);
                displayResponse(respostaCreateSubject, result, 'Disciplina criada com sucesso!');
                clearForm('createSubjectForm');
                
                // Recarrega a lista de disciplinas para o multi-select de pré-requisitos
                await loadSubjectsForPrerequisites();
                
            } catch (error) {
                displayError(respostaCreateSubject, error);
            }
        });
    }

    // Handler para listagem de disciplinas
    if (btnListSubjects) {
        btnListSubjects.addEventListener('click', async () => {
            try {
                displayLoading(respostaListSubjects, 'Carregando disciplinas...');
                
                const subjects = await getAllSubjects();
                
                // Verifica se há disciplinas
                if (!Array.isArray(subjects) || subjects.length === 0) {
                    respostaListSubjects.className = 'response-area';
                    respostaListSubjects.innerHTML = '<p>Nenhuma disciplina encontrada.</p>';
                    return;
                }
                
                // Define as colunas da tabela
                const columns = [
                    { key: 'codigo', label: 'Código' },
                    { key: 'nome', label: 'Nome' },
                    { 
                        key: 'professor', 
                        label: 'Professor',
                        formatter: (value) => value ? `${value.nome} (${value.email})` : '-'
                    },
                    { key: 'semestre', label: 'Semestre' },
                    { 
                        key: 'cargaHoraria', 
                        label: 'Carga Horária',
                        formatter: (value) => `${value}h`
                    },
                    {
                        key: 'preRequisitos',
                        label: 'Pré-requisitos',
                        formatter: (value) => {
                            if (!value || value.length === 0) return 'Nenhum';
                            // Se preRequisitos são objetos populados
                            if (typeof value[0] === 'object') {
                                return value.map(pr => pr.nome || pr.codigo).join(', ');
                            }
                            // Se são apenas IDs
                            return `${value.length} disciplina(s)`;
                        }
                    }
                ];
                
                // Renderiza a tabela
                respostaListSubjects.className = 'response-area success';
                renderTable(respostaListSubjects, subjects, columns);
                
            } catch (error) {
                displayError(respostaListSubjects, error);
            }
        });
    }

    // Handler para gerar disciplina aleatória
    const btnGenerateRandomSubject = document.getElementById('btnGenerateRandomSubject');
    if (btnGenerateRandomSubject) {
        btnGenerateRandomSubject.addEventListener('click', () => {
            const randomData = generateRandomSubject();
            fillFormWithData('createSubjectForm', randomData);
        });
    }

    // Carrega disciplinas para o multi-select de pré-requisitos ao inicializar
    loadSubjectsForPrerequisites();
}

/**
 * Carrega a lista de disciplinas e popula o multi-select de pré-requisitos.
 */
async function loadSubjectsForPrerequisites() {
    try {
        const subjects = await getAllSubjects();
        
        if (Array.isArray(subjects) && subjects.length > 0) {
            populateDropdown(
                'preRequisitos',
                subjects,
                '_id',
                'nome',
                '' // Sem placeholder para multi-select
            );
        }
    } catch (error) {
        console.error('Erro ao carregar disciplinas para pré-requisitos:', error);
    }
}

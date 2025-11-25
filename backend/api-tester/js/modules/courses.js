// js/modules/courses.js

import { createCourse, getAllCourses, getAllSubjects } from '../api.js';
import { displayResponse, displayError, displayLoading, renderCard, populateDropdown, getFormData, clearForm } from '../ui.js';
import { generateRandomCourse, fillFormWithData } from '../utils/dataGenerator.js';

/**
 * Inicializa o módulo de cursos.
 * Configura event listeners e carrega dados necessários.
 */
export function initCoursesModule() {
    const createCourseForm = document.getElementById('createCourseForm');
    const btnListCourses = document.getElementById('btnListCourses');
    const respostaCreateCourse = document.getElementById('respostaCreateCourse');
    const respostaListCourses = document.getElementById('respostaListCourses');

    // Handler para criação de curso
    if (createCourseForm) {
        createCourseForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            
            try {
                displayLoading(respostaCreateCourse, 'Criando curso...');
                
                const formData = getFormData('createCourseForm');
                
                // Monta o objeto de curso conforme o model
                const courseData = {
                    nome: formData.nome,
                    codigo: formData.codigo,
                    descricao: formData.descricao,
                    duracao: parseInt(formData.duracao),
                    coordenador: {
                        nome: formData.coordenadorNome,
                        email: formData.coordenadorEmail
                    },
                    materias: formData.materias || []
                };
                
                const result = await createCourse(courseData);
                displayResponse(respostaCreateCourse, result, 'Curso criado com sucesso!');
                clearForm('createCourseForm');
                
            } catch (error) {
                displayError(respostaCreateCourse, error);
            }
        });
    }

    // Handler para listagem de cursos
    if (btnListCourses) {
        btnListCourses.addEventListener('click', async () => {
            try {
                displayLoading(respostaListCourses, 'Carregando cursos...');
                
                const courses = await getAllCourses();
                
                // Verifica se há cursos
                if (!Array.isArray(courses) || courses.length === 0) {
                    respostaListCourses.className = 'response-area';
                    respostaListCourses.innerHTML = '<p>Nenhum curso encontrado.</p>';
                    return;
                }
                
                // Define o template para os cards de curso
                const courseCardTemplate = (course) => {
                    const materiasHTML = course.materias && course.materias.length > 0
                        ? `<div class="card-section">
                             <strong>Disciplinas:</strong>
                             <ul class="materias-list">
                               ${course.materias.map(materia => {
                                   // Se materia é um objeto populado
                                   if (typeof materia === 'object' && materia.nome) {
                                       return `<li>${materia.nome} (${materia.codigo})</li>`;
                                   }
                                   // Se é apenas um ID
                                   return `<li>ID: ${materia}</li>`;
                               }).join('')}
                             </ul>
                           </div>`
                        : '<div class="card-section"><em>Nenhuma disciplina associada</em></div>';
                    
                    return `
                        <div class="card-header">
                            <h3>${course.nome}</h3>
                            <span class="card-badge">${course.codigo}</span>
                        </div>
                        <div class="card-body">
                            <div class="card-section">
                                <strong>Descrição:</strong>
                                <p>${course.descricao || 'Sem descrição'}</p>
                            </div>
                            <div class="card-section">
                                <strong>Duração:</strong> ${course.duracao} semestres
                            </div>
                            <div class="card-section">
                                <strong>Coordenador:</strong><br>
                                ${course.coordenador ? `${course.coordenador.nome}<br><small>${course.coordenador.email}</small>` : 'Não definido'}
                            </div>
                            ${materiasHTML}
                        </div>
                    `;
                };
                
                // Renderiza os cards
                respostaListCourses.className = 'response-area success';
                renderCard(respostaListCourses, courses, courseCardTemplate);
                
            } catch (error) {
                displayError(respostaListCourses, error);
            }
        });
    }

    // Handler para gerar curso aleatório
    const btnGenerateRandomCourse = document.getElementById('btnGenerateRandomCourse');
    if (btnGenerateRandomCourse) {
        btnGenerateRandomCourse.addEventListener('click', () => {
            const randomData = generateRandomCourse();
            fillFormWithData('createCourseForm', randomData);
        });
    }

    // Carrega disciplinas para o multi-select ao inicializar
    loadSubjectsForCourses();
}

/**
 * Carrega a lista de disciplinas e popula o multi-select de matérias.
 */
async function loadSubjectsForCourses() {
    try {
        const subjects = await getAllSubjects();
        
        if (Array.isArray(subjects) && subjects.length > 0) {
            populateDropdown(
                'materias',
                subjects,
                '_id',
                'nome',
                '' // Sem placeholder para multi-select
            );
        }
    } catch (error) {
        console.error('Erro ao carregar disciplinas para cursos:', error);
    }
}

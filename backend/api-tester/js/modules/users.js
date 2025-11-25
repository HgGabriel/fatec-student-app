// js/modules/users.js

import {
  registerStudent,
  getAllStudents,
  getAllCourses,
  getAllSubjects,
  updateStudent,
  deleteStudent,
} from "../api.js";
import {
  displayResponse,
  displayError,
  displayLoading,
  renderTable,
  populateDropdown,
  getFormData,
  clearForm,
} from "../ui.js";
import {
  generateRandomUser,
  fillFormWithData,
} from "../utils/dataGenerator.js";

// Array temporário para armazenar matérias antes de submeter o formulário
let tempMaterias = [];
let editingUserId = null; // ID do usuário sendo editado

/**
 * Inicializa o módulo de usuários.
 * Configura event listeners e carrega dados necessários.
 */
export function initUsersModule() {
  const createUserForm = document.getElementById("createUserForm");
  const btnAddMateria = document.getElementById("btnAddMateria");
  const btnListUsers = document.getElementById("btnListUsers");
  const respostaCreateUser = document.getElementById("respostaCreateUser");
  const respostaListUsers = document.getElementById("respostaListUsers");

  // Handler para criação de usuário
  if (createUserForm) {
    createUserForm.addEventListener("submit", async (e) => {
      e.preventDefault();

      try {
        const actionText = editingUserId ? "Atualizando" : "Criando";
        displayLoading(respostaCreateUser, `${actionText} usuário...`);

        const formData = getFormData("createUserForm");

        // Monta o objeto de usuário conforme o model
        const userData = {
          role: formData.role,
          cpf: formData.cpf,
          senha: formData.senha,
          ra: formData.ra,
          nome: formData.nome,
          email: formData.email,
          curso: formData.curso,
          materias: tempMaterias, // Usa as matérias adicionadas temporariamente
          fotoPerfil: formData.fotoPerfil || "",
          progressoCurso: parseFloat(formData.progressoCurso) || 0,
        };

        let result;
        if (editingUserId) {
          result = await updateStudent(editingUserId, userData);
          displayResponse(
            respostaCreateUser,
            result,
            "Usuário atualizado com sucesso!"
          );
          resetFormState();
        } else {
          result = await registerStudent(userData);
          displayResponse(
            respostaCreateUser,
            result,
            "Usuário criado com sucesso!"
          );
          clearForm("createUserForm");
          tempMaterias = [];
          updateMateriasDisplay();
        }

        // Atualiza a lista se estiver visível
        if (respostaListUsers.innerHTML !== "") {
          btnListUsers.click();
        }
      } catch (error) {
        displayError(respostaCreateUser, error);
      }
    });
  }

  // Handler para adicionar matéria
  if (btnAddMateria) {
    btnAddMateria.addEventListener("click", () => {
      addMateriaToList();
    });
  }

  // Handler para listagem de usuários
  if (btnListUsers) {
    btnListUsers.addEventListener("click", async () => {
      try {
        displayLoading(respostaListUsers, "Carregando usuários...");

        const students = await getAllStudents();

        // Verifica se há usuários
        if (!Array.isArray(students) || students.length === 0) {
          respostaListUsers.className = "response-area";
          respostaListUsers.innerHTML = "<p>Nenhum usuário encontrado.</p>";
          return;
        }

        // Define as colunas da tabela
        const columns = [
          { key: "nome", label: "Nome" },
          { key: "ra", label: "RA" },
          { key: "email", label: "Email" },
          {
            key: "curso",
            label: "Curso",
            formatter: (value) => {
              if (!value) return "-";
              // Se curso é um objeto populado
              if (typeof value === "object" && value.nome) {
                return value.nome;
              }
              // Se é apenas um ID
              return value;
            },
          },
          { key: "role", label: "Role" },
          {
            key: "_id",
            label: "Ações",
            formatter: (value, item) => {
              return `
                                <div class="action-buttons">
                                    <button class="btn-details" data-user-id="${value}">Detalhes</button>
                                    <button class="btn-edit" data-user-id="${value}">Editar</button>
                                    <button class="btn-delete" data-user-id="${value}">Deletar</button>
                                </div>
                            `;
            },
          },
        ];

        // Renderiza a tabela
        respostaListUsers.className = "response-area success";
        renderTable(respostaListUsers, students, columns);

        // Adiciona event listeners aos botões de ação
        const detailButtons =
          respostaListUsers.querySelectorAll(".btn-details");
        detailButtons.forEach((btn) => {
          btn.addEventListener("click", () => {
            const userId = btn.dataset.userId;
            const user = students.find((u) => u._id === userId);
            if (user) {
              showUserDetails(user);
            }
          });
        });

        const editButtons = respostaListUsers.querySelectorAll(".btn-edit");
        editButtons.forEach((btn) => {
          btn.addEventListener("click", () => {
            const userId = btn.dataset.userId;
            const user = students.find((u) => u._id === userId);
            if (user) {
              handleEditUser(user);
            }
          });
        });

        const deleteButtons = respostaListUsers.querySelectorAll(".btn-delete");
        deleteButtons.forEach((btn) => {
          btn.addEventListener("click", () => {
            const userId = btn.dataset.userId;
            handleDeleteUser(userId);
          });
        });
      } catch (error) {
        displayError(respostaListUsers, error);
      }
    });
  }

  // Handler para gerar usuário aleatório
  const btnGenerateRandomUser = document.getElementById(
    "btnGenerateRandomUser"
  );
  if (btnGenerateRandomUser) {
    btnGenerateRandomUser.addEventListener("click", async () => {
      // Busca um curso aleatório se houver
      try {
        const courses = await getAllCourses();
        let cursoId = "";

        if (Array.isArray(courses) && courses.length > 0) {
          const randomCourse =
            courses[Math.floor(Math.random() * courses.length)];
          cursoId = randomCourse._id;
        }

        const randomData = generateRandomUser(cursoId);
        fillFormWithData("createUserForm", randomData);
      } catch (error) {
        console.error("Erro ao gerar usuário aleatório:", error);
        // Gera sem curso se houver erro
        const randomData = generateRandomUser();
        fillFormWithData("createUserForm", randomData);
      }
    });
  }

  // Carrega cursos e disciplinas para os dropdowns ao inicializar
  loadCoursesForUsers();
  loadSubjectsForUsers();
}

/**
 * Adiciona uma matéria à lista temporária.
 */
function addMateriaToList() {
  const materiaSelect = document.getElementById("materiaSelect");
  const p1Input = document.getElementById("notaP1");
  const p2Input = document.getElementById("notaP2");
  const tInput = document.getElementById("notaT");
  const p3Input = document.getElementById("notaP3");
  const aulasTotaisInput = document.getElementById("aulasTotais");
  const faltasInput = document.getElementById("faltas");

  // Validações
  if (!materiaSelect.value) {
    alert("Selecione uma disciplina");
    return;
  }

  // Verifica se a matéria já foi adicionada
  if (tempMaterias.some((m) => m.materia === materiaSelect.value)) {
    alert("Esta disciplina já foi adicionada");
    return;
  }

  // Cria o objeto de matéria
  const materiaData = {
    materia: materiaSelect.value,
    materiaName: materiaSelect.options[materiaSelect.selectedIndex].text,
    notas: {
      P1: parseFloat(p1Input.value) || 0,
      P2: parseFloat(p2Input.value) || 0,
      T: parseFloat(tInput.value) || 0,
      P3: parseFloat(p3Input.value) || 0,
    },
    presenca: {
      aulasTotais: parseInt(aulasTotaisInput.value) || 0,
      faltas: parseInt(faltasInput.value) || 0,
    },
  };

  // Adiciona à lista temporária
  tempMaterias.push(materiaData);

  // Atualiza a exibição
  updateMateriasDisplay();

  // Limpa os campos de entrada
  materiaSelect.value = "";
  p1Input.value = "";
  p2Input.value = "";
  tInput.value = "";
  p3Input.value = "";
  aulasTotaisInput.value = "";
  faltasInput.value = "";
}

/**
 * Atualiza a exibição da lista de matérias adicionadas.
 */
function updateMateriasDisplay() {
  const materiasListContainer = document.getElementById(
    "materiasListContainer"
  );

  if (!materiasListContainer) return;

  if (tempMaterias.length === 0) {
    materiasListContainer.innerHTML =
      '<p class="no-data">Nenhuma matéria adicionada ainda.</p>';
    return;
  }

  let html = '<div class="materias-added-list">';
  html += "<h4>Matérias Adicionadas:</h4>";
  html += "<ul>";

  tempMaterias.forEach((materia, index) => {
    html += `
            <li class="materia-item">
                <div class="materia-info">
                    <strong>${materia.materiaName}</strong><br>
                    <small>
                        Notas: P1=${materia.notas.P1}, P2=${
      materia.notas.P2
    }, T=${materia.notas.T}, P3=${materia.notas.P3} | 
                        Presença: ${
                          materia.presenca.aulasTotais - materia.presenca.faltas
                        }/${materia.presenca.aulasTotais} aulas
                    </small>
                </div>
                <button type="button" class="btn-remove-materia" data-index="${index}">Remover</button>
            </li>
        `;
  });

  html += "</ul></div>";
  materiasListContainer.innerHTML = html;

  // Adiciona event listeners aos botões de remover
  const removeButtons = materiasListContainer.querySelectorAll(
    ".btn-remove-materia"
  );
  removeButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      const index = parseInt(btn.dataset.index);
      tempMaterias.splice(index, 1);
      updateMateriasDisplay();
    });
  });
}

/**
 * Exibe detalhes completos de um usuário em um modal ou seção expandida.
 */
function showUserDetails(user) {
  const detailsContainer = document.getElementById("userDetailsContainer");

  if (!detailsContainer) return;

  let materiasHTML = "";
  if (user.materias && user.materias.length > 0) {
    materiasHTML =
      '<h4>Matérias Matriculadas:</h4><table class="data-table"><thead><tr>';
    materiasHTML +=
      "<th>Disciplina</th><th>P1</th><th>P2</th><th>T</th><th>P3</th><th>Presença</th>";
    materiasHTML += "</tr></thead><tbody>";

    user.materias.forEach((materia) => {
      const disciplinaNome = materia.materia?.nome || materia.materia || "N/A";
      const notas = materia.notas || {};
      const presenca = materia.presenca || {};
      const presencaText = presenca.aulasTotais
        ? `${presenca.aulasTotais - (presenca.faltas || 0)}/${
            presenca.aulasTotais
          }`
        : "N/A";

      materiasHTML += `
                <tr>
                    <td>${disciplinaNome}</td>
                    <td>${notas.P1 || 0}</td>
                    <td>${notas.P2 || 0}</td>
                    <td>${notas.T || 0}</td>
                    <td>${notas.P3 || 0}</td>
                    <td>${presencaText}</td>
                </tr>
            `;
    });

    materiasHTML += "</tbody></table>";
  } else {
    materiasHTML = "<p>Nenhuma matéria matriculada.</p>";
  }

  const cursoNome = user.curso?.nome || user.curso || "N/A";

  const detailsHTML = `
        <div class="user-details-modal">
            <div class="user-details-header">
                <h3>Detalhes do Usuário</h3>
                <button class="btn-close-details">✕</button>
            </div>
            <div class="user-details-body">
                <div class="user-info-grid">
                    <div class="info-item">
                        <strong>Nome:</strong> ${user.nome}
                    </div>
                    <div class="info-item">
                        <strong>RA:</strong> ${user.ra}
                    </div>
                    <div class="info-item">
                        <strong>Email:</strong> ${user.email}
                    </div>
                    <div class="info-item">
                        <strong>CPF:</strong> ${user.cpf}
                    </div>
                    <div class="info-item">
                        <strong>Role:</strong> ${user.role}
                    </div>
                    <div class="info-item">
                        <strong>Curso:</strong> ${cursoNome}
                    </div>
                    <div class="info-item">
                        <strong>Progresso do Curso:</strong> ${
                          user.progressoCurso || 0
                        }%
                    </div>
                </div>
                <div class="user-materias-section">
                    ${materiasHTML}
                </div>
            </div>
        </div>
    `;

  detailsContainer.innerHTML = detailsHTML;
  detailsContainer.style.display = "block";

  // Adiciona listener ao botão de fechar
  const btnClose = detailsContainer.querySelector(".btn-close-details");
  if (btnClose) {
    btnClose.addEventListener("click", () => {
      detailsContainer.style.display = "none";
    });
  }
}

/**
 * Carrega a lista de cursos e popula o dropdown.
 */
async function loadCoursesForUsers() {
  try {
    const courses = await getAllCourses();

    console.log("Cursos carregados:", courses);

    if (Array.isArray(courses) && courses.length > 0) {
      populateDropdown(
        "cursoSelect",
        courses,
        "_id",
        "nome",
        "Selecione um curso"
      );
    } else {
      console.warn("Nenhum curso encontrado ou formato inválido");
    }
  } catch (error) {
    console.error("Erro ao carregar cursos para usuários:", error);
  }
}

/**
 * Carrega a lista de disciplinas e popula o dropdown.
 */
async function loadSubjectsForUsers() {
  try {
    const subjects = await getAllSubjects();

    console.log("Disciplinas carregadas:", subjects);

    if (Array.isArray(subjects) && subjects.length > 0) {
      populateDropdown(
        "materiaSelect",
        subjects,
        "_id",
        "nome",
        "Selecione uma disciplina"
      );
    } else {
      console.warn("Nenhuma disciplina encontrada ou formato inválido");
    }
  } catch (error) {
    console.error("Erro ao carregar disciplinas para usuários:", error);
  }
}

/**
 * Prepara o formulário para edição de usuário.
 */
function handleEditUser(user) {
  editingUserId = user._id;

  // Preenche o formulário
  fillFormWithData("createUserForm", user);

  // Atualiza matérias temporárias
  tempMaterias = user.materias || [];
  updateMateriasDisplay();

  // Atualiza UI para modo de edição
  const form = document.getElementById("createUserForm");
  const submitBtn = form.querySelector('button[type="submit"]');
  const cancelBtn =
    document.getElementById("btnCancelEdit") || createCancelButton(form);

  submitBtn.textContent = "Atualizar Usuário";
  form.scrollIntoView({ behavior: "smooth" });

  // Destaca o formulário
  form.classList.add("editing-mode");
}

/**
 * Cria botão de cancelar edição se não existir.
 */
function createCancelButton(form) {
  const btnContainer = form.querySelector(
    'button[type="submit"]'
  ).parentElement;
  const cancelBtn = document.createElement("button");
  cancelBtn.type = "button";
  cancelBtn.id = "btnCancelEdit";
  cancelBtn.className = "btn-secondary";
  cancelBtn.textContent = "Cancelar Edição";
  cancelBtn.style.backgroundColor = "#ef4444";
  cancelBtn.style.color = "white";

  cancelBtn.addEventListener("click", resetFormState);

  btnContainer.appendChild(cancelBtn);
  return cancelBtn;
}

/**
 * Reseta o formulário para o estado inicial (criação).
 */
function resetFormState() {
  editingUserId = null;
  clearForm("createUserForm");
  tempMaterias = [];
  updateMateriasDisplay();

  const form = document.getElementById("createUserForm");
  const submitBtn = form.querySelector('button[type="submit"]');
  const cancelBtn = document.getElementById("btnCancelEdit");

  submitBtn.textContent = "Criar Usuário";
  form.classList.remove("editing-mode");

  if (cancelBtn) {
    cancelBtn.remove();
  }
}

/**
 * Remove um usuário.
 */
async function handleDeleteUser(userId) {
  if (!confirm("Tem certeza que deseja remover este usuário?")) {
    return;
  }

  const respostaListUsers = document.getElementById("respostaListUsers");

  try {
    displayLoading(respostaListUsers, "Removendo usuário...");
    await deleteStudent(userId);

    // Atualiza a lista
    document.getElementById("btnListUsers").click();
  } catch (error) {
    displayError(respostaListUsers, error);
  }
}

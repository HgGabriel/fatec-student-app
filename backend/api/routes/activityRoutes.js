/**
 * Activity Routes
 * 
 * Defines routes for managing academic activities (exams, assignments, presentations).
 * All routes require JWT authentication to ensure only authenticated students can access their activities.
 * 
 * @module routes/activityRoutes
 * 
 * Routes:
 * - GET    /activities       - List all activities for authenticated student
 * - POST   /activities       - Create a new activity
 * - PUT    /activities/:id   - Update an existing activity
 * - DELETE /activities/:id   - Delete an activity
 * 
 * Requirements: 2.2, 7.2, 7.3, 7.4, 7.6
 */

const express = require('express');
const router = express.Router();
const activityController = require('../controllers/activityController');
const auth = require('../middlewares/auth');

// Aplica middleware de autenticação em todas as rotas
router.use(auth);

// Rota para listar atividades do estudante autenticado
router.get('/', activityController.getStudentActivities);

// Rota para criar nova atividade
router.post('/', activityController.createActivity);

// Rota para atualizar atividade existente
router.put('/:id', activityController.updateActivity);

// Rota para deletar atividade
router.delete('/:id', activityController.deleteActivity);

module.exports = router;

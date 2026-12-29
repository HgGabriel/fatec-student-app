const express = require('express');
const router = express.Router();
const adminController = require('../controllers/adminController');
const auth = require('../middlewares/auth');
const requireRole = require('../middlewares/requireRole');

// Só um admin cria ou exclui outro admin.
// O primeiro admin de um banco vazio é criado por scripts/create-admin.js.
router.use(auth, requireRole('admin'));

router.post('/', adminController.createAdmin);
router.delete('/', adminController.deleteAdmin);

module.exports = router;

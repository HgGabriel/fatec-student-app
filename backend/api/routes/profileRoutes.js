const express = require('express');
const router = express.Router();
const profileController = require('../controllers/profileController');
const auth = require('../middlewares/auth');
const upload = require('../config/multer');

// O login vem antes do multer, para que um anônimo não grave arquivo no disco.
// Os controllers só leem e alteram a foto do próprio usuário do token.
router.use(auth);

// Rotas para gerenciamento de foto de perfil
router.post('/photo', upload.single('photo'), profileController.uploadPhoto);
router.get('/photo', profileController.getPhoto);
router.delete('/photo', profileController.deletePhoto);

module.exports = router; 

const express = require("express");
const router = express.Router();
const multer = require("multer");
const uploadController = require("../controllers/uploadController");
const auth = require("../middlewares/auth");

// Configuração do Multer para armazenamento em memória
const storage = multer.memoryStorage();
const upload = multer({
  storage: storage,
  limits: {
    fileSize: 5 * 1024 * 1024, // Limite de 5MB
  },
  fileFilter: (req, file, cb) => {
    if (file.mimetype.startsWith("image/")) {
      cb(null, true);
    } else {
      cb(new Error("Apenas imagens são permitidas"));
    }
  },
});

// Rota para upload de foto de perfil
router.post(
  "/avatar",
  auth,
  upload.single("photo"),
  uploadController.uploadProfilePhoto
);

module.exports = router;

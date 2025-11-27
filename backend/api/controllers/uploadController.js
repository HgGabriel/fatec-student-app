const { PutObjectCommand } = require("@aws-sdk/client-s3");
const r2 = require("../config/r2");
const User = require("../models/User");
const path = require("path");

exports.uploadProfilePhoto = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: "Nenhuma imagem fornecida" });
    }

    const userId = req.user.id;
    const file = req.file;
    const fileExtension = path.extname(file.originalname);
    const fileName = `avatars/${userId}-${Date.now()}${fileExtension}`;

    // Upload para o R2
    const command = new PutObjectCommand({
      Bucket: process.env.R2_BUCKET_NAME,
      Key: fileName,
      Body: file.buffer,
      ContentType: file.mimetype,
    });

    await r2.send(command);

    // Construir a URL pública
    const publicUrl = `${process.env.R2_PUBLIC_URL}/${fileName}`;

    // Atualizar o usuário no banco de dados
    const user = await User.findByIdAndUpdate(
      userId,
      { fotoPerfil: publicUrl },
      { new: true }
    );

    res.status(200).json({
      message: "Foto de perfil atualizada com sucesso",
      fotoPerfil: publicUrl,
    });
  } catch (error) {
    console.error("Erro no upload:", error);
    res.status(500).json({ message: "Erro ao fazer upload da imagem" });
  }
};

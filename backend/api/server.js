/**
 * @file server.js
 * @description Entry point for the Academic System API server. Sets up Express app, connects to MongoDB,
 * configures middlewares, serves static files, registers API routes, handles errors, and starts the server.
 *
 * @requires express
 * @requires cors
 * @requires path
 * @requires dotenv/config
 * @requires ./config/database
 * @requires ./middlewares/errorHandler
 * @requires ./routes/authRoutes
 * @requires ./routes/studentRoutes
 * @requires ./routes/profileRoutes
 * @requires ./routes/adminRoutes
 * @requires ./routes/subjectRoutes
 * @requires ./routes/courseRoutes
 *
 * @module server
 */

const express = require("express");
const cors = require("cors");
const path = require("path");
require("dotenv").config();

const connectDB = require("./config/database");
const errorHandler = require("./middlewares/errorHandler");

const authRoutes = require("./routes/authRoutes");
const studentRoutes = require("./routes/studentRoutes");
const profileRoutes = require("./routes/profileRoutes");
const adminRoutes = require("./routes/adminRoutes");
const subjectRoutes = require("./routes/subjectRoutes");
const courseRoutes = require("./routes/courseRoutes");
const activityRoutes = require("./routes/activityRoutes");
const uploadRoutes = require("./routes/uploadRoutes");
const internalRoutes = require("./routes/internalRoutes");
const studyPlanRoutes = require("./routes/studyPlanRoutes");
const notificationRoutes = require("./routes/notificationRoutes");
const messageRoutes = require("./routes/messageRoutes");
const professorRoutes = require("./routes/professorRoutes");

const app = express();

connectDB().catch((err) => {
  console.error('Falha ao conectar MongoDB:', err.message);
  process.exit(1);
});

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use("/uploads", express.static(path.join(__dirname, "uploads")));

app.use("/api/auth", authRoutes);
app.use("/api/student", studentRoutes);
app.use("/api/profile", profileRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/subjects", subjectRoutes);
app.use("/api/courses", courseRoutes);
app.use("/api/activities", activityRoutes);
app.use("/api/upload", uploadRoutes);
app.use("/api/internal", internalRoutes);
app.use("/api/study-plans", studyPlanRoutes);
app.use("/api/notifications", notificationRoutes);
app.use("/api/messages", messageRoutes);
app.use("/api/professors", professorRoutes);

app.use(errorHandler);

app.get("/", (req, res) => {
  res.json({ message: "API do Sistema Acadêmico" });
});

app.use((req, res) => {
  res.status(404).json({ message: "Rota não encontrada" });
});

const PORT = process.env.PORT || 3000;

if (require.main === module) {
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Servidor rodando na porta ${PORT} e ouvindo em todas as interfaces.`);
  });
}

module.exports = app;

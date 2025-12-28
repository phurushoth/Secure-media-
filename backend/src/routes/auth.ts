import { Router } from "express";
import {
  registerUser,
  resetPasswordWithSecurityAnswers,
  resetPasswordWithEmail,
  validateLogin,
  listSecurityQuestions,
} from "../services/userService";
import { sessionStore } from "../session/sessionStore";
import { SESSION_TTL_SECONDS } from "../config";
import { authMiddleware } from "../middleware/auth";

const authRouter = Router();

authRouter.post("/register", async (req, res) => {
  const { username, password, securityQuestions, email } = req.body;
  if (!username || !password || !Array.isArray(securityQuestions)) {
    return res.status(400).json({
      error:
        "Username, password and securityQuestions (array of 5) are required.",
    });
  }

  try {
    await registerUser(username, password, securityQuestions, email);
    return res.status(201).json({ message: "User registered successfully" });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Registration failed";
    return res.status(400).json({ error: message });
  }
});

authRouter.post("/login", async (req, res) => {
  const { username, password } = req.body;
  if (!username || !password) {
    return res.status(400).json({ error: "Username and password required." });
  }

  try {
    const { user, masterKey } = await validateLogin(username, password);
    const session = sessionStore.create(user.id, masterKey);
    return res.json({
      token: session.id,
      expiresIn: SESSION_TTL_SECONDS,
      user: { id: user.id, username: user.username },
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Unable to login.";
    return res.status(401).json({ error: message });
  }
});

authRouter.post("/logout", authMiddleware, (req, res) => {
  if (!req.sessionUser) {
    return res.status(401).json({ error: "Unauthorized" });
  }
  sessionStore.delete(req.sessionUser.sessionId);
  return res.json({ message: "Logged out" });
});

authRouter.get("/questions/:username", async (req, res) => {
  try {
    const questions = await listSecurityQuestions(req.params.username);
    return res.json({ questions });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Unable to load questions.";
    return res.status(404).json({ error: message });
  }
});

authRouter.post("/reset-password", async (req, res) => {
  const { username, email, answers, newPassword } = req.body;
  
  if (!newPassword) {
    return res.status(400).json({
      error: "New password is required.",
    });
  }

  try {
    if (email) {
      // Email-based recovery
      await resetPasswordWithEmail(email, newPassword);
    } else if (username && Array.isArray(answers) && answers.length === 5) {
      // Security questions recovery
      await resetPasswordWithSecurityAnswers(username, answers, newPassword);
    } else {
      return res.status(400).json({
        error: "Either email or username with 5 answers required.",
      });
    }
    return res.json({ message: "Password reset successfully." });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Password reset failed.";
    return res.status(400).json({ error: message });
  }
});

export default authRouter;


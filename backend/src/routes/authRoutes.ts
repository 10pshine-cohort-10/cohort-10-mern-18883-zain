import { Router } from "express";
import { getCurrentUser, login, signup } from "../controllers/authController";
import authenticateToken from "../middleware/authenticateToken";
import validateLogin from "../middleware/validateLogin";
import validateSignup from "../middleware/validateSignup";

const router = Router();

router.post("/signup", validateSignup, signup);
router.post("/login", validateLogin, login);
router.get("/me", authenticateToken, getCurrentUser);

export default router;

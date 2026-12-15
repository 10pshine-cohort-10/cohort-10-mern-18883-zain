import { Router } from "express";
import {
  createNote,
  deleteNote,
  getNote,
  getNotes,
  updateNote,
} from "../controllers/noteController";
import authenticateToken from "../middleware/authenticateToken";

const router = Router();

router.use(authenticateToken);

router.post("/", createNote);
router.get("/", getNotes);
router.get("/:id", getNote);
router.patch("/:id", updateNote);
router.delete("/:id", deleteNote);

export default router;

import { Router } from "express";
import {
  register,
  login,
  refresh,
  logout,
  getMe,
  updateMe,
  updatePassword,
} from "../controllers/auth.controller.js";
import protect from "../middleware/auth.js";

const router = Router();

router.post("/register", register);
router.post("/login", login);
router.post("/refresh", refresh);
router.post("/logout", logout);

router.get("/me", protect, getMe);
router.patch("/me", protect, updateMe);
router.patch("/me/password", protect, updatePassword);

export default router;

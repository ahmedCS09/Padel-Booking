import { Router } from "express"
import { registerUser, loginUser, getCurrentUser, logoutUser, getAllUsers,updateProfile  } from "../controllers/auth.js"
import { verifyToken, requireAdmin } from "../middlewares/auth.js"

const router = Router()

router.post("/auth/register", registerUser);
router.post("/auth/login", loginUser);
router.get("/auth/getCurrentUser", verifyToken, getCurrentUser);
router.post("/auth/logout", logoutUser);
router.get("/auth/getAllUsers", verifyToken, requireAdmin, getAllUsers);
router.post("/auth/updateProfile", verifyToken, updateProfile);
router.put("/auth/updateProfile", verifyToken, updateProfile);
export default router

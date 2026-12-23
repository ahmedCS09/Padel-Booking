import express from "express";
import upload from "../middlewares/upload.js";
import { uploadImage } from "../controllers/upload.js";
import { verifyToken } from "../middlewares/auth.js";

const router = express.Router();

// Any logged-in user: players upload profile photos
router.post("/", verifyToken, upload.single("image"), uploadImage);

export default router;
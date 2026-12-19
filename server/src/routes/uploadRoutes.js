import express from "express";
import upload from "../middlewares/upload.js";
import { uploadImage } from "../controllers/upload.js";

const router = express.Router();

router.post("/", upload.single("image"), uploadImage);

export default router;
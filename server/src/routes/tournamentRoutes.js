import express from "express";
import {
    createTournament,
    getAllTournaments,
    updateTournament,
    deleteTournament,
    sendTournamentInvites,
    confirmInvite,
    getTeamApprovalStatus
} from "../controllers/tournament.js";
import { verifyToken } from "../middlewares/auth.js";

const router = express.Router();

router.post("/createTournament", createTournament);
router.get("/getAllTournaments", getAllTournaments);
router.put("/updateTournament/:id", verifyToken, updateTournament);
router.delete("/deleteTournament/:id", verifyToken, deleteTournament);
router.post("/sendTournamentInvites", sendTournamentInvites);
router.get("/confirmInvite", confirmInvite);
router.post("/confirmInvite", confirmInvite);
router.get("/teamApprovalStatus", getTeamApprovalStatus);

export default router;
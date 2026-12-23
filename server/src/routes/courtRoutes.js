import express from "express";
import {
  createCourt,
  getAllCourts,
  courtBooking,
  getCourtById,
  updateCourt,
  deleteCourt,
  getMyBookings,
  getAllBookings,
  cancelBooking,
  addCancelReason,
  getBookingsByCourtId
} from "../controllers/court.js";
import { verifyToken, requireAdmin, requireSelf } from "../middlewares/auth.js";

const router = express.Router();

// Specific routes first
router.post("/createCourt", verifyToken, requireAdmin, createCourt);
router.get("/getAllCourts", getAllCourts);

router.get("/getAllBookings", verifyToken, requireAdmin, getAllBookings);
router.get("/getMyBookings/:userId", verifyToken, requireSelf, getMyBookings);
router.get("/getBookingsByCourtId/:id", getBookingsByCourtId);
router.put("/cancelBooking/:id", verifyToken, cancelBooking);
router.post("/:courtId/bookings", verifyToken, requireSelf, courtBooking);
router.post("/:userId/:courtId/bookings", verifyToken, requireSelf, courtBooking);
router.post("/addCancelReason/:id", verifyToken, addCancelReason);

router.get("/getCourtById/:id", getCourtById);
router.put("/updateCourt/:id", verifyToken, requireAdmin, updateCourt);
router.delete("/deleteCourt/:id", verifyToken, requireAdmin, deleteCourt);

// Generic catch-all /:id routes last
router.get("/:id", getCourtById);
router.put("/:id", verifyToken, requireAdmin, updateCourt);
router.delete("/:id", verifyToken, requireAdmin, deleteCourt);

export default router;

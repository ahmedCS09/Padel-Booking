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

const router = express.Router();

// Specific routes first
router.post("/createCourt", createCourt);
router.get("/getAllCourts", getAllCourts);

router.get("/getAllBookings", getAllBookings);
router.get("/getMyBookings/:id", getMyBookings);
router.get("/getBookingsByCourtId/:id", getBookingsByCourtId);
router.put("/cancelBooking/:id", cancelBooking);
router.post("/:courtId/bookings", courtBooking);
router.post("/:userId/:courtId/bookings", courtBooking);
router.post("/addCancelReason/:id", addCancelReason);

router.get("/getCourtById/:id", getCourtById);
router.put("/updateCourt/:id", updateCourt);
router.delete("/deleteCourt/:id", deleteCourt);

// Generic catch-all /:id routes last
router.get("/:id", getCourtById);
router.put("/:id", updateCourt);
router.delete("/:id", deleteCourt);

export default router;

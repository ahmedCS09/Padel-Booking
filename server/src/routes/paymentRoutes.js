import express from "express";
import {
    createPaymentIntent,
    confirmStripeOrder,
    createOrderCOD,
    updateStatus,
    getAllOrders,
    getMyOrders,
    createCourtPaymentIntent,
    confirmStripeCourtBooking,
    createTournamentPaymentIntent,
    confirmStripeTournamentPayment,
    getOrderById
} from "../controllers/payment.js";
import { verifyToken } from "../middlewares/auth.js";

const router = express.Router();

// Stripe Shop & Order routes
router.post("/createPaymentIntent", createPaymentIntent);
router.post("/confirmStripeOrder", confirmStripeOrder);
router.post("/createOrderCOD", createOrderCOD);

// Stripe Court Booking routes
router.post("/createCourtPaymentIntent", createCourtPaymentIntent);
router.post("/confirmStripeCourtBooking", confirmStripeCourtBooking);

// Stripe Tournament Registration routes
router.post("/createTournamentPaymentIntent", createTournamentPaymentIntent);
router.post("/confirmStripeTournamentPayment", confirmStripeTournamentPayment);

// Orders management routes (supports GET, PUT, POST)
router.get("/getAllOrders", getAllOrders);
router.post("/getAllOrders", getAllOrders);
router.get("/getMyOrders/:userId", getMyOrders);
router.get("/getMyOrders", getMyOrders);
router.post("/getMyOrders", getMyOrders);
router.get("/getOrderById/:orderId", getOrderById);
router.put("/updateStatus/:orderId", verifyToken, updateStatus);
router.put("/updateStatus", verifyToken, updateStatus);
router.post("/updateStatus", verifyToken, updateStatus);

export default router;
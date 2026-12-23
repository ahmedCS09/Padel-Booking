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
import { verifyToken, requireAdmin, requireSelf } from "../middlewares/auth.js";

const router = express.Router();

// Stripe Shop & Order routes
router.post("/createPaymentIntent", verifyToken, requireSelf, createPaymentIntent);
router.post("/confirmStripeOrder", verifyToken, requireSelf, confirmStripeOrder);
router.post("/createOrderCOD", verifyToken, requireSelf, createOrderCOD);

// Stripe Court Booking routes
router.post("/createCourtPaymentIntent", verifyToken, requireSelf, createCourtPaymentIntent);
router.post("/confirmStripeCourtBooking", verifyToken, requireSelf, confirmStripeCourtBooking);

// Stripe Tournament Registration routes
router.post("/createTournamentPaymentIntent", verifyToken, requireSelf, createTournamentPaymentIntent);
router.post("/confirmStripeTournamentPayment", verifyToken, requireSelf, confirmStripeTournamentPayment);

// Orders management routes (supports GET, PUT, POST)
router.get("/getAllOrders", verifyToken, requireAdmin, getAllOrders);
router.post("/getAllOrders", verifyToken, requireAdmin, getAllOrders);
router.get("/getMyOrders/:userId", verifyToken, requireSelf, getMyOrders);
router.get("/getMyOrders", verifyToken, requireSelf, getMyOrders);
router.post("/getMyOrders", verifyToken, requireSelf, getMyOrders);
router.get("/getOrderById/:orderId", verifyToken, getOrderById);
router.put("/updateStatus/:orderId", verifyToken, updateStatus);
router.put("/updateStatus", verifyToken, updateStatus);
router.post("/updateStatus", verifyToken, updateStatus);

export default router;
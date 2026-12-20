import "dotenv/config";
import express from "express"
import userRoutes from "./routes/userRoutes.js"
import cors from "cors"
import cookieParser from "cookie-parser"
import uploadRoutes from "./routes/uploadRoutes.js";
import courtRoutes from "./routes/courtRoutes.js";
import shopRoutes from "./routes/shopRoutes.js";
import paymentRoutes from "./routes/paymentRoutes.js";
import { handleStripeWebhook } from "./controllers/payment.js";
import tournamentRoutes from "./routes/tournamentRoutes.js";
import { createServer } from "http";
import { initSocket } from "./socket/socket.js";
import { initDb } from "./db/initDb.js";
import { startBookingStatusJob } from "./jobs/bookingStatusJob.js";
import swaggerUi from "swagger-ui-express";
import swaggerJsdoc from "swagger-jsdoc";
import path from "path";
import { fileURLToPath } from "url";

const app = express()
const PORT = process.env.PORT || 3000
const currentDirectory = path.dirname(fileURLToPath(import.meta.url))
const swaggerGlob = (...segments) =>
    path.join(currentDirectory, ...segments).split(path.sep).join("/")

const httpServer = createServer(app)
initSocket(httpServer)

const allowedOrigins = (process.env.CLIENT_URL)
    .split(",")
    .map((origin) => origin.trim().replace(/\/+$/, ""))
    .filter(Boolean);

app.use(cors({
    origin: allowedOrigins.length === 1 ? allowedOrigins[0] : allowedOrigins,
    credentials: true
}));
app.use(cookieParser());

// Webhook MUST come before express.json()
app.post(
    "/api/payment/webhook",
    express.raw({ type: "application/json" }),
    handleStripeWebhook
);

app.use(express.json());

app.get('/', (req, res) => {
    res.json({ message: 'Hello Server!' })
});

const swaggerSpec = swaggerJsdoc({
    definition: {
        openapi: "3.0.0",
        info: {
            title: "Padel Booking API",
            version: "1.0.0",
        },
        servers: [
            {
                url: "/",
                description: "Current server",
            },
            {
                url: `http://localhost:${PORT}`,
                description: "Local server",
            },
        ],
        tags: [
            { name: "Health" },
            { name: "Users" },
            { name: "Upload" },
            { name: "Courts" },
            { name: "Bookings" },
            { name: "Tournaments" },
            { name: "Products" },
            { name: "Cart" },
            { name: "Payments" },
            { name: "Orders" },
        ],
        components: {
            securitySchemes: {
                cookieAuth: {
                    type: "apiKey",
                    in: "cookie",
                    name: "jwt",
                },
            },
        },
    },
    apis: [
        swaggerGlob("routes", "*.js"),
        swaggerGlob("docs", "*.js"),
    ],
});

app.use("/api-docs", swaggerUi.serve, swaggerUi.setup(swaggerSpec));

app.use("/api/users", userRoutes);
app.use("/api/upload", uploadRoutes);
app.use("/api/courts", courtRoutes);
app.use("/api/shop", shopRoutes);
app.use("/api/payment", paymentRoutes);
app.use("/api/tournament", tournamentRoutes);

const startServer = async () => {
    try {
        await initDb();
        startBookingStatusJob();
        httpServer.listen(PORT, () => {
            console.log(`Server is running on port ${PORT}`);
        });
    } catch (error) {
        console.error("Failed to initialize database or start server:", error);
        process.exit(1);
    }
};

startServer();
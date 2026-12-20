import { Server } from "socket.io";

let io = null;

export const initSocket = (httpServer) => {
    const allowedOrigins = (process.env.CLIENT_URL || "https://padel-booking-frontend.onrender.com,http://localhost:5173")
        .split(",")
        .map((origin) => origin.trim().replace(/\/+$/, ""))
        .filter(Boolean);

    io = new Server(httpServer, {
        cors: {
            origin: allowedOrigins.length === 1 ? allowedOrigins[0] : allowedOrigins,
            methods: ["GET", "POST"],
            credentials: true,
        },
    });

    io.on("connection", (socket) => {
        console.log("User connected:", socket.id);

        socket.on("join", (userId) => {
            if (userId) {
                socket.join(`user:${userId}`);
            }
        });

        socket.on("leave", (userId) => {
            if (userId) {
                socket.leave(`user:${userId}`);
            }
        });

        socket.on("disconnect", () => {
            console.log("User disconnected:", socket.id);
        });
    });

    return io;
};

export const getIo = () => {
    if (!io) {
        throw new Error("Socket.io has not been initialized");
    }
    return io;
};

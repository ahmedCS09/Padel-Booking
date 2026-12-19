import pool from "../config/db.js";
import { getIo } from "../socket/socket.js";

export const createNotification = async ({ userId, title, message, type, referenceId = null }) => {
    try {
        const response = await pool.query(
            `INSERT INTO notifications
                (user_id, title, message, type, reference_id)
             VALUES ($1, $2, $3, $4, $5)
             RETURNING *`,
            [userId, title, message, type, referenceId]
        );

        const notification = response?.rows[0];

        if (notification) {
            try {
                const io = getIo();
                io.to(`user:${userId}`).emit("notification", notification);
            } catch (socketError) {
                console.warn("Socket emit skipped:", socketError.message);
            }
        }

        return notification;
    } catch (error) {
        console.error("createNotification error:", error);
        return null;
    }
};

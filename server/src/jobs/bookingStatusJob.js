import cron from "node-cron";
import pool from "../config/db.js";
import { getIo } from "../socket/socket.js";

// Run every minute
cron.schedule(
  "* * * * *",
  async () => {
    try {
      const result = await pool.query(`
        UPDATE court_bookings
        SET status = 'outdated'
        WHERE date::date < (CURRENT_TIMESTAMP AT TIME ZONE 'Asia/Karachi')::date
          AND status IN ('pending', 'confirmed')
        RETURNING id;
      `);

      if (result.rowCount > 0) {
        console.log(
          `${result.rowCount} bookings updated to outdated`
        );
        getIo().emit("bookings-updated");
      }
    } catch (error) {
      console.error("Booking status update failed:", error);
    }
  },
  {
    timezone: "Asia/Karachi",
  }
);

console.log("Booking status scheduler started.");
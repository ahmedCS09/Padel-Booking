import pool from "../config/db.js"
import joi from "joi";
import { createNotification } from "../services/notificationService.js";
import { sendEmail } from "../config/sendEmail.js";
import { isSlotTaken } from "../utils/bookingSlots.js";
import { getBookingPrice } from "../utils/courtPricing.js";

const courtSchema = joi.object({
  name: joi.string().required().min(3),
  imageUrl: joi.string().allow("", null).optional(),
  imagePublicId: joi.string().allow("", null).optional(),
  venue: joi.string().required(),
  environment: joi.string().required(),
  surface: joi.string().required(),
  status: joi.string().optional()
}).unknown(true);

export const createCourt = async (req, res) => {
  try {
    const { error } = courtSchema.validate(req.body);
    if (error) {
      return res.status(400).json({ message: error.details[0].message });
    }

    const { name, imageUrl, imagePublicId, venue, environment, surface, status } = req.body;

    const result = await pool.query(
      `INSERT INTO courts
       (name, image_url, image_public_id, venue, environment, surface, status)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING id, name, image_url, image_public_id, venue, environment, surface, status, amenities, created_at`,
      [name, imageUrl, imagePublicId, venue, environment, surface, status]
    );



    return res.status(201).json({
      message: "Court created successfully",
      court: result.rows[0],
    });
  } catch (error) {
    console.error(error);

    return res.status(500).json({
      message: "Failed to create court",
    });
  }
};

export const getAllCourts = async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT id, name, image_url, image_public_id, venue, environment, surface, status, amenities, created_at
      FROM courts
      ORDER BY created_at DESC
    `);
    res.status(200).json(result.rows);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Failed to fetch courts" });
  }
};

export const getCourtById = async (req, res) => {
  try {
    const { id } = req.params;
    const result = await pool.query(`
      SELECT id, name, image_url, image_public_id, venue, environment, surface, status, amenities, created_at
      FROM courts
      WHERE id = $1
    `, [id]);

    if (result.rows.length === 0) {
      return res.status(404).json({ message: "Court not found" });
    }

    return res.status(200).json(result.rows[0]);
  } catch (error) {
    console.error("Error fetching court by id:", error);
    return res.status(500).json({ message: "Failed to fetch court" });
  }
};

export const updateCourt = async (req, res) => {
  try {
    const { id } = req.params;
    const {
      name,
      imageUrl,
      imagePublicId,
      venue,
      environment,
      surface,
      status,
      amenities
    } = req.body;

    const result = await pool.query(
      `UPDATE courts
       SET name = COALESCE($1, name),
           image_url = COALESCE($2, image_url),
           image_public_id = COALESCE($3, image_public_id),
           venue = COALESCE($4, venue),
           environment = COALESCE($5, environment),
           surface = COALESCE($6, surface),
           status = COALESCE($7, status),
           amenities = COALESCE($8, amenities)
       WHERE id = $9
       RETURNING id, name, image_url, image_public_id, venue, environment, surface, status, amenities, created_at`,
      [
        name ?? null,
        imageUrl ?? null,
        imagePublicId ?? null,
        venue ?? null,
        environment ?? null,
        surface ?? null,
        status ?? null,
        amenities ?? null,
        id
      ]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ message: "Court not found" });
    }

    return res.status(200).json({
      message: "Court updated successfully",
      court: result.rows[0],
    });
  } catch (error) {
    console.error("Error updating court:", error);
    return res.status(500).json({ message: "Failed to update court" });
  }
};

export const deleteCourt = async (req, res) => {
  try {
    const { id } = req.params;

    // Delete associated bookings first to prevent foreign key errors
    await pool.query("DELETE FROM court_bookings WHERE court_id = $1", [id]);

    const result = await pool.query("DELETE FROM courts WHERE id = $1 RETURNING *", [id]);

    if (result.rows.length === 0) {
      return res.status(404).json({ message: "Court not found" });
    }

    return res.status(200).json({
      message: "Court deleted successfully",
    });
  } catch (error) {
    console.error("Error deleting court:", error);
    return res.status(500).json({ message: "Failed to delete court" });
  }
};

const buildBookingEmailHtml = ({
  heading,
  introHtml,
  courtName,
  courtVenue,
  date,
  timeSlot,
  duration,
  matchType,
  playerLimit,
  formattedAmount,
  paymentMethodLabel,
  paymentStatus,
  bookingsUrl,
  ctaLabel,
}) => `
  <div style="font-family: Arial, sans-serif; padding: 24px; color: #1e293b; max-width: 520px; border: 1px solid #e2e8f0; border-radius: 16px; margin: 0 auto;">
    <h2 style="color: #059669; margin-top: 0;">${heading}</h2>
    <p style="font-size: 15px; line-height: 1.5; color: #334155;">
      ${introHtml}
    </p>

    <div style="background: #f8fafc; border-left: 4px solid #059669; padding: 14px 18px; margin: 18px 0; border-radius: 4px;">
      <h3 style="margin: 0 0 6px 0; color: #0f172a; font-size: 17px;">${courtName}</h3>
      <p style="margin: 0; font-size: 13px; color: #64748b;">📍 ${courtVenue}</p>
      <p style="margin: 6px 0 0 0; font-size: 13px; color: #334155;">📅 ${date} • ⏰ ${timeSlot} (${duration || 60} mins)</p>
      <p style="margin: 4px 0 0 0; font-size: 13px; color: #334155;">👥 ${matchType || "Standard"} • ${playerLimit || 4} players</p>
      <p style="margin: 6px 0 0 0; font-size: 13px; color: #059669; font-weight: bold;">💳 PKR ${formattedAmount} (${paymentMethodLabel} • ${paymentStatus || "pending"})</p>
    </div>

    <div style="margin: 24px 0; text-align: center;">
      <a href="${bookingsUrl}" style="background: #059669; color: #ffffff; padding: 14px 28px; text-decoration: none; border-radius: 12px; font-weight: 700; font-size: 15px; display: inline-block; box-shadow: 0 4px 12px rgba(5, 150, 105, 0.3);">
        ${ctaLabel}
      </a>
    </div>

    <p style="margin-top: 32px; font-size: 12px; color: #94a3b8; border-top: 1px solid #f1f5f9; padding-top: 14px;">
      Best regards,<br/>Padel Pulse Booking System
    </p>
  </div>
`;

export const courtBooking = async (req, res) => {
  let client;
  try {
    const courtId = req.params.courtId || req.body.courtId;
    const userId = req.params.userId || req.body.userId || req.user?.id;
    const {
      date,
      timeSlot,
      duration,
      matchType,
      gender,
      ageRange,
      playerLimit,
      skillLevel
    } = req.body;

    if (!courtId || !date || !timeSlot) {
      return res.status(400).json({ message: "Court, date and time slot are required" });
    }

    // Never trust a price or payment status sent by the client
    const finalPrice = getBookingPrice(date, timeSlot);
    if (finalPrice === null) {
      return res.status(400).json({ message: "Invalid date or time slot" });
    }

    client = await pool.connect();
    await client.query("BEGIN");

    if (await isSlotTaken(client, { courtId, date, timeSlot })) {
      await client.query("ROLLBACK");
      return res.status(409).json({ message: "This time slot is already booked. Please pick another one." });
    }

    const result = await client.query(
      `INSERT INTO court_bookings
       (user_id, court_id, date, time_slot, duration, match_type, gender, age_range, player_limit, skill_level, status, payment_method, payment_status, total_price)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, 'confirmed', 'cash_on_visit', 'pending', $11)
       RETURNING *`,
      [
        userId || null,
        courtId,
        date,
        timeSlot,
        duration,
        matchType,
        gender,
        ageRange,
        playerLimit,
        skillLevel || null,
        finalPrice
      ]
    );

    await client.query("COMMIT");
    client.release();
    client = null;

    const booking = result.rows[0];
    const userRes = userId
      ? await pool.query(`SELECT name, email FROM users WHERE id = $1`, [userId])
      : { rows: [] };
    const userName = userRes.rows[0]?.name || "A player";
    const userEmail = userRes.rows[0]?.email?.trim().toLowerCase() || "";
    const courtRes = await pool.query("SELECT name, venue FROM courts WHERE id = $1", [courtId]);
    const court = courtRes.rows[0];
    const adminRes = await pool.query(`SELECT id, name, email FROM users WHERE role = $1`, ['admin']);
    const adminEmails = adminRes.rows.map((row) => row.email).filter(Boolean);

    const clientUrl = process.env.CLIENT_URL || "http://localhost:5173";
    const bookingsUrl = `${clientUrl}/bookings`;
    const courtName = court?.name || "Padel Court";
    const courtVenue = court?.venue || "Center Court Arena";
    const formattedAmount = Math.round(Number(booking?.total_price || finalPrice || 0)).toLocaleString();
    const paymentMethodLabel = booking?.payment_method === "card" ? "Card" : "Cash on Visit";
    const paymentStatusLabel = booking?.payment_status || "pending";

    const sharedEmailFields = {
      courtName,
      courtVenue,
      date,
      timeSlot,
      duration,
      matchType,
      playerLimit,
      formattedAmount,
      paymentMethodLabel,
      paymentStatus: paymentStatusLabel,
      bookingsUrl,
    };

    // 1. Notify admins via email
    const emailPromises = adminEmails.map(adminEmail => {
      const normalizedEmail = adminEmail.trim().toLowerCase();

      return sendEmail({
        to: normalizedEmail,
        subject: `🎾 New Court Booking: ${courtName} (${date})`,
        text: `Hello!\n\n${userName} has booked ${courtName} on ${date} at ${timeSlot} (${duration || 60} mins).\nVenue: ${courtVenue}\nAmount: PKR ${formattedAmount} (${paymentMethodLabel} - ${paymentStatusLabel})\n\nView bookings: ${bookingsUrl}\n\nBest regards,\nPadel Pulse Team`,
        html: buildBookingEmailHtml({
          ...sharedEmailFields,
          heading: "New Court Booking 🎾",
          introHtml: `<strong>${userName}</strong>${userEmail ? ` (${userEmail})` : ""} has reserved a court (Booking #${booking.id}):`,
          ctaLabel: "View Bookings",
        }),
      }).catch(err => {
        console.error(`Admin email send failed for ${normalizedEmail}:`, err.message);
        return null;
      });
    });

    // 2. Send booking confirmation email to the client who booked
    if (userEmail) {
      emailPromises.push(
        sendEmail({
          to: userEmail,
          subject: `✅ Court Booking Confirmed: ${courtName} (${date})`,
          text: `Hi ${userName},\n\nYour reservation for ${courtName} on ${date} at ${timeSlot} (${duration || 60} mins) is confirmed! (Booking #${booking.id})\nVenue: ${courtVenue}\nAmount: PKR ${formattedAmount} (${paymentMethodLabel} - ${paymentStatusLabel})\n\nView your bookings: ${bookingsUrl}\n\nSee you on court!\nPadel Pulse Team`,
          html: buildBookingEmailHtml({
            ...sharedEmailFields,
            heading: "Booking Confirmed! 🎾",
            introHtml: `Hi <strong>${userName}</strong>, your court reservation is confirmed (Booking #${booking.id}):`,
            ctaLabel: "View My Bookings",
          }),
        }).catch(err => {
          console.error(`Client email send failed for ${userEmail}:`, err.message);
          return null;
        })
      );
    }

    await Promise.all(emailPromises);

    if (adminRes.rows.length > 0 && court) {
      await Promise.all(
        adminRes.rows.map((admin) =>
          createNotification({
            userId: admin.id,
            title: "Court Booked",
            message: `New court booking #${booking.id} on ${date} (${timeSlot}) for ${courtName} at ${courtVenue}`,
            type: "court_booked",
            referenceId: booking.id,
          })
        )
      );
    }

    return res.status(201).json({
      message: "Court booked successfully",
      booking,
    });
  } catch (error) {
    await client?.query("ROLLBACK").catch(() => {});
    console.error("Court booking error:", error);
    return res.status(500).json({ message: "Failed to book court" });
  } finally {
    client?.release();
  }
};

export const getAllBookings = async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT 
        cb.*,
        c.name as court_name,
        c.venue as court_venue,
        c.image_url as court_image,
        c.price as court_price,
        c.environment as court_environment,
        c.surface as court_surface,
        u.name as user_name,
        u.email as user_email
      FROM court_bookings cb
      LEFT JOIN courts c ON cb.court_id = c.id
      LEFT JOIN users u ON cb.user_id = u.id
      ORDER BY cb.created_at DESC
    `);
    return res.status(200).json(result.rows);
  } catch (error) {
    console.error("getAllBookings error:", error);
    return res.status(500).json({ message: "Failed to fetch bookings" });
  }
};

export const getMyBookings = async (req, res) => {
  try {
    const { userId } = req.params;
    const result = await pool.query(`
      SELECT 
        cb.*,
        c.name as court_name,
        c.venue as court_venue,
        c.image_url as court_image,
        c.price as court_price,
        c.environment as court_environment,
        c.surface as court_surface
      FROM court_bookings cb
      LEFT JOIN courts c ON cb.court_id = c.id
      WHERE cb.user_id = $1
      ORDER BY cb.created_at DESC
    `, [userId]);
    return res.status(200).json(result.rows);
  } catch (error) {
    console.error("getMyBookings error:", error);
    return res.status(500).json({ message: "Failed to fetch bookings" });
  }
};

export const getBookingsByCourtId = async (req, res) => {
  try {
    const { id } = req.params;

    if (!id) {
      return res.status(400).json({ message: "Court ID is required" });
    }

    // Public: only what is needed to show free slots, never who booked them.
    // The mobile app uses user_id to recognise its own booking.
    const result = await pool.query(`
      SELECT id, court_id, user_id, date, time_slot, duration, status
      FROM court_bookings
      WHERE court_id = $1
      ORDER BY created_at DESC
    `, [id]);
    return res.status(200).json(result.rows);
  } catch (error) {
    console.error("getBookingsByCourtId error:", error);
    return res.status(500).json({ message: "Failed to fetch bookings" });
  }
}

// Admins may change any booking; players only their own.
const OWNER_CLAUSE = "($2::boolean OR user_id = $3)";
const ownerParams = (req) => [req.user.role === "admin", req.user.id];

export const cancelBooking = async (req, res) => {
  try {
    const { id } = req.params;
    const { cancelReason } = req.body || {};

    let query = "UPDATE court_bookings SET status = 'cancelled' WHERE id = $1 AND " + OWNER_CLAUSE + " RETURNING *";
    let params = [id, ...ownerParams(req)];

    if (cancelReason && cancelReason.trim()) {
      query = "UPDATE court_bookings SET status = 'cancelled', cancel_reason = $4 WHERE id = $1 AND " + OWNER_CLAUSE + " RETURNING *";
      params = [id, ...ownerParams(req), cancelReason.trim()];
    }

    const result = await pool.query(query, params);
    if (result.rows.length === 0) {
      return res.status(404).json({ message: "Booking not found" });
    }
    return res.status(200).json({ message: "Booking cancelled successfully", booking: result.rows[0] });
  } catch (error) {
    console.error("Cancel booking error:", error);
    return res.status(500).json({ message: "Failed to cancel booking" });
  }
};

export const deleteBooking = async (req, res) => {
  try {
    const { id } = req.params;
    const result = await pool.query(
      "DELETE FROM court_bookings WHERE id = $1 RETURNING *",
      [id]
    );
    if (result.rows.length === 0) {
      return res.status(404).json({ message: "Booking not found" });
    }
    return res.status(200).json({ message: "Booking deleted successfully", booking: result.rows[0] });
  } catch (error) {
    console.error("Delete booking error:", error);
    return res.status(500).json({ message: "Failed to delete booking" });
  }
};

export const addCancelReason = async (req, res) => {
  try {
    const { id } = req.params;
    const { cancelReason } = req.body;
    const result = await pool.query(
      `UPDATE court_bookings SET cancel_reason = $4 WHERE id = $1 AND ${OWNER_CLAUSE} RETURNING *`,
      [id, ...ownerParams(req), cancelReason]
    );
    if (result.rows.length === 0) {
      return res.status(404).json({ message: "Booking not found" });
    }
    return res.status(200).json({ message: "Cancel reason added successfully", booking: result.rows[0] });
  } catch (error) {
    console.error("Add cancel reason error:", error);
    return res.status(500).json({ message: "Failed to add cancel reason" });
  }
};
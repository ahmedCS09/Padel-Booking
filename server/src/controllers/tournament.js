import pool from "../config/db.js"
import Joi from "joi"
import jwt from "jsonwebtoken"
import cloudinary from "../config/cloudinary.js";
import { sendEmail } from "../config/sendEmail.js";
import { createNotification } from "../services/notificationService.js";

const tournamentSchema = Joi.object({
    title: Joi.string().trim().min(3).max(100).required(),
    description: Joi.string().trim().max(1000).allow("", null).optional(),
    imageUrl: Joi.string().uri().allow("", null).optional(),
    imagePublicId: Joi.string().allow("", null).optional(),
    startDate: Joi.date().iso().required(),
    endDate: Joi.date().iso().min(Joi.ref("startDate")).required(),
    venue: Joi.string().trim().max(255).allow("", null).optional(),
    latitude: Joi.number().min(-90).max(90).allow(null).optional(),
    longitude: Joi.number().min(-180).max(180).allow(null).optional(),
    category: Joi.string().trim().max(50).allow("", null).optional(),
    level: Joi.string().trim().max(50).allow("", null).optional(),
    prize: Joi.string().trim().max(100).allow("", null).optional(),
    entryFee: Joi.string().trim().max(100).allow("", null).optional(),
    maxTeams: Joi.number().integer().min(2).max(128).optional(),
    format: Joi.string().trim().max(100).allow("", null).optional(),
    status: Joi.string().trim().max(50).allow("", null).optional(),
    statusColor: Joi.string().trim().max(50).allow("", null).optional(),
});

const updateTournamentSchema = Joi.object({
    title: Joi.string().trim().min(3).max(100).optional(),
    description: Joi.string().trim().max(1000).allow("", null).optional(),
    imageUrl: Joi.string().uri().allow("", null).optional(),
    imagePublicId: Joi.string().allow("", null).optional(),
    startDate: Joi.date().iso().optional(),
    endDate: Joi.date().iso().optional(),
    venue: Joi.string().trim().max(255).allow("", null).optional(),
    latitude: Joi.number().min(-90).max(90).allow(null).optional(),
    longitude: Joi.number().min(-180).max(180).allow(null).optional(),
    category: Joi.string().trim().max(50).allow("", null).optional(),
    level: Joi.string().trim().max(50).allow("", null).optional(),
    prize: Joi.string().trim().max(100).allow("", null).optional(),
    entryFee: Joi.string().trim().max(100).allow("", null).optional(),
    maxTeams: Joi.number().integer().min(2).max(128).optional(),
    format: Joi.string().trim().max(100).allow("", null).optional(),
    status: Joi.string().trim().max(50).allow("", null).optional(),
    statusColor: Joi.string().trim().max(50).allow("", null).optional(),
}).min(1);

const STATUS_COLOR_MAP = {
    "Registration Open": "bg-emerald-500",
    "Upcoming": "bg-blue-500",
    "Ongoing": "bg-amber-500",
    "Completed": "bg-slate-600",
    "Cancelled": "bg-red-500",
};

const inviteSchema = Joi.object({
    emails: Joi.array()
        .items(Joi.string().trim().email().required())
        .min(1)
        .max(3)
        .unique((a, b) => a.toLowerCase() === b.toLowerCase())
        .required(),

    tournamentId: Joi.number().integer().positive().required(),
    inviterId: Joi.number().integer().positive().optional().allow(null)
});

export const createTournament = async (req, res) => {
    try {
        const { error } = tournamentSchema.validate(req.body);
        if (error) {
            return res.status(400).json({
                message: "Validation failed",
                errors: error.details.map((err) => err.message),
            });
        }

        const {
            title,
            description,
            imageUrl,
            imagePublicId,
            startDate,
            endDate,
            venue,
            latitude,
            longitude,
            category,
            level,
            prize,
            entryFee,
            maxTeams
        } = req.body;

        const response = await pool.query(
            `INSERT INTO tournaments (
                title, description, image_url, image_public_id, start_date, end_date,
                venue, latitude, longitude, category, level, prize, entry_fee, max_teams
             ) 
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14) 
             RETURNING *`,
            [
                title,
                description || null,
                imageUrl || null,
                imagePublicId || null,
                startDate,
                endDate,
                venue || "Center Court Arena - Downtown",
                latitude ?? null,
                longitude ?? null,
                category || "knockout",
                level || "open",
                prize || "PKR 100,000 Cash Pool",
                entryFee || "PKR 5,000 / team",
                maxTeams || 16
            ]
        );
        res.status(201).json({ message: "Tournament created successfully", tournament: response.rows[0] });
    }
    catch (error) {
        console.error("createTournament error:", error);
        res.status(500).json({ message: "Failed to create tournament" });
    }
}

export const getAllTournaments = async (req, res) => {
    try {
        const response = await pool.query(`SELECT * FROM tournaments ORDER BY id DESC`);
        res.status(200).json({ message: "Tournaments fetched successfully", tournaments: response.rows });
    }
    catch (error) {
        console.error("getAllTournaments error:", error);
        res.status(500).json({ message: "Failed to fetch tournaments" });
    }
}

export const updateTournament = async (req, res) => {
    try {
        if (req.user?.role !== "admin") {
            return res.status(403).json({ message: "Admin access required to update tournaments" });
        }

        const tournamentId = Number(req.params.id);
        if (!Number.isInteger(tournamentId) || tournamentId <= 0) {
            return res.status(400).json({ message: "Invalid tournament ID" });
        }

        const { error, value } = updateTournamentSchema.validate(req.body);
        if (error) {
            return res.status(400).json({
                message: "Validation failed",
                errors: error.details.map((err) => err.message),
            });
        }

        const existingRes = await pool.query("SELECT * FROM tournaments WHERE id = $1", [tournamentId]);
        if (existingRes.rows.length === 0) {
            return res.status(404).json({ message: "Tournament not found" });
        }

        const existing = existingRes.rows[0];
        const nextStart = value.startDate ? new Date(value.startDate) : new Date(existing.start_date);
        const nextEnd = value.endDate ? new Date(value.endDate) : new Date(existing.end_date);
        if (nextEnd < nextStart) {
            return res.status(400).json({ message: "End date must be on or after start date" });
        }

        const nextStatus = value.status !== undefined ? value.status : existing.status;
        const nextStatusColor = value.statusColor !== undefined
            ? value.statusColor
            : (value.status && STATUS_COLOR_MAP[value.status]) || existing.status_color;

        const hasImageUrl = Object.prototype.hasOwnProperty.call(value, "imageUrl");
        const hasImagePublicId = Object.prototype.hasOwnProperty.call(value, "imagePublicId");

        const updatedRes = await pool.query(
            `UPDATE tournaments
             SET title = $1,
                 description = $2,
                 image_url = $3,
                 image_public_id = $4,
                 start_date = $5,
                 end_date = $6,
                 venue = $7,
                 latitude = $8,
                 longitude = $9,
                 category = $10,
                 level = $11,
                 prize = $12,
                 entry_fee = $13,
                 max_teams = $14,
                 format = $15,
                 status = $16,
                 status_color = $17
             WHERE id = $18
             RETURNING *`,
            [
                value.title ?? existing.title,
                value.description !== undefined ? (value.description || null) : existing.description,
                hasImageUrl ? (value.imageUrl || null) : existing.image_url,
                hasImagePublicId ? (value.imagePublicId || null) : existing.image_public_id,
                nextStart.toISOString(),
                nextEnd.toISOString(),
                value.venue !== undefined ? (value.venue || existing.venue) : existing.venue,
                value.latitude !== undefined ? value.latitude : existing.latitude,
                value.longitude !== undefined ? value.longitude : existing.longitude,
                value.category ?? existing.category,
                value.level ?? existing.level,
                value.prize !== undefined ? (value.prize || existing.prize) : existing.prize,
                value.entryFee !== undefined ? (value.entryFee || existing.entry_fee) : existing.entry_fee,
                value.maxTeams ?? existing.max_teams,
                value.format ?? existing.format,
                nextStatus,
                nextStatusColor,
                tournamentId,
            ]
        );

        return res.status(200).json({
            message: "Tournament updated successfully",
            tournament: updatedRes.rows[0],
        });
    } catch (error) {
        console.error("updateTournament error:", error);
        return res.status(500).json({ message: "Failed to update tournament" });
    }
};

export const deleteTournament = async (req, res) => {
    try {
        if (req.user?.role !== "admin") {
            return res.status(403).json({ message: "Admin access required to delete tournaments" });
        }

        const tournamentId = Number(req.params.id);
        if (!Number.isInteger(tournamentId) || tournamentId <= 0) {
            return res.status(400).json({ message: "Invalid tournament ID" });
        }

        const deletedRes = await pool.query(
            "DELETE FROM tournaments WHERE id = $1 RETURNING *",
            [tournamentId]
        );

        if (deletedRes.rows.length === 0) {
            return res.status(404).json({ message: "Tournament not found" });
        }

        const deleted = deletedRes.rows[0];
        if (deleted.image_public_id) {
            cloudinary.uploader.destroy(deleted.image_public_id).catch((err) => {
                console.warn("Cloudinary delete skipped:", err.message);
            });
        }

        return res.status(200).json({
            message: "Tournament deleted successfully",
            tournament: deleted,
        });
    } catch (error) {
        console.error("deleteTournament error:", error);
        return res.status(500).json({ message: "Failed to delete tournament" });
    }
};


export const sendTournamentInvites = async (req, res) => {
    try {
        const { error, value } = inviteSchema.validate(req.body);
        if (error) {
            return res.status(400).json({
                message: "Validation failed",
                errors: error.details.map(err => err.message)
            });
        }

        const { emails, tournamentId } = value;
        const inviterId = req.user.id;

        // 1. Check whether tournament exists
        const tournamentRes = await pool.query(
            "SELECT id, title, venue, entry_fee FROM tournaments WHERE id = $1",
            [tournamentId]
        );

        if (tournamentRes.rows.length === 0) {
            return res.status(404).json({ message: "Tournament not found" });
        }

        const tournament = tournamentRes.rows[0];

        // 2. Store invitations in database
        const insertedInvites = [];
        for (const email of emails) {
            const normalizedEmail = email.trim().toLowerCase();
            const insertRes = await pool.query(
                `INSERT INTO tournament_invites (tournament_id, invited_email, inviter_id, status)
                 VALUES ($1, $2, $3, 'sent')
                 ON CONFLICT (tournament_id, invited_email)
                 DO UPDATE SET status = 'sent', inviter_id = COALESCE(EXCLUDED.inviter_id, tournament_invites.inviter_id), created_at = CURRENT_TIMESTAMP
                 RETURNING *`,
                [tournamentId, normalizedEmail, inviterId || null]
            );

            await pool.query(
                `DELETE FROM tournament_approvals
                 WHERE tournament_id = $1 AND LOWER(TRIM(invited_email)) = $2`,
                [tournamentId, normalizedEmail]
            );

            if (insertRes.rows.length > 0) {
                insertedInvites.push(insertRes.rows[0]);
            }
        }

        const clientUrl = process.env.CLIENT_URL || "http://localhost:5173";
        const apiUrl = process.env.API_URL || "http://localhost:3000/api";
        const tournamentUrl = `${clientUrl}/tournaments`;

        // 3. Send email to each invited teammate (safely in parallel)
        const emailPromises = emails.map(email => {
            const normalizedEmail = email.trim().toLowerCase();
            const inviterParam = inviterId ? `&inviterId=${inviterId}` : "";
            const confirmLink = `${apiUrl}/tournament/confirmInvite?tournamentId=${tournamentId}&email=${encodeURIComponent(normalizedEmail)}${inviterParam}`;

            return sendEmail({
                to: normalizedEmail,
                subject: `🎾 Action Required: Confirm Roster Spot for ${tournament.title}!`,
                text: `Hello!\n\nYou have been invited to team up for ${tournament.title}.\nVenue: ${tournament.venue || "Center Court Arena"}\n\nPlease confirm your participation by clicking the link below:\n${confirmLink}\n\nView tournament details: ${tournamentUrl}\n\nBest regards,\nPadel Pulse Team`,
                html: `
                    <div style="font-family: Arial, sans-serif; padding: 24px; color: #1e293b; max-width: 520px; border: 1px solid #e2e8f0; border-radius: 16px; margin: 0 auto;">
                        <h2 style="color: #059669; margin-top: 0;">You're Invited to Compete! 🎾</h2>
                        <p style="font-size: 15px; line-height: 1.5; color: #334155;">
                            Your teammate invited you to represent your team in the upcoming tournament:
                        </p>
                        
                        <div style="background: #f8fafc; border-left: 4px solid #059669; padding: 14px 18px; margin: 18px 0; border-radius: 4px;">
                            <h3 style="margin: 0 0 6px 0; color: #0f172a; font-size: 17px;">${tournament.title}</h3>
                            <p style="margin: 0; font-size: 13px; color: #64748b;">📍 ${tournament.venue || "Center Court Arena"}</p>
                            ${tournament.entry_fee ? `<p style="margin: 4px 0 0 0; font-size: 13px; color: #059669; font-weight: bold;">🎟️ Entry: ${tournament.entry_fee}</p>` : ""}
                        </div>

                        <p style="font-size: 13px; color: #475569; margin-bottom: 20px;">
                            Once all team members confirm their spot, your team captain can proceed with entry checkout.
                        </p>

                        <div style="margin: 24px 0; text-align: center;">
                            <a href="${confirmLink}" style="background: #059669; color: #ffffff; padding: 14px 28px; text-decoration: none; border-radius: 12px; font-weight: 700; font-size: 15px; display: inline-block; box-shadow: 0 4px 12px rgba(5, 150, 105, 0.3);">
                                ✅ Confirm My Roster Spot
                            </a>
                        </div>

                        <div style="text-align: center; margin-top: 14px;">
                            <a href="${tournamentUrl}" style="color: #64748b; font-size: 13px; text-decoration: underline;">
                                View Tournament Details
                            </a>
                        </div>

                        <p style="margin-top: 32px; font-size: 12px; color: #94a3b8; border-top: 1px solid #f1f5f9; padding-top: 14px;">
                            Best regards,<br/>Padel Pulse Tournament Circuit
                        </p>
                    </div>
                `
            }).catch(err => {
                console.error(`Email send failed for ${normalizedEmail}:`, err.message);
                return null;
            });
        });

        await Promise.all(emailPromises);

        return res.status(200).json({
            message: "Tournament invites sent successfully",
            emails,
            invites: insertedInvites
        });
    } catch (error) {
        console.error("sendTournamentInvites error:", error);
        return res.status(500).json({ message: "Failed to send invites" });
    }
};

export const confirmInvite = async (req, res) => {
    try {
        const tournamentId = req.query?.tournamentId || req.body?.tournamentId;
        const email = req.query?.email || req.body?.email;
        const inviterId = req.query?.inviterId || req.body?.inviterId;

        if (!tournamentId || !email) {
            return res.status(400).json({ message: "tournamentId and email are required" });
        }

        const normalizedEmail = email.trim().toLowerCase();

        // 1. Verify tournament exists
        const tourRes = await pool.query("SELECT id, title FROM tournaments WHERE id = $1", [tournamentId]);
        if (tourRes.rows.length === 0) {
            return res.status(404).json({ message: "Tournament not found" });
        }
        const tournament = tourRes.rows[0];

        // 2. Fetch inviterId from tournament_invites if not provided
        const parsedInviterId = inviterId ? Number(inviterId) : null;
        let effectiveInviterId = Number.isInteger(parsedInviterId) && parsedInviterId > 0 ? parsedInviterId : null;
        if (!effectiveInviterId) {
            const inviteRecord = await pool.query(
                "SELECT inviter_id FROM tournament_invites WHERE tournament_id = $1 AND invited_email = $2",
                [tournamentId, normalizedEmail]
            );
            if (inviteRecord.rows.length > 0) {
                effectiveInviterId = inviteRecord.rows[0].inviter_id;
            }
        }

        // 3. Upsert into tournament_approvals table
        const approvalRes = await pool.query(
            `INSERT INTO tournament_approvals (tournament_id, inviter_id, invited_email, status)
             VALUES ($1, $2, $3, 'confirmed')
             ON CONFLICT (tournament_id, invited_email)
             DO UPDATE SET status = 'confirmed', confirmed_at = CURRENT_TIMESTAMP
             RETURNING *`,
            [tournamentId, effectiveInviterId, normalizedEmail]
        );

        // 4. Update status in tournament_invites
        await pool.query(
            `UPDATE tournament_invites 
             SET status = 'confirmed' 
             WHERE tournament_id = $1 AND invited_email = $2`,
            [tournamentId, normalizedEmail]
        );

        const userRes = await pool.query(`SELECT id, name FROM users WHERE LOWER(email) = $1`, [normalizedEmail])
        const existingUser = userRes.rows[0]

        if (effectiveInviterId) {
            const accepterName = userRes.rows[0]?.name || normalizedEmail;

            await createNotification({ userId: effectiveInviterId, title: "Invite Accepted", message: `${accepterName} has accepted your invite for ${tournament?.title}`, type: "invite_accepted", referenceId: Number(tournamentId) })
        }

        const clientUrl = (process.env.CLIENT_URL || "https://padel-booking-frontend.onrender.com")
            .split(",")[0]
            .trim()
            .replace(/\/+$/, "");

        // If accessed via GET (clicked from email), redirect user to frontend with query params
        if (req.method === "GET") {
            const targetPath = `/tournaments?confirmed=true&tournament=${encodeURIComponent(tournament.title)}&email=${encodeURIComponent(normalizedEmail)}`;

            if (existingUser) {
                let isSameUserLoggedIn = false;
                const token = req.cookies?.jwt;
                if (token) {
                    try {
                        const decoded = jwt.verify(token, process.env.JWT_SECRET);
                        if (decoded?.id === existingUser.id) {
                            isSameUserLoggedIn = true;
                        }
                    } catch {
                        // Invalid or expired cookie -> send to login
                    }
                }

                if (isSameUserLoggedIn) {
                    return res.redirect(`${clientUrl}${targetPath}`);
                }

                return res.redirect(
                    `${clientUrl}/login?email=${encodeURIComponent(normalizedEmail)}&inviteConfirmed=true&redirect=${encodeURIComponent(targetPath)}`
                );
            }

            // Unregistered user -> send to login/signup page with email & return URL
            const loginUrl = `${clientUrl}/login?email=${encodeURIComponent(normalizedEmail)}&inviteConfirmed=true&unregistered=true&redirect=${encodeURIComponent(targetPath)}`;
            return res.redirect(loginUrl);
        }

        return res.status(200).json({
            message: "Invite confirmed successfully",
            approval: approvalRes.rows[0]
        });
    } catch (error) {
        console.error("confirmInvite error:", error);
        return res.status(500).json({ message: "Failed to confirm invite" });
    }
};

export const getTeamApprovalStatus = async (req, res) => {
    try {
        const { tournamentId, userId } = req.query;

        if (!tournamentId || !userId) {
            return res.status(400).json({ message: "tournamentId and userId are required" });
        }

        // 1. Get all invites sent by this user for this tournament
        const invitesRes = await pool.query(
            `SELECT id, invited_email, status, created_at 
             FROM tournament_invites 
             WHERE tournament_id = $1 AND inviter_id = $2
             ORDER BY id ASC`,
            [tournamentId, userId]
        );

        // 2. Get all approvals confirmed for this user's team
        const approvalsRes = await pool.query(
            `SELECT id, invited_email, status, confirmed_at 
             FROM tournament_approvals 
             WHERE tournament_id = $1 AND inviter_id = $2
             ORDER BY id ASC`,
            [tournamentId, userId]
        );

        // 3. Check if team already registered and paid
        const regRes = await pool.query(
            `SELECT * FROM tournament_registrations 
             WHERE tournament_id = $1 AND user_id = $2`,
            [tournamentId, userId]
        );

        const invites = invitesRes.rows;
        const approvals = approvalsRes.rows;
        const registration = regRes.rows[0] || null;

        const totalInvited = invites.length;
        const confirmedEmails = new Set(
            approvals
                .filter(approval => approval.status === "confirmed")
                .map(approval => approval.invited_email.trim().toLowerCase())
        );

        // A stale approval must not confirm an invite that is pending or was removed.
        const confirmedCount = invites.filter(
            invite =>
                invite.status === "confirmed" &&
                confirmedEmails.has(invite.invited_email.trim().toLowerCase())
        ).length;
        const allConfirmed = totalInvited > 0 && confirmedCount >= totalInvited;
        const isPaid = !!registration;

        return res.status(200).json({
            hasInvites: totalInvited > 0,
            totalInvited,
            confirmedCount,
            allConfirmed,
            isPaid,
            invites,
            approvals,
            registration
        });
    } catch (error) {
        console.error("getTeamApprovalStatus error:", error);
        return res.status(500).json({ message: "Failed to get team approval status" });
    }
};
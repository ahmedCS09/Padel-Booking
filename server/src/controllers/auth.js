import joi from "joi"
import pool from "../config/db.js"
import bcrypt from "bcrypt"
import jwt from "jsonwebtoken"

const registerSchema = joi.object({
    name: joi.string().required().min(3),

    email: joi.string().email().required(),

    password: joi.string().min(6).required(),

    role: joi.string()
        .valid("user", "admin")
        .required(),

    adminCode: joi.when("role", {
        is: "admin",
        then: joi.string().required().messages({
            "string.empty": "Admin code is required",
            "any.required": "Admin code is required"
        }),
        otherwise: joi.string().optional().allow("")
    })
});

const loginSchema = joi.object({
    email: joi.string().email().required(),
    password: joi.string().min(6).required(),
    rememberMe: joi.boolean().default(false)
})

export const registerUser = async (req, res) => {
    try {
        const { error } = registerSchema.validate(req.body)
        if (error) {
            return res.status(400).json({ message: error.details[0].message })
        }

        const { name, email, password } = req.body

        const existingUser = await pool.query("SELECT * FROM users WHERE email = $1", [email.toLowerCase()])
        if (existingUser.rows.length > 0) {
            return res.status(400).json({ message: "User already exists" })
        }
        const saltRounds = Number(process.env.SALT_ROUNDS) || 10
        const hashedPassword = await bcrypt.hash(password, saltRounds)
        
        let role = "user";
        let adminCode = null;
        if (req.body.role === "admin") {
            adminCode = req.body.adminCode;
            if (!adminCode) {
                return res.status(400).json({ message: "Admin code is required" });
            }
            if (adminCode !== process.env.ADMIN_CODE) {
                return res.status(400).json({ message: "Invalid admin code" });
            }
            role = "admin";
        }

        const result = await pool.query(
            `INSERT INTO users (name, email, password, role) 
            VALUES ($1, $2, $3, $4) 
            RETURNING id, name, email, role`,
            [name, email.toLowerCase(), hashedPassword, role]
        )
        const { password: _, ...userData } = result.rows[0]

        res.status(201).json({ message: "User registered successfully", user: userData })
    } catch (error) {
        console.log(error)
        res.status(500).json({ message: "Internal server error" })
    }
}

export const loginUser = async (req, res) => {
    try {
        const { error } = loginSchema.validate(req.body)
        if (error) {
            return res.status(400).json({ message: error.details[0].message })
        }

        const { email, password, rememberMe } = req.body

        const user = await pool.query("SELECT * FROM users WHERE email = $1", [email.toLowerCase()])
        if (user.rows.length === 0) {
            return res.status(400).json({ message: "User not found" })
        }

        const isPasswordValid = await bcrypt.compare(password, user.rows[0].password)
        if (!isPasswordValid) {
            return res.status(400).json({ message: "Invalid password" })
        }

        const payload = {
            id: user.rows[0].id,
            email: user.rows[0].email,
            role: user.rows[0].role,
            rememberMe: rememberMe
        }

        let expiresIn
        if (rememberMe) {
            expiresIn = "7d"
        } else {
            expiresIn = "1d"
        }

        const token = jwt.sign(payload, process.env.JWT_SECRET, { expiresIn: expiresIn })

        const isProduction = process.env.NODE_ENV === "production"

        res.cookie("jwt", token, {
            httpOnly: true,
            secure: isProduction,
            sameSite: isProduction ? "none" : "lax",
            maxAge: expiresIn === "7d" ? 7 * 24 * 60 * 60 * 1000 : 1 * 24 * 60 * 60 * 1000
        })

        const { password: _, ...userData } = user.rows[0]

        res.status(200).json({ message: "User logged in successfully", user: userData })
    } catch (error) {
        console.log(error)
        res.status(500).json({ message: "Internal server error" })
    }
}

export const getCurrentUser = async (req, res) => {
    try {
        const id = req.user.id;

        const user = await pool.query('SELECT id, name, email, role, "imageUrl", "imagePublicId" FROM users WHERE id = $1', [id])
        if (user.rows.length === 0) {
            return res.status(400).json({ message: "User not found" })
        }

        res.status(200).json({ message: "User found successfully", user: user.rows[0] })
    }
    catch (error) {
        console.log(error)
        res.status(500).json({ message: "Internal server error" })
    }
}

export const logoutUser = async (req, res) => {
    try {
        const isProduction = process.env.NODE_ENV === "production"

        // Clear the cookie with the matching options used when setting it
        res.clearCookie("jwt", {
            httpOnly: true,
            secure: isProduction,
            sameSite: isProduction ? "none" : "lax"
        });

        res.status(200).json({ message: "User logged out successfully" })
    } catch (error) {
        console.log(error)
        res.status(500).json({ message: "Internal server error" })
    }
}

export const getAllUsers = async (req, res) => {
    try {
        const response = await pool.query("SELECT id, name, email, role FROM users ORDER BY id ASC");
        res.status(200).json({ message: "Users fetched successfully", users: response.rows });
    } catch (error) {
        console.error("getAllUsers error:", error);
        res.status(500).json({ message: "Internal server error" });
    }
}

export const updateProfile = async (req, res) => {
    try {
        const userId = req.user?.id || req.body.userId;
        const { name, email, imageUrl, imagePublicId } = req.body;

        if (!userId) {
            return res.status(401).json({ message: "Unauthorized. User ID is required." });
        }

        if (!name || !name.trim()) {
            return res.status(400).json({ message: "Full name is required." });
        }

        if (!email || !email.trim()) {
            return res.status(400).json({ message: "Email address is required." });
        }

        const normalizedEmail = email.trim().toLowerCase();

        // Check if new email is already used by another user
        const existingEmail = await pool.query(
            "SELECT id FROM users WHERE email = $1 AND id != $2",
            [normalizedEmail, userId]
        );
        if (existingEmail.rows.length > 0) {
            return res.status(400).json({ message: "This email address is already in use by another account." });
        }

        const result = await pool.query(
            `UPDATE users 
             SET name = $1, 
                 email = $2, 
                 "imageUrl" = COALESCE($3, "imageUrl"), 
                 "imagePublicId" = COALESCE($4, "imagePublicId")
             WHERE id = $5 
             RETURNING id, name, email, role, "imageUrl", "imagePublicId"`,
            [name.trim(), normalizedEmail, imageUrl || null, imagePublicId || null, userId]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({ message: "User not found." });
        }

        return res.status(200).json({
            message: "Profile updated successfully",
            user: result.rows[0]
        });
    } catch (error) {
        console.error("updateProfile error:", error);
        return res.status(500).json({ message: "Failed to update profile." });
    }
}

const { neon } = require("@neondatabase/serverless");
const bcrypt = require("bcryptjs");
const { SignJWT } = require("jose");

module.exports = async function handler(req, res) {
    if (req.method !== "POST") {
        return res.status(405).json({
            success: false,
            message: "Method not allowed"
        });
    }

    try {
        if (!process.env.DATABASE_URL || !process.env.SESSION_SECRET) {
            return res.status(500).json({
                success: false,
                message: "Server configuration is missing."
            });
        }

        const sql = neon(process.env.DATABASE_URL);
        const { email, password } = req.body || {};

        if (!email || !password) {
            return res.status(400).json({
                success: false,
                message: "Email and password are required."
            });
        }

        const admins = await sql`
            SELECT id, email, password_hash
            FROM admins
            WHERE email = ${email.trim().toLowerCase()}
            LIMIT 1
        `;

        if (admins.length === 0) {
            return res.status(401).json({
                success: false,
                message: "Invalid email or password."
            });
        }

        const admin = admins[0];
        const validPassword = await bcrypt.compare(
            password,
            admin.password_hash
        );

        if (!validPassword) {
            return res.status(401).json({
                success: false,
                message: "Invalid email or password."
            });
        }

        const secret = new TextEncoder().encode(
            process.env.SESSION_SECRET
        );

        const token = await new SignJWT({
            adminId: admin.id,
            email: admin.email
        })
            .setProtectedHeader({ alg: "HS256" })
            .setIssuedAt()
            .setExpirationTime("8h")
            .sign(secret);

        res.setHeader(
            "Set-Cookie",
            `session=${token}; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=28800`
        );

        return res.status(200).json({
            success: true,
            message: "Login successful."
        });

    } catch (error) {
        console.error("Login error:", error);

        return res.status(500).json({
            success: false,
            message: "Server error. Please try again."
        });
    }
};

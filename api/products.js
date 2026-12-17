
const { neon } = require("@neondatabase/serverless");
const { jwtVerify } = require("jose");

async function verifySession(req) {
    const cookie = req.headers.cookie || "";
    const match = cookie.match(/(?:^|;\s*)session=([^;]+)/);

    if (!match || !process.env.SESSION_SECRET) {
        return false;
    }

    try {
        const secret = new TextEncoder().encode(
            process.env.SESSION_SECRET
        );

        const { payload } = await jwtVerify(
            decodeURIComponent(match[1]),
            secret
        );

        return payload.adminId ? payload : false;

    } catch {
        return false;
    }
}

module.exports = async function handler(req, res) {

    const admin = await verifySession(req);

    if (!admin) {
        return res.status(401).json({
            success: false,
            message: "Please login first."
        });
    }

    if (req.method !== "GET") {
        return res.status(405).json({
            success: false,
            message: "Method not allowed."
        });
    }

    try {
        const sql = neon(process.env.DATABASE_URL);

        const products = await sql`
            SELECT
                id,
                product_name,
                sku,
                category,
                brand,
                supplier,
                purchase_price,
                selling_price,
                quantity,
                status,
                description,
                CASE
                    WHEN image_data IS NOT NULL
                    THEN 'data:' || image_mime || ';base64,' ||
                         encode(image_data, 'base64')
                    ELSE NULL
                END AS image
            FROM products
            ORDER BY id DESC
        `;

        return res.status(200).json({
            success: true,
            products
        });

    } catch (error) {
        console.error("Products error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to load products."
        });
    }
};

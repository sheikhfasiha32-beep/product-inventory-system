
const { neon } = require("@neondatabase/serverless");
const { jwtVerify } = require("jose");

async function verifySession(req) {
    const cookie = req.headers.cookie || "";
    const match = cookie.match(/(?:^|;\s*)session=([^;]+)/);

    if (!match || !process.env.SESSION_SECRET) return false;

    try {
        const secret = new TextEncoder().encode(process.env.SESSION_SECRET);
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

    const sql = neon(process.env.DATABASE_URL);

    try {
        // VIEW ONE PRODUCT
        if (req.method === "GET") {
            const id = Number(req.query.id);

            if (!Number.isInteger(id) || id <= 0) {
                return res.status(400).json({
                    success: false,
                    message: "Valid product ID required."
                });
            }

            const result = await sql`
                SELECT *,
                    CASE
                        WHEN image_data IS NOT NULL
                        THEN 'data:' || image_mime || ';base64,' ||
                             encode(image_data, 'base64')
                        ELSE NULL
                    END AS image
                FROM products
                WHERE id = ${id}
                LIMIT 1
            `;

            if (!result.length) {
                return res.status(404).json({
                    success: false,
                    message: "Product not found."
                });
            }

            return res.status(200).json({
                success: true,
                product: result[0]
            });
        }

        // ADD PRODUCT
        if (req.method === "POST") {
            const {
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
                imageBase64,
                imageMime
            } = req.body || {};

            if (
                !product_name || !sku || !category ||
                !brand || !supplier || !status
            ) {
                return res.status(400).json({
                    success: false,
                    message: "Please complete all required fields."
                });
            }

            const purchase = Number(purchase_price);
            const selling = Number(selling_price);
            const stock = Number(quantity);

            if (
                !Number.isFinite(purchase) || purchase < 0 ||
                !Number.isFinite(selling) || selling < 0 ||
                !Number.isInteger(stock) || stock < 0
            ) {
                return res.status(400).json({
                    success: false,
                    message: "Enter valid prices and quantity."
                });
            }

            if (imageBase64) {
                const allowed = ["image/jpeg", "image/png", "image/webp"];

                if (
                    !allowed.includes(imageMime) ||
                    !/^[A-Za-z0-9+/]+={0,2}$/.test(imageBase64) ||
                    Buffer.from(imageBase64, "base64").length > 512000
                ) {
                    return res.status(400).json({
                        success: false,
                        message: "Invalid image or image exceeds 500 KB."
                    });
                }
            }

            const result = await sql`
                INSERT INTO products (
                    product_name, sku, category, brand, supplier,
                    purchase_price, selling_price, quantity,
                    status, description, image_data, image_mime
                )
                VALUES (
                    ${product_name.trim()},
                    ${sku.trim()},
                    ${category.trim()},
                    ${brand.trim()},
                    ${supplier.trim()},
                    ${purchase},
                    ${selling},
                    ${stock},
                    ${status},
                    ${description || ""},
                    ${imageBase64 ? Buffer.from(imageBase64, "base64") : null},
                    ${imageBase64 ? imageMime : null}
                )
                RETURNING id
            `;

            return res.status(201).json({
                success: true,
                message: "Product added successfully.",
                id: result[0].id
            });
        }

        // EDIT PRODUCT
        if (req.method === "PUT") {
            const {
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
                imageBase64,
                imageMime
            } = req.body || {};

            const productId = Number(id);
            const purchase = Number(purchase_price);
            const selling = Number(selling_price);
            const stock = Number(quantity);

            if (!Number.isInteger(productId) || productId <= 0) {
                return res.status(400).json({
                    success: false,
                    message: "Valid product ID required."
                });
            }

            if (
                !product_name || !sku || !category ||
                !brand || !supplier || !status ||
                !Number.isFinite(purchase) || purchase < 0 ||
                !Number.isFinite(selling) || selling < 0 ||
                !Number.isInteger(stock) || stock < 0
            ) {
                return res.status(400).json({
                    success: false,
                    message: "Please enter valid product details."
                });
            }

            if (imageBase64) {
                const allowed = ["image/jpeg", "image/png", "image/webp"];

                if (
                    !allowed.includes(imageMime) ||
                    !/^[A-Za-z0-9+/]+={0,2}$/.test(imageBase64) ||
                    Buffer.from(imageBase64, "base64").length > 512000
                ) {
                    return res.status(400).json({
                        success: false,
                        message: "Invalid image or image exceeds 500 KB."
                    });
                }
            }

            let result;

            if (imageBase64) {
                result = await sql`
                    UPDATE products SET
                        product_name = ${product_name.trim()},
                        sku = ${sku.trim()},
                        category = ${category.trim()},
                        brand = ${brand.trim()},
                        supplier = ${supplier.trim()},
                        purchase_price = ${purchase},
                        selling_price = ${selling},
                        quantity = ${stock},
                        status = ${status},
                        description = ${description || ""},
                        image_data = ${Buffer.from(imageBase64, "base64")},
                        image_mime = ${imageMime}
                    WHERE id = ${productId}
                    RETURNING id
                `;
            } else {
                result = await sql`
                    UPDATE products SET
                        product_name = ${product_name.trim()},
                        sku = ${sku.trim()},
                        category = ${category.trim()},
                        brand = ${brand.trim()},
                        supplier = ${supplier.trim()},
                        purchase_price = ${purchase},
                        selling_price = ${selling},
                        quantity = ${stock},
                        status = ${status},
                        description = ${description || ""}
                    WHERE id = ${productId}
                    RETURNING id
                `;
            }

            if (!result.length) {
                return res.status(404).json({
                    success: false,
                    message: "Product not found."
                });
            }

            return res.status(200).json({
                success: true,
                message: "Product updated successfully."
            });
        }

        // DELETE PRODUCT
        if (req.method === "DELETE") {
            const id = Number(req.query.id);

            if (!Number.isInteger(id) || id <= 0) {
                return res.status(400).json({
                    success: false,
                    message: "Valid product ID required."
                });
            }

            const result = await sql`
                DELETE FROM products
                WHERE id = ${id}
                RETURNING id
            `;

            if (!result.length) {
                return res.status(404).json({
                    success: false,
                    message: "Product not found."
                });
            }

            return res.status(200).json({
                success: true,
                message: "Product deleted successfully."
            });
        }

        return res.status(405).json({
            success: false,
            message: "Method not allowed."
        });

    } catch (error) {
        console.error("Product API error:", error);

        return res.status(500).json({
            success: false,
            message: "Something went wrong."
        });
    }
};

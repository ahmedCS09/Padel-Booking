import joi from "joi";
import pool from "../config/db.js";

const productSchema = joi.object({
    name: joi.string().required().min(2),
    price: joi.number().required().min(0),
    category: joi.string().required(),
    quantity: joi.number().required().min(0),
    imageUrl: joi.string().allow("", null).optional(),
    imagePublicId: joi.string().allow("", null).optional(),
    description: joi.string().allow("", null).optional()
}).unknown(true);

export const createProduct = async (req, res) => {
    try {
        const { error } = productSchema.validate(req.body);
        if (error) {
            return res.status(400).json({ message: error.details[0].message });
        }
        const { name, price, category, quantity, imageUrl, description, imagePublicId } = req.body;

        const result = await pool.query(
            `INSERT INTO products (name, price, category, quantity, image_url, image_public_id, description)
             VALUES ($1, $2, $3, $4, $5, $6, $7)
             RETURNING *`,
            [name, price, category, quantity, imageUrl || null, imagePublicId || null, description || null]
        );

        return res.status(201).json({
            message: "Product added successfully",
            product: result.rows[0],
        });
    } catch (error) {
        console.error("Error creating product:", error);

        return res.status(500).json({
            message: error.message || "Failed to add Product",
        });
    }
};

export const getAllProducts = async (req, res) => {
    try {
        const result = await pool.query("SELECT * FROM products ORDER BY created_at DESC");
        return res.status(200).json(result.rows);
    } catch (error) {
        console.error("Error fetching products:", error);
        return res.status(500).json({ message: "Failed to fetch products" });
    }
};

export const getProductById = async (req, res) => {
    try {
        const { id } = req.params;
        const result = await pool.query("SELECT * FROM products WHERE id = $1", [id]);
        if (result.rows.length === 0) {
            return res.status(404).json({ message: "Product not found" });
        }
        return res.status(200).json(result.rows[0]);
    } catch (error) {
        console.error("Error fetching product:", error);
        return res.status(500).json({ message: "Failed to fetch product" });
    }
};

export const updateProduct = async (req, res) => {
    try {
        const { id } = req.params;
        const { name, price, category, quantity, imageUrl, imagePublicId, description } = req.body;
        if (quantity !== undefined && quantity !== null && (
            !Number.isInteger(Number(quantity)) || Number(quantity) < 0
        )) {
            return res.status(400).json({ message: "Quantity must be a whole number of 0 or more" });
        }

        const result = await pool.query(
            `UPDATE products
             SET name = COALESCE($1, name),
                 price = COALESCE($2, price),
                 category = COALESCE($3, category),
                 image_url = COALESCE($4, image_url),
                 image_public_id = COALESCE($5, image_public_id),
                 description = COALESCE($6, description),
                 quantity = COALESCE($7, quantity)
             WHERE id = $8
             RETURNING *`,
            [name, price, category, imageUrl, imagePublicId, description, quantity, id]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({ message: "Product not found" });
        }

        return res.status(200).json({
            message: "Product updated successfully",
            product: result.rows[0]
        });
    } catch (error) {
        console.error("Error updating product:", error);
        return res.status(500).json({ message: "Failed to update product" });
    }
};

export const deleteProduct = async (req, res) => {
    try {
        const { id } = req.params;
        const result = await pool.query("DELETE FROM products WHERE id = $1 RETURNING *", [id]);
        if (result.rows.length === 0) {
            return res.status(404).json({ message: "Product not found" });
        }
        return res.status(200).json({ message: "Product deleted successfully" });
    } catch (error) {
        console.error("Error deleting product:", error);
        return res.status(500).json({ message: "Failed to delete product" });
    }
};

export const addToCart = async (req, res) => {
    try {
        const { userId, productName, productId, productPrice } = req.body;

        if (!userId || !productId) {
            return res.status(400).json({ message: "User ID and Product ID are required" });
        }

        const result = await pool.query(
            `INSERT INTO cart (user_id, product_name, product_id, product_price)
             SELECT $1, $2, $3, $4
             WHERE EXISTS (
                 SELECT 1 FROM products WHERE id = $3 AND quantity >= 1
             )
             ON CONFLICT (user_id, product_id)
             DO UPDATE SET
                 quantity = cart.quantity + 1,
                 product_name = EXCLUDED.product_name,
                 product_price = EXCLUDED.product_price
             WHERE cart.quantity < (
                 SELECT quantity FROM products WHERE id = EXCLUDED.product_id
             )
             RETURNING *`,
            [userId, productName, productId, productPrice]
        );

        if (result.rows.length === 0) {
            return res.status(409).json({
                message: "This product is out of stock or your cart already has the available quantity."
            });
        }

        return res.status(201).json({
            message: "Product added to cart successfully",
            cartItem: result.rows[0],
        });
    } catch (error) {
        console.error("Error adding to cart:", error);
        return res.status(500).json({
            message: "Failed to add to cart",
            error: error.message
        });
    }
};

export const getCartItems = async (req, res) => {
    try {
        const userId = req.query.userId || req.params.userId;
        if (!userId) {
            return res.status(400).json({ message: "User ID is required" });
        }

        const result = await pool.query(
            `SELECT
                c.id,
                c.user_id,
                c.product_id,
                c.quantity,
                p.name,
                p.price,
                p.category,
                p.image_url,
                p.description
             FROM cart c
             JOIN products p ON c.product_id = p.id
             WHERE c.user_id = $1
             ORDER BY c.created_at DESC`,
            [userId]
        );
        return res.status(200).json(result.rows);
    } catch (error) {
        console.error("Error fetching cart items:", error);
        return res.status(500).json({ message: "Failed to fetch cart items", error: error.message });
    }
};

export const removeFromCart = async (req, res) => {
    try {
        const { id } = req.params;
        const result = await pool.query("DELETE FROM cart WHERE id = $1 AND user_id = $2 RETURNING *", [id, req.user.id]);
        if (result.rows.length === 0) {
            return res.status(404).json({ message: "Cart item not found" });
        }
        return res.status(200).json({ message: "Item removed from cart" });
    } catch (error) {
        console.error("Error removing cart item:", error);
        return res.status(500).json({ message: "Failed to remove item from cart" });
    }
};

export const updateCartQuantity = async (req, res) => {
    try {
        const { id } = req.params;
        const { quantity } = req.body;

        const qty = parseInt(quantity, 10);
        if (isNaN(qty) || qty <= 0) {
            await pool.query("DELETE FROM cart WHERE id = $1 AND user_id = $2", [id, req.user.id]);
            return res.status(200).json({ message: "Item removed from cart" });
        }

        const result = await pool.query(
            `UPDATE cart AS c
             SET quantity = $1
             FROM products AS p
             WHERE c.id = $2
               AND c.user_id = $3
               AND p.id = c.product_id
               AND p.quantity >= $1
             RETURNING c.*`,
            [qty, id, req.user.id]
        );
        if (result.rows.length === 0) {
            return res.status(409).json({ message: "Requested quantity exceeds available stock." });
        }
        return res.status(200).json({ message: "Cart updated", cartItem: result.rows[0] });
    } catch (error) {
        console.error("Error updating cart quantity:", error);
        return res.status(500).json({ message: "Failed to update cart" });
    }
};

export const updateProductQuantity = async (req, res) => {
    try {
        const { id } = req.params;
        
        const productRes = await pool.query(`UPDATE products SET quantity = quantity - 1 WHERE id = $1 AND quantity > 0 RETURNING *`, [id]);
        if (productRes.rows.length === 0) {
            return res.status(400).json({ message: "Product is out of stock or does not exist" });
        }

        return res.status(200).json({ message: "Product quantity updated", product: productRes.rows[0] });
    } catch (error) {
        console.error("Error updating product quantity:", error);
        return res.status(500).json({ message: "Failed to update product quantity" });
    }
};
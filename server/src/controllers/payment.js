import Stripe from "stripe";
import pool from "../config/db.js";
import Joi from "joi";
import { sendEmail } from "../config/sendEmail.js";
import { isSlotTaken } from "../utils/bookingSlots.js";
import { getBookingPrice } from "../utils/courtPricing.js";

const CODSchema = Joi.object({
    name: Joi.string().trim().min(2).max(100).required(),
    email: Joi.string().trim().email().required(),
    address: Joi.string().trim().min(5).max(255).required(),
    phone: Joi.string().trim().pattern(/^[0-9+\-\s()]{7,20}$/).required(),
    city: Joi.string().trim().min(2).max(100).required(),
    postalCode: Joi.string().trim().max(20).allow("", null).optional(), status: Joi.string().valid("pending", "paid", "shipped", "delivered", "cancelled").default("pending")
});

export default CODSchema;

const getStripe = () => {
    const key = process.env.STRIPE_SECRET_KEY;
    if (!key) return null;
    return new Stripe(key);
};

const notifyOrderAdmins = async ({ orderId, totalAmount, paymentMethod, status }) => {
    try {
        const { rows: admins } = await pool.query(
            "SELECT email FROM users WHERE role = $1",
            ["admin"]
        );
        const recipients = admins.filter((admin) => admin.email?.trim());
        const results = await Promise.allSettled(
            recipients.map(({ email }) =>
                sendEmail({
                    to: email,
                    subject: `New ${paymentMethod} Order (#${orderId})`,
                    text: `A new order has been placed.\nOrder ID: ${orderId}\nPayment method: ${paymentMethod}\nAmount: PKR ${Number(totalAmount).toLocaleString()}\nStatus: ${status}`
                })
            )
        );
        const failedCount = results.filter((result) => result.status === "rejected").length;
        if (failedCount > 0) {
            console.error(`Admin order email failed for ${failedCount} recipient(s) for order #${orderId}.`);
        }
    } catch (error) {
        console.error(`Order #${orderId} was saved, but admin email notifications failed:`, error);
    }
};

const findInsufficientStock = (cartItems) =>
    cartItems.find((item) => {
        const available = Number(item.available_quantity);
        const requested = Number(item.quantity);
        return !Number.isInteger(available) || available < 1 ||
            !Number.isInteger(requested) || requested < 1 || available < requested;
    });

export const createPaymentIntent = async (req, res) => {
    try {
        const stripe = getStripe();
        if (!stripe) {
            return res.status(500).json({ message: "Stripe is not configured. Missing STRIPE_SECRET_KEY in server .env" });
        }
        const { userId } = req.body;

        const { rows: cartItems } = await pool.query(
            `SELECT c.product_id, c.quantity, p.price, p.name AS product_name,
                    p.quantity AS available_quantity
             FROM cart c
             JOIN products p ON c.product_id = p.id
             WHERE c.user_id = $1`,
            [userId]
        );

        if (!cartItems.length) {
            return res.status(400).json({ message: "Cart is empty" });
        }

        const unavailableItem = findInsufficientStock(cartItems);
        if (unavailableItem) {
            return res.status(409).json({
                message: `${unavailableItem.product_name} does not have enough stock available.`
            });
        }

        const amountInPaisa = cartItems.reduce(
            (sum, item) => sum + Math.round(Number(item.price) * 100) * Number(item.quantity),
            0
        );

        const paymentIntent = await stripe.paymentIntents.create({
            amount: amountInPaisa,
            currency: "pkr",
            metadata: { userId: String(userId) },
            automatic_payment_methods: { enabled: true },
        });

        return res.status(200).json({ clientSecret: paymentIntent.client_secret });
    } catch (error) {
        console.error("Create PaymentIntent error:", error);
        return res.status(500).json({ message: "Failed to initialize payment" });
    }
};

export const confirmStripeOrder = async (req, res) => {
    const { userId, paymentIntentId } = req.body;

    if (!userId || !paymentIntentId) {
        return res.status(400).json({ message: "Missing userId or paymentIntentId" });
    }

    const client = await pool.connect();
    try {
        const stripe = getStripe();
        if (!stripe) {
            return res.status(500).json({ message: "Stripe is not configured" });
        }
        // 1. Verify directly with Stripe that payment succeeded
        const intent = await stripe.paymentIntents.retrieve(paymentIntentId);
        if (intent.status !== "succeeded") {
            return res.status(400).json({ message: "Payment not completed" });
        }
        if (intent.metadata?.type || intent.metadata?.userId !== String(userId)) {
            return res.status(400).json({ message: "This payment does not match the order" });
        }

        await client.query("BEGIN");

        // 2. Fetch user's cart items
        const { rows: cartItems } = await client.query(
            `SELECT c.product_id, c.quantity, p.price, p.name AS product_name,
                    p.quantity AS available_quantity
             FROM cart c
             JOIN products p ON c.product_id = p.id
             WHERE c.user_id = $1`,
            [userId]
        );

        if (!cartItems.length) {
            await client.query("ROLLBACK");
            return res.status(400).json({ message: "Cart is already empty" });
        }

        const unavailableItem = findInsufficientStock(cartItems);
        if (unavailableItem) {
            await client.query("ROLLBACK");
            try {
                await stripe.refunds.create(
                    { payment_intent: intent.id },
                    { idempotencyKey: `out-of-stock-${intent.id}` }
                );
            } catch (refundError) {
                console.error("Out-of-stock Stripe refund failed:", refundError);
                return res.status(500).json({
                    message: "The item is out of stock and the payment refund could not be confirmed. Please contact support."
                });
            }
            return res.status(409).json({
                message: `${unavailableItem.product_name} is no longer available. Your payment has been refunded.`
            });
        }

        const totalAmount = (intent.amount / 100).toFixed(2);

        // 3. Save order (idempotent via UNIQUE paymentIntentId)
        const orderRes = await client.query(
            `INSERT INTO orders (user_id, total_amount, stripe_payment_intent_id, status)
             VALUES ($1, $2, $3, 'paid')
             ON CONFLICT (stripe_payment_intent_id) DO NOTHING
             RETURNING id`,
            [userId, totalAmount, intent.id]
        );

        if (orderRes.rows.length > 0) {
            const orderId = orderRes.rows[0].id;
            for (const item of cartItems) {
                await client.query(
                    `INSERT INTO order_items (order_id, product_id, product_name, quantity, price)
                     VALUES ($1, $2, $3, $4, $5)`,
                    [orderId, item.product_id, item.product_name || item.name, item.quantity, item.price]
                );
            }
            // 4. Clear cart
            await client.query("DELETE FROM cart WHERE user_id = $1", [userId]);
        }

        await client.query("COMMIT");

        if (orderRes.rows.length > 0) {
            try {
                const { rows: userRows } = await pool.query(
                    "SELECT name, email FROM users WHERE id = $1",
                    [userId]
                );
                const user = userRows[0];

                if (user?.email) {
                    await sendEmail({
                        to: user.email,
                        subject: `Payment Receipt & Order #${orderRes.rows[0].id}`,
                        html: `
                                    <p>Hi ${user.name || "there"},</p>
                                    <p>We have received your payment for order <strong>#${orderRes.rows[0].id}</strong>.</p>
                                    <p><strong>Total Paid:</strong> PKR ${Number(totalAmount).toLocaleString()}</p>
                                `,
                    });
                }
            } catch (emailErr) {
                console.error("Stripe order email failed:", emailErr);
            }

            await notifyOrderAdmins({
                orderId: orderRes.rows[0].id,
                totalAmount,
                paymentMethod: "Stripe",
                status: "paid"
            });
        }

        return res.status(200).json({ message: "Order confirmed" });
    } catch (error) {
        await client.query("ROLLBACK");
        console.error("Confirm order error:", error);
        return res.status(500).json({ message: "Failed to save order", error: error.message });
    } finally {
        client.release();
    }
};

export const handleStripeWebhook = async (req, res) => {
    const sig = req.headers["stripe-signature"];
    const stripe = getStripe();
    if (!stripe) {
        return res.status(500).send("Stripe is not configured");
    }
    let event;

    try {
        event = stripe.webhooks.constructEvent(
            req.body,
            sig,
            process.env.STRIPE_WEBHOOK_SECRET
        );
    } catch (err) {
        return res.status(400).send(`Webhook Error: ${err.message}`);
    }

    if (event.type === "payment_intent.succeeded") {
        const intent = event.data.object;
        const userId = intent.metadata?.userId;

        // Court and tournament payments set a type; only shop orders use the cart.
        if (userId && !intent.metadata?.type) {
            const client = await pool.connect();
            try {
                await client.query("BEGIN");

                const { rows: cartItems } = await client.query(
                    `SELECT c.product_id, c.quantity, p.price, p.name AS product_name,
                            p.quantity AS available_quantity
                     FROM cart c
                     JOIN products p ON c.product_id = p.id
                     WHERE c.user_id = $1`,
                    [userId]
                );

                if (cartItems.length > 0) {
                    const totalAmount = (intent.amount / 100).toFixed(2);

                    const orderRes = await client.query(
                        `INSERT INTO orders (user_id, total_amount, stripe_payment_intent_id, status)
                         VALUES ($1, $2, $3, 'paid')
                         ON CONFLICT (stripe_payment_intent_id) DO NOTHING
                         RETURNING id`,
                        [userId, totalAmount, intent.id]
                    );

                    if (orderRes.rows.length > 0) {
                        const orderId = orderRes.rows[0].id;
                        for (const item of cartItems) {
                            await client.query(
                                `INSERT INTO order_items (order_id, product_id, product_name, quantity, price)
                                 VALUES ($1, $2, $3, $4, $5)`,
                                [orderId, item.product_id, item.product_name || item.name, item.quantity, item.price]
                            );
                        }
                        await client.query("DELETE FROM cart WHERE user_id = $1", [userId]);
                    }
                }

                await client.query("COMMIT");
            } catch (err) {
                await client.query("ROLLBACK");
                console.error("Order fulfillment failed:", err);
                return res.status(500).json({ error: "Fulfillment failed" });
            } finally {
                client.release();
            }
        }
    }

    return res.status(200).json({ received: true });
};

export const createOrderCOD = async (req, res) => {
    const client = await pool.connect();
    try {
        const { userId, name, email, phone, address, city, postalCode } = req.body;

        if (!userId) {
            return res.status(400).json({ message: "User ID is required" });
        }

        const { error } = CODSchema.validate({ name, email, phone, address, city, postalCode });
        if (error) {
            return res.status(400).json({ message: error.details[0].message });
        }

        await client.query("BEGIN");

        // 1. Fetch user's cart items
        const { rows: cartItems } = await client.query(
            `SELECT c.product_id, c.quantity, p.price, p.name AS product_name,
                    p.quantity AS available_quantity
             FROM cart c
             JOIN products p ON c.product_id = p.id
             WHERE c.user_id = $1`,
            [userId]
        );

        if (!cartItems.length) {
            await client.query("ROLLBACK");
            return res.status(400).json({ message: "Cart is empty" });
        }

        const unavailableItem = findInsufficientStock(cartItems);
        if (unavailableItem) {
            await client.query("ROLLBACK");
            return res.status(409).json({
                message: `${unavailableItem.product_name} does not have enough stock available.`
            });
        }

        const totalAmount = cartItems.reduce(
            (sum, item) => sum + Number(item.price) * Number(item.quantity),
            0
        );

        // 2. Insert order
        const orderRes = await client.query(
            `INSERT INTO orders (user_id, total_amount, payment_method, status, name, email, phone, address, city, postal_code)
             VALUES ($1, $2, 'cod', 'pending', $3, $4, $5, $6, $7, $8)
             RETURNING *`,
            [userId, totalAmount, name, email, phone, address, city, postalCode || null]
        );

        const order = orderRes.rows[0];

        // 3. Insert order items
        for (const item of cartItems) {
            await client.query(
                `INSERT INTO order_items (order_id, product_id, product_name, quantity, price)
                 VALUES ($1, $2, $3, $4, $5)`,
                [order.id, item.product_id, item.product_name || item.name, item.quantity, item.price]
            );
        }

        // 4. Clear cart
        await client.query("DELETE FROM cart WHERE user_id = $1", [userId]);

        await client.query("COMMIT");

        try {
            await sendEmail({
                to: email,
                subject: `Order Confirmed (#${order.id})`,
                html: `
                    <p>Hi ${name},</p>
                    <p>Your Cash on Delivery order <strong>#${order.id}</strong> has been placed.</p>
                    <p><strong>Total Amount:</strong> PKR ${Number(order.total_amount).toLocaleString()}</p>
                    <p><strong>Delivery Address:</strong> ${address}, ${city}</p>
                    <p><strong>Status:</strong> ${order.status}</p>
                    <p>Thank you for shopping with us!</p>
                    <p>Padel Pulse Team</p>
                `,
            });
        } catch (emailErr) {
            console.error("COD confirmation email failed:", emailErr);
        }

        await notifyOrderAdmins({
            orderId: order.id,
            totalAmount: order.total_amount,
            paymentMethod: "Cash on Delivery",
            status: order.status
        });

        return res.status(201).json({
            message: "COD order placed successfully",
            order,
        });
    } catch (error) {
        await client.query("ROLLBACK");
        console.error("Create COD order error:", error);
        return res.status(500).json({
            message: "Failed to place COD order",
            error: error.message,
        });
    } finally {
        client.release();
    }
};

export const updateStatus = async (req, res) => {
    const orderId = req.params.orderId || req.body.orderId;
    const { status } = req.body;
    const isAdmin = req.user?.role === "admin";

    const parsedOrderId = Number(orderId);
    if (!Number.isInteger(parsedOrderId) || parsedOrderId <= 0) {
        return res.status(400).json({ message: "Invalid order ID." });
    }

    const allowedStatuses = ["shipped", "delivered", "cancelled", "pending", "paid"];
    if (!status || !allowedStatuses.includes(status)) {
        return res.status(400).json({ message: "Invalid order status" });
    }

    if (status === "cancelled" && isAdmin) {
        return res.status(403).json({ message: "Admins cannot cancel orders." });
    }

    if (status !== "cancelled" && !isAdmin) {
        return res.status(403).json({ message: "Admin access required to update order status." });
    }

    const client = await pool.connect();
    try {
        await client.query("BEGIN");

        const orderRes = await client.query(
            `SELECT id, user_id, status, stripe_payment_intent_id
             FROM orders
             WHERE id = $1
             FOR UPDATE`,
            [parsedOrderId]
        );
        if (orderRes.rows.length === 0) {
            await client.query("ROLLBACK");
            return res.status(404).json({ message: "Order not found" });
        }

        const order = orderRes.rows[0];
        const currentStatus = order.status;

        if (!isAdmin && Number(order.user_id) !== Number(req.user?.id)) {
            await client.query("ROLLBACK");
            return res.status(403).json({ message: "You can only cancel your own orders." });
        }

        if (currentStatus === "cancelled") {
            if (status === "cancelled") {
                await client.query("COMMIT");
                return res.status(200).json({ message: "Order is already cancelled.", order });
            }
            await client.query("ROLLBACK");
            return res.status(409).json({ message: "A cancelled order cannot be reopened." });
        }

        if (currentStatus === "delivered" && status !== "delivered") {
            await client.query("ROLLBACK");
            return res.status(409).json({ message: "A delivered order cannot be moved to another status." });
        }

        if (status === "cancelled" && !["pending", "paid"].includes(currentStatus)) {
            await client.query("ROLLBACK");
            return res.status(409).json({ message: "Only pending or paid orders can be cancelled." });
        }

        if (status === "cancelled" && order.stripe_payment_intent_id) {
            const stripe = getStripe();
            if (!stripe) {
                await client.query("ROLLBACK");
                return res.status(503).json({ message: "Stripe is unavailable; the order was not cancelled." });
            }

            try {
                const refund = await stripe.refunds.create(
                    { payment_intent: order.stripe_payment_intent_id },
                    { idempotencyKey: `order-cancel-${parsedOrderId}` }
                );
                if (refund.status === "failed" || refund.status === "canceled") {
                    await client.query("ROLLBACK");
                    return res.status(502).json({ message: "Stripe could not refund this order, so it was not cancelled." });
                }
            } catch (refundError) {
                await client.query("ROLLBACK");
                console.error(`Stripe refund failed for order #${parsedOrderId}:`, refundError);
                return res.status(502).json({ message: "Stripe refund failed; the order was not cancelled." });
            }
        }

        if (status === "delivered" && currentStatus !== "delivered") {
            const { rows: orderItems } = await client.query(
                `SELECT product_id, SUM(quantity)::INTEGER AS quantity
                 FROM order_items
                 WHERE order_id = $1
                 GROUP BY product_id`,
                [parsedOrderId]
            );

            if (orderItems.length === 0) {
                await client.query("ROLLBACK");
                return res.status(409).json({ message: "This order has no product items to deliver." });
            }

            for (const item of orderItems) {
                const productRes = await client.query(
                    `UPDATE products
                     SET quantity = quantity - $1
                     WHERE id = $2 AND quantity >= $1
                     RETURNING id`,
                    [item.quantity, item.product_id]
                );

                if (productRes.rows.length === 0) {
                    await client.query("ROLLBACK");
                    return res.status(409).json({
                        message: `Product ${item.product_id} is missing or has insufficient stock.`
                    });
                }
            }
        }

        const result = await client.query(
            `UPDATE orders
             SET status = $1
             WHERE id = $2
             RETURNING *`,
            [status, parsedOrderId]
        );
        await client.query("COMMIT");

        if (currentStatus !== status && (status === "shipped" || status === "delivered")) {
            try {
                const userRes = await pool.query(
                    `SELECT COALESCE(NULLIF(o.name, ''), u.name) AS name,
                            COALESCE(NULLIF(o.email, ''), u.email) AS email
                     FROM orders o
                     LEFT JOIN users u ON u.id = o.user_id
                     WHERE o.id = $1`,
                    [parsedOrderId]
                );
                const customer = userRes.rows[0];

                if (customer?.email) {
                    const statusMessage = status === "shipped"
                        ? "Your order has shipped from our warehouse."
                        : "Your order has been delivered to your address.";

                    await sendEmail({
                        to: customer.email,
                        subject: `Order #${result.rows[0].id} ${status}`,
                        text: `Hi ${customer.name || "there"},\n\n${statusMessage}\n\nThank you for shopping with us!\nPadel Pulse Team`
                    });
                }
            } catch (emailError) {
                console.error(
                    `Order #${parsedOrderId} status was updated, but its email notification failed:`,
                    emailError
                );
            }
        }

        return res.status(200).json({ message: "Order status updated", order: result.rows[0] });
    } catch (error) {
        await client.query("ROLLBACK");
        console.error("Update status error:", error);
        return res.status(500).json({ message: "Failed to update order status" });
    } finally {
        client.release();
    }
};

export const getAllOrders = async (req, res) => {
    try {
        const response = await pool.query(
            `SELECT * FROM orders ORDER BY created_at DESC`
        );
        return res.status(200).json(response.rows);
    } catch (error) {
        console.error(error);
        return res.status(500).json({ message: "Failed to fetch orders" });
    }
};

export const getMyOrders = async (req, res) => {
    try {
        // Use req.params.userId (for GET /orders/:userId) or req.user?.id if using auth middleware
        const userId = req.params.userId || req.body?.userId;

        if (!userId) {
            return res.status(400).json({ message: "User ID is required" });
        }

        const response = await pool.query(
            `SELECT * FROM orders WHERE user_id = $1 ORDER BY created_at DESC`,
            [userId]
        );
        return res.status(200).json(response.rows);
    } catch (error) {
        console.error(error);
        return res.status(500).json({ message: "Failed to fetch your orders" });
    }
};

export const getOrderById = async (req, res) => {
    try {
        const orderId = req.params.orderId || req.body?.orderId;

        const orderRes = await pool.query(
            `SELECT * FROM orders WHERE id = $1`,
            [orderId]
        );
        const isAllowed = req.user.role === "admin" ||
            Number(orderRes.rows[0]?.user_id) === Number(req.user.id);
        if (orderRes.rows.length === 0 || !isAllowed) {
            return res.status(404).json({ message: "Order not found" });
        }

        const itemsRes = await pool.query(
            `SELECT product_id, product_name, quantity, price
             FROM order_items
             WHERE order_id = $1`,
            [orderId]
        );

        return res.status(200).json({ ...orderRes.rows[0], items: itemsRes.rows });
    } catch (error) {
        console.error(error);
        return res.status(500).json({ message: "Failed to fetch order" });
    }
};

export const createCourtPaymentIntent = async (req, res) => {
    try {
        const { userId, courtId, totalPrice } = req.body;
        const amount = Number(totalPrice);

        if (!courtId || !Number.isFinite(amount) || amount <= 0) {
            return res.status(400).json({ message: "courtId and a valid totalPrice are required" });
        }

        const stripe = getStripe();
        if (!stripe) {
            return res.status(500).json({ message: "Stripe is not configured. Missing STRIPE_SECRET_KEY in server .env" });
        }

        const courtRes = await pool.query("SELECT id FROM courts WHERE id = $1", [courtId]);
        if (!courtRes.rows.length) {
            return res.status(404).json({ message: "Court not found" });
        }

        const amountInPaise = Math.round(amount * 100);
        const totalAmount = (amountInPaise / 100).toFixed(2);

        const paymentIntent = await stripe.paymentIntents.create({
            amount: amountInPaise,
            currency: "pkr",
            metadata: {
                type: "court_booking",
                userId: String(userId || ""),
                courtId: String(courtId)
            },
            automatic_payment_methods: { enabled: true },
        });

        return res.status(200).json({
            clientSecret: paymentIntent.client_secret,
            paymentIntentId: paymentIntent.id,
            totalAmount
        });
    } catch (error) {
        console.error("Create court payment intent error:", error);
        return res.status(500).json({ message: error.message || "Failed to initialize court payment" });
    }
};

export const confirmStripeCourtBooking = async (req, res) => {
    const { userId, courtId, paymentIntentId, bookingData } = req.body;

    if (!paymentIntentId || !courtId) {
        return res.status(400).json({ message: "Missing required booking details or paymentIntentId" });
    }

    const client = await pool.connect();

    try {
        const stripe = getStripe();
        if (!stripe) {
            return res.status(500).json({ message: "Stripe is not configured" });
        }

        // 1. Verify directly with Stripe that payment succeeded
        const intent = await stripe.paymentIntents.retrieve(paymentIntentId, {
            expand: ["latest_charge"]
        });
        if (intent.status !== "succeeded") {
            return res.status(400).json({ message: "Payment has not succeeded" });
        }
        if (
            intent.metadata?.type !== "court_booking" ||
            intent.metadata?.courtId !== String(courtId) ||
            intent.metadata?.userId !== String(userId || "")
        ) {
            return res.status(400).json({ message: "This payment does not match the booking" });
        }
        if (intent.latest_charge?.refunded) {
            return res.status(409).json({ message: "This payment was already refunded. Please book again." });
        }

        const totalAmount = (intent.amount / 100).toFixed(2);
        const { date, timeSlot, duration, matchType, gender, ageRange, playerLimit, skillLevel } = bookingData || {};
        if (!date || !timeSlot) {
            return res.status(400).json({ message: "Booking date and time slot are required" });
        }

        await client.query("BEGIN");

        const slotTaken = await isSlotTaken(client, { courtId, date, timeSlot });

        // The same payment may be confirmed again if the first reply was lost
        const existing = await client.query(
            "SELECT * FROM court_bookings WHERE stripe_payment_intent_id = $1",
            [intent.id]
        );
        if (existing.rows.length > 0) {
            await client.query("ROLLBACK");
            return res.status(200).json({
                message: "Court booking already confirmed",
                booking: existing.rows[0]
            });
        }

        // The amount was chosen by the client, so check it against the real price
        const price = getBookingPrice(date, timeSlot);
        const isWrongAmount = price === null || intent.amount !== price * 100;

        if (slotTaken || isWrongAmount) {
            const reason = slotTaken
                ? "This slot was just booked by someone else"
                : "The amount paid does not match the price of this slot";
            await client.query("ROLLBACK");
            try {
                await stripe.refunds.create(
                    { payment_intent: intent.id },
                    { idempotencyKey: `slot-taken-${intent.id}` }
                );
            } catch (refundError) {
                console.error("Rejected booking Stripe refund failed:", refundError);
                return res.status(500).json({
                    message: `${reason} and the refund could not be confirmed. Please contact support.`
                });
            }
            return res.status(409).json({
                message: `${reason}. Your payment has been refunded.`
            });
        }

        // 2. Insert confirmed paid booking
        const result = await client.query(
            `INSERT INTO court_bookings
     (user_id, court_id, date, time_slot, duration, match_type, gender, age_range, player_limit, skill_level, status, payment_method, payment_status, total_price, stripe_payment_intent_id)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, 'confirmed', 'card', 'paid', $11, $12)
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
                totalAmount,
                intent.id
            ]
        );

        await client.query("COMMIT");

        try {
            const [userRes, adminRes] = await Promise.all([
                pool.query("SELECT name, email FROM users WHERE id = $1", [userId]),
                pool.query("SELECT email FROM users WHERE role = $1", ["admin"])
            ]);
            const bookingId = result.rows[0].id;
            const user = userRes.rows[0];
            const emails = [];

            if (user?.email) {
                emails.push({
                    recipientType: "customer",
                    message: {
                        to: user.email,
                        subject: `Court Booking Confirmed (#${bookingId})`,
                        text: `Dear ${user.name || "Player"}, your court booking has been confirmed. Booking ID: ${bookingId}`
                    }
                });
            }

            for (const admin of adminRes.rows) {
                if (!admin.email) continue;
                emails.push({
                    recipientType: "admin",
                    message: {
                        to: admin.email,
                        subject: `New Court Booking (#${bookingId})`,
                        text: `A new court booking has been made. Booking ID: ${bookingId}`
                    }
                });
            }

            const results = await Promise.allSettled(
                emails.map(({ message }) => sendEmail(message))
            );
            results.forEach((emailResult, index) => {
                if (emailResult.status === "rejected") {
                    console.error(
                        `Court booking ${emails[index].recipientType} email failed:`,
                        emailResult.reason
                    );
                }
            });
        } catch (notificationError) {
            console.error(
                "Court booking was saved, but email notifications could not be sent:",
                notificationError
            );
        }

        return res.status(201).json({
            message: "Court booked and paid successfully",
            booking: result.rows[0]
        });
    } catch (error) {
        console.error("Confirm court booking error:", error);
        await client.query("ROLLBACK");

        return res.status(500).json({
            message: "Failed to confirm court booking",
            error: error.message
        });
    } finally {
        client.release();
    }
};

export const createTournamentPaymentIntent = async (req, res) => {
    try {
        const stripe = getStripe();
        if (!stripe) {
            return res.status(500).json({ message: "Stripe is not configured. Missing STRIPE_SECRET_KEY in server .env" });
        }
        const { userId, tournamentId } = req.body;

        if (!userId || !tournamentId) {
            return res.status(400).json({ message: "userId and tournamentId are required" });
        }

        const tourRes = await pool.query("SELECT id, title, entry_fee FROM tournaments WHERE id = $1", [tournamentId]);
        if (!tourRes.rows.length) {
            return res.status(404).json({ message: "Tournament not found" });
        }

        const tournament = tourRes.rows[0];

        // Check whether user is already registered
        const existingReg = await pool.query(
            `SELECT id, payment_status
             FROM tournament_registrations
             WHERE tournament_id = $1 AND user_id = $2`,
            [tournamentId, userId]
        );

        if (existingReg.rows.length > 0) {
            return res.status(409).json({
                message: "You are already registered for this tournament."
            });
        }

        // Parse fee digits from e.g. "PKR 5,000 / team"
        const rawFee = String(tournament.entry_fee ?? "").replace(/[^0-9]/g, "");
        const totalFee = Number(rawFee);
        const amountInPaise = Math.round(totalFee * 100);

        const paymentIntent = await stripe.paymentIntents.create({
            amount: amountInPaise,
            currency: "pkr",
            metadata: {
                type: "tournament_registration",
                userId: String(userId),
                tournamentId: String(tournamentId)
            },
            automatic_payment_methods: { enabled: true },
        });

        return res.status(200).json({
            clientSecret: paymentIntent.client_secret,
            paymentIntentId: paymentIntent.id,
            totalAmount: totalFee
        });
    } catch (error) {
        console.error("Create tournament payment intent error:", error);
        return res.status(500).json({ message: error.message || "Failed to initialize tournament payment" });
    }
};

export const confirmStripeTournamentPayment = async (req, res) => {
    const { userId, tournamentId, paymentIntentId } = req.body;

    if (!userId || !tournamentId || !paymentIntentId) {
        return res.status(400).json({
            message: "Missing required details or paymentIntentId"
        });
    }

    const client = await pool.connect();

    try {
        const stripe = getStripe();

        if (!stripe) {
            return res.status(500).json({
                message: "Stripe is not configured"
            });
        }

        // 1. Verify payment with Stripe
        const intent = await stripe.paymentIntents.retrieve(paymentIntentId);

        // 2. Verify payment and metadata
        if (
            intent.status !== "succeeded" ||
            intent.metadata?.type !== "tournament_registration" ||
            intent.metadata?.userId !== String(userId) ||
            intent.metadata?.tournamentId !== String(tournamentId) ||
            intent.currency !== "pkr"
        ) {
            return res.status(400).json({
                message: "Invalid or unsuccessful tournament payment"
            });
        }

        await client.query("BEGIN");

        // 3. Get tournament and lock its row
        const tourRes = await client.query(
            `SELECT id, title, entry_fee
             FROM tournaments
             WHERE id = $1
             FOR UPDATE`,
            [tournamentId]
        );

        if (!tourRes.rows.length) {
            await client.query("ROLLBACK");

            return res.status(404).json({
                message: "Tournament not found"
            });
        }

        const tournament = tourRes.rows[0];

        // 4. Calculate expected fee from database
        const rawFee = String(tournament.entry_fee ?? "")
            .replace(/[^0-9]/g, "");

        const expectedFee = Number(rawFee);

        if (!Number.isSafeInteger(expectedFee) || expectedFee <= 0) {
            await client.query("ROLLBACK");

            return res.status(400).json({
                message: "Invalid tournament entry fee"
            });
        }

        const expectedAmountInPaise = Math.round(expectedFee * 100);

        // 5. Compare actual Stripe payment with database fee
        if (intent.amount !== expectedAmountInPaise) {
            await client.query("ROLLBACK");

            return res.status(400).json({
                message: "Paid amount does not match tournament entry fee"
            });
        }

        // 6. Check existing registration
        const existingReg = await client.query(
            `SELECT *
             FROM tournament_registrations
             WHERE tournament_id = $1 AND user_id = $2
             FOR UPDATE`,
            [tournamentId, userId]
        );

        // Same payment already processed: return existing registration
        if (
            existingReg.rows.length > 0 &&
            existingReg.rows[0].stripe_payment_intent_id === intent.id &&
            existingReg.rows[0].payment_status === "paid"
        ) {
            await client.query("COMMIT");

            return res.status(200).json({
                message: "Tournament registration already confirmed",
                registration: existingReg.rows[0]
            });
        }

        // Different payment already associated with this registration
        if (existingReg.rows.length > 0) {
            await client.query("ROLLBACK");

            return res.status(409).json({
                message: "A registration already exists for this user and tournament. Contact support if you were charged again."
            });
        }

        const amountPaid = (intent.amount / 100).toFixed(2);

        // 2. Insert registration only if it does not already exist
        const regRes = await client.query(
            `INSERT INTO tournament_registrations
             (tournament_id, user_id, stripe_payment_intent_id, amount, payment_status)
             VALUES ($1, $2, $3, $4, 'paid')
             ON CONFLICT (tournament_id, user_id) DO NOTHING
             RETURNING *`,
            [tournamentId, userId, paymentIntentId, amountPaid]
        );

        // 3. Increment teams_count only for a new registration
        if (regRes.rowCount > 0) {
            await client.query(
                `UPDATE tournaments
                 SET teams_count = COALESCE(teams_count, 0) + 1
                 WHERE id = $1`,
                [tournamentId]
            );
        }

        await client.query("COMMIT");

        // 4. Get user and tournament details for email
        const [userRes, tournamentRes] = await Promise.all([
            pool.query(
                "SELECT name, email FROM users WHERE id = $1",
                [userId]
            ),
            pool.query(
                "SELECT title FROM tournaments WHERE id = $1",
                [tournamentId]
            )
        ]);

        const user = userRes.rows[0];

        // 5. Send confirmation email
        if (regRes.rowCount > 0 && user?.email) {
            try {
                await sendEmail({
                    to: user.email,
                    subject: "Payment Successful – Tournament Registration Confirmed!",
                    html: `
                        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: auto; padding: 25px; color: #333;">
                            <h2 style="color: #16a34a;">Payment Successful!</h2>

                            <p>Hi ${user.name || "Player"},</p>

                            <p>Your tournament registration has been successfully confirmed.</p>

                            <p>Your entry fee has been received, and your registration is confirmed.</p>

                            <div style="background: #f5f5f5; padding: 15px; border-radius: 8px;">
                                <p><strong>Tournament:</strong> ${tournament?.title || "Tournament"}</p>
                                <p><strong>Payment Status:</strong> Paid</p>
                                <p><strong>Registration Status:</strong> Confirmed</p>
                                <p><strong>Amount Paid:</strong> PKR ${Number(amountPaid).toLocaleString()}</p>
                            </div>

                            <p>Get ready to compete. Best of luck!</p>

                            <p>Regards,<br/>Padel Pulse Team</p>
                        </div>
                    `
                });
            } catch (emailErr) {
                console.error("Tournament confirmation email failed:", emailErr);
            }
        }

        if (regRes.rowCount > 0) {
            try {
                const { rows: inviteeRows } = await pool.query(
                    `SELECT DISTINCT LOWER(TRIM(invited_email)) AS email
                     FROM tournament_invites
                     WHERE tournament_id = $1
                       AND inviter_id = $2
                       AND invited_email IS NOT NULL
                       AND TRIM(invited_email) <> ''`,
                    [tournamentId, userId]
                );

                const payerEmail = user?.email?.trim().toLowerCase();
                const inviteeEmails = inviteeRows
                    .map((row) => row.email)
                    .filter((email) => email && email !== payerEmail);

                const emailResults = await Promise.allSettled(
                    inviteeEmails.map((email) =>
                        sendEmail({
                            to: email,
                            subject: `Payment confirmed for ${tournament.title}`,
                            text: `Hello,\n\nYour team registration for ${tournament.title} is confirmed. Payment of PKR ${Number(amountPaid).toLocaleString()} has been received by your team captain.\n\nPadel Pulse Team`
                        })
                    )
                );

                const failedEmails = emailResults.filter((result) => result.status === "rejected").length;
                if (failedEmails > 0) {
                    console.error(`Tournament payment notification failed for ${failedEmails} invitee(s).`);
                }
            } catch (emailErr) {
                console.error("Tournament invitee payment notification failed:", emailErr);
            }
        }

        return res.status(201).json({
            message: "Tournament entry fee paid and registration confirmed!",
            registration: regRes.rows[0] || null
        });

    } catch (error) {
        console.error("Confirm tournament payment error:", error);

        try {
            await client.query("ROLLBACK");
        } catch (rollbackError) {
            console.error("Rollback failed:", rollbackError);
        }

        return res.status(500).json({
            message: "Failed to confirm tournament registration",
            error: error.message
        });

    } finally {
        client.release();
    }
};


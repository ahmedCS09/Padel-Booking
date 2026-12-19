/**
 * @openapi
 * /api/users/auth/register:
 *   post:
 *     tags: [Users]
 *     summary: Register a user
 *     responses:
 *       "201":
 *         description: User registered
 * /api/users/auth/login:
 *   post:
 *     tags: [Users]
 *     summary: Sign in
 *     responses:
 *       "200":
 *         description: User authenticated
 * /api/users/auth/getCurrentUser:
 *   get:
 *     tags: [Users]
 *     summary: Get the authenticated user
 *     security:
 *       - cookieAuth: []
 *     responses:
 *       "200":
 *         description: Current user
 *       "401":
 *         description: Authentication required
 * /api/courts/getAllCourts:
 *   get:
 *     tags: [Courts]
 *     summary: List courts
 *     responses:
 *       "200":
 *         description: Courts returned
 * /api/tournament/getAllTournaments:
 *   get:
 *     tags: [Tournaments]
 *     summary: List tournaments
 *     responses:
 *       "200":
 *         description: Tournaments returned
 * /api/shop/getAllProducts:
 *   get:
 *     tags: [Products]
 *     summary: List products
 *     responses:
 *       "200":
 *         description: Products returned
 * /api/shop/getProductById/{id}:
 *   get:
 *     tags: [Products]
 *     summary: Get a product by ID
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       "200":
 *         description: Product returned
 *       "404":
 *         description: Product not found
 * /api/shop/getCartItems/{userId}:
 *   get:
 *     tags: [Cart]
 *     summary: Get a user's cart
 *     parameters:
 *       - in: path
 *         name: userId
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       "200":
 *         description: Cart items returned
 * /api/shop/addToCart:
 *   post:
 *     tags: [Cart]
 *     summary: Add a product to a cart
 *     responses:
 *       "200":
 *         description: Cart updated
 * /api/payment/createPaymentIntent:
 *   post:
 *     tags: [Orders]
 *     summary: Create a Stripe payment intent for a shop order
 *     responses:
 *       "200":
 *         description: Payment intent created
 * /api/payment/createOrderCOD:
 *   post:
 *     tags: [Orders]
 *     summary: Create a cash-on-delivery order
 *     responses:
 *       "201":
 *         description: Order created
 * /api/payment/getAllOrders:
 *   get:
 *     tags: [Orders]
 *     summary: List orders
 *     responses:
 *       "200":
 *         description: Orders returned
 * /api/payment/getMyOrders/{userId}:
 *   get:
 *     tags: [Orders]
 *     summary: List orders for a user
 *     parameters:
 *       - in: path
 *         name: userId
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       "200":
 *         description: User orders returned
 * /api/payment/getOrderById/{orderId}:
 *   get:
 *     tags: [Orders]
 *     summary: Get an order and its items
 *     parameters:
 *       - in: path
 *         name: orderId
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       "200":
 *         description: Order returned
 *       "404":
 *         description: Order not found
 * /api/payment/updateStatus:
 *   put:
 *     tags: [Orders]
 *     summary: Update an order status
 *     security:
 *       - cookieAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [orderId, status]
 *             properties:
 *               orderId:
 *                 type: integer
 *               status:
 *                 type: string
 *                 enum: [pending, paid, shipped, delivered, cancelled]
 *     responses:
 *       "200":
 *         description: Order status updated
 *       "403":
 *         description: Not authorized
 *       "409":
 *         description: Invalid status transition
 */

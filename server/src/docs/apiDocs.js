/**
 * @openapi
 * /:
 *   get:
 *     tags: [Health]
 *     summary: Server health check
 *     responses:
 *       "200":
 *         description: Server is running
 *
 * /api/users/auth/register:
 *   post:
 *     tags: [Users]
 *     summary: Register a new user or admin
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [name, email, password, role]
 *             properties:
 *               name:
 *                 type: string
 *               email:
 *                 type: string
 *                 format: email
 *               password:
 *                 type: string
 *                 minLength: 6
 *               role:
 *                 type: string
 *                 enum: [user, admin]
 *               adminCode:
 *                 type: string
 *     responses:
 *       "201":
 *         description: User registered successfully
 *       "400":
 *         description: Validation error or user already exists
 *
 * /api/users/auth/login:
 *   post:
 *     tags: [Users]
 *     summary: Sign in and set JWT cookie
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [email, password]
 *             properties:
 *               email:
 *                 type: string
 *                 format: email
 *               password:
 *                 type: string
 *               rememberMe:
 *                 type: boolean
 *     responses:
 *       "200":
 *         description: User logged in successfully
 *       "400":
 *         description: Invalid credentials
 *
 * /api/users/auth/getCurrentUser:
 *   get:
 *     tags: [Users]
 *     summary: Get the authenticated user
 *     security:
 *       - cookieAuth: []
 *     responses:
 *       "200":
 *         description: Current user returned
 *       "401":
 *         description: Authentication required
 *
 * /api/users/auth/logout:
 *   post:
 *     tags: [Users]
 *     summary: Sign out and clear JWT cookie
 *     responses:
 *       "200":
 *         description: User logged out successfully
 *
 * /api/users/auth/getAllUsers:
 *   get:
 *     tags: [Users]
 *     summary: List all users
 *     responses:
 *       "200":
 *         description: Users fetched successfully
 *
 * /api/users/auth/updateProfile:
 *   post:
 *     tags: [Users]
 *     summary: Update authenticated user's profile
 *     security:
 *       - cookieAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [name, email]
 *             properties:
 *               name:
 *                 type: string
 *               email:
 *                 type: string
 *                 format: email
 *               imageUrl:
 *                 type: string
 *               imagePublicId:
 *                 type: string
 *     responses:
 *       "200":
 *         description: Profile updated successfully
 *       "401":
 *         description: Unauthorized
 *   put:
 *     tags: [Users]
 *     summary: Update authenticated user's profile
 *     security:
 *       - cookieAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [name, email]
 *             properties:
 *               name:
 *                 type: string
 *               email:
 *                 type: string
 *                 format: email
 *               imageUrl:
 *                 type: string
 *               imagePublicId:
 *                 type: string
 *     responses:
 *       "200":
 *         description: Profile updated successfully
 *       "401":
 *         description: Unauthorized
 *
 * /api/upload:
 *   post:
 *     tags: [Upload]
 *     summary: Upload an image to Cloudinary
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             required: [image]
 *             properties:
 *               image:
 *                 type: string
 *                 format: binary
 *     responses:
 *       "200":
 *         description: Image uploaded successfully
 *       "400":
 *         description: No image provided
 *
 * /api/courts/createCourt:
 *   post:
 *     tags: [Courts]
 *     summary: Create a padel court
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [name, price, venue, environment, surface]
 *             properties:
 *               name:
 *                 type: string
 *               price:
 *                 type: number
 *               venue:
 *                 type: string
 *               environment:
 *                 type: string
 *               surface:
 *                 type: string
 *               status:
 *                 type: string
 *               imageUrl:
 *                 type: string
 *               imagePublicId:
 *                 type: string
 *     responses:
 *       "201":
 *         description: Court created successfully
 *       "400":
 *         description: Validation error
 *
 * /api/courts/getAllCourts:
 *   get:
 *     tags: [Courts]
 *     summary: List all courts
 *     responses:
 *       "200":
 *         description: Courts returned
 *
 * /api/courts/getCourtById/{id}:
 *   get:
 *     tags: [Courts]
 *     summary: Get a court by ID
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       "200":
 *         description: Court returned
 *       "404":
 *         description: Court not found
 *
 * /api/courts/updateCourt/{id}:
 *   put:
 *     tags: [Courts]
 *     summary: Update a court by ID
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               name:
 *                 type: string
 *               price:
 *                 type: number
 *               venue:
 *                 type: string
 *               environment:
 *                 type: string
 *               surface:
 *                 type: string
 *               status:
 *                 type: string
 *               amenities:
 *                 type: string
 *               imageUrl:
 *                 type: string
 *               imagePublicId:
 *                 type: string
 *     responses:
 *       "200":
 *         description: Court updated successfully
 *       "404":
 *         description: Court not found
 *
 * /api/courts/deleteCourt/{id}:
 *   delete:
 *     tags: [Courts]
 *     summary: Delete a court and its bookings
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       "200":
 *         description: Court deleted successfully
 *       "404":
 *         description: Court not found
 *
 * /api/courts/{id}:
 *   get:
 *     tags: [Courts]
 *     summary: Get a court by ID (alias)
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       "200":
 *         description: Court returned
 *       "404":
 *         description: Court not found
 *   put:
 *     tags: [Courts]
 *     summary: Update a court by ID (alias)
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       "200":
 *         description: Court updated successfully
 *       "404":
 *         description: Court not found
 *   delete:
 *     tags: [Courts]
 *     summary: Delete a court by ID (alias)
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       "200":
 *         description: Court deleted successfully
 *       "404":
 *         description: Court not found
 *
 * /api/courts/getAllBookings:
 *   get:
 *     tags: [Bookings]
 *     summary: List all court bookings
 *     responses:
 *       "200":
 *         description: Bookings returned
 *
 * /api/courts/getMyBookings/{id}:
 *   get:
 *     tags: [Bookings]
 *     summary: List court bookings for a user
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       "200":
 *         description: User bookings returned
 *
 * /api/courts/getBookingsByCourtId/{id}:
 *   get:
 *     tags: [Bookings]
 *     summary: List bookings for a specific court
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       "200":
 *         description: Court bookings returned
 *
 * /api/courts/{courtId}/bookings:
 *   post:
 *     tags: [Bookings]
 *     summary: Create a court booking
 *     parameters:
 *       - in: path
 *         name: courtId
 *         required: true
 *         schema:
 *           type: integer
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [date, timeSlot]
 *             properties:
 *               userId:
 *                 type: integer
 *               date:
 *                 type: string
 *               timeSlot:
 *                 type: string
 *               duration:
 *                 type: string
 *               matchType:
 *                 type: string
 *               gender:
 *                 type: string
 *               ageRange:
 *                 type: string
 *               playerLimit:
 *                 type: integer
 *               paymentMethod:
 *                 type: string
 *               paymentStatus:
 *                 type: string
 *               totalPrice:
 *                 type: number
 *     responses:
 *       "201":
 *         description: Court booked successfully
 *
 * /api/courts/{userId}/{courtId}/bookings:
 *   post:
 *     tags: [Bookings]
 *     summary: Create a court booking for a specific user and court
 *     parameters:
 *       - in: path
 *         name: userId
 *         required: true
 *         schema:
 *           type: integer
 *       - in: path
 *         name: courtId
 *         required: true
 *         schema:
 *           type: integer
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [date, timeSlot]
 *             properties:
 *               date:
 *                 type: string
 *               timeSlot:
 *                 type: string
 *               duration:
 *                 type: string
 *               matchType:
 *                 type: string
 *               gender:
 *                 type: string
 *               ageRange:
 *                 type: string
 *               playerLimit:
 *                 type: integer
 *               paymentMethod:
 *                 type: string
 *               paymentStatus:
 *                 type: string
 *               totalPrice:
 *                 type: number
 *     responses:
 *       "201":
 *         description: Court booked successfully
 *
 * /api/courts/cancelBooking/{id}:
 *   put:
 *     tags: [Bookings]
 *     summary: Cancel a court booking
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     requestBody:
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               cancelReason:
 *                 type: string
 *     responses:
 *       "200":
 *         description: Booking cancelled successfully
 *       "404":
 *         description: Booking not found
 *
 * /api/courts/addCancelReason/{id}:
 *   post:
 *     tags: [Bookings]
 *     summary: Add a cancellation reason to a booking
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [cancelReason]
 *             properties:
 *               cancelReason:
 *                 type: string
 *     responses:
 *       "200":
 *         description: Cancel reason added successfully
 *       "404":
 *         description: Booking not found
 *
 * /api/tournament/createTournament:
 *   post:
 *     tags: [Tournaments]
 *     summary: Create a tournament
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [title, startDate, endDate]
 *             properties:
 *               title:
 *                 type: string
 *               description:
 *                 type: string
 *               imageUrl:
 *                 type: string
 *               imagePublicId:
 *                 type: string
 *               startDate:
 *                 type: string
 *                 format: date-time
 *               endDate:
 *                 type: string
 *                 format: date-time
 *               venue:
 *                 type: string
 *               latitude:
 *                 type: number
 *               longitude:
 *                 type: number
 *               category:
 *                 type: string
 *               level:
 *                 type: string
 *               prize:
 *                 type: string
 *               entryFee:
 *                 type: string
 *               maxTeams:
 *                 type: integer
 *     responses:
 *       "201":
 *         description: Tournament created successfully
 *       "400":
 *         description: Validation failed
 *
 * /api/tournament/getAllTournaments:
 *   get:
 *     tags: [Tournaments]
 *     summary: List all tournaments
 *     responses:
 *       "200":
 *         description: Tournaments returned
 *
 * /api/tournament/updateTournament/{id}:
 *   put:
 *     tags: [Tournaments]
 *     summary: Update a tournament (admin only)
 *     security:
 *       - cookieAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *     responses:
 *       "200":
 *         description: Tournament updated successfully
 *       "403":
 *         description: Admin access required
 *       "404":
 *         description: Tournament not found
 *
 * /api/tournament/deleteTournament/{id}:
 *   delete:
 *     tags: [Tournaments]
 *     summary: Delete a tournament (admin only)
 *     security:
 *       - cookieAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       "200":
 *         description: Tournament deleted successfully
 *       "403":
 *         description: Admin access required
 *       "404":
 *         description: Tournament not found
 *
 * /api/tournament/sendTournamentInvites:
 *   post:
 *     tags: [Tournaments]
 *     summary: Send teammate invites for a tournament
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [emails, tournamentId]
 *             properties:
 *               emails:
 *                 type: array
 *                 items:
 *                   type: string
 *                   format: email
 *               tournamentId:
 *                 type: integer
 *               inviterId:
 *                 type: integer
 *     responses:
 *       "200":
 *         description: Tournament invites sent successfully
 *       "404":
 *         description: Tournament not found
 *
 * /api/tournament/confirmInvite:
 *   get:
 *     tags: [Tournaments]
 *     summary: Confirm a tournament invite from email link and redirect
 *     parameters:
 *       - in: query
 *         name: tournamentId
 *         required: true
 *         schema:
 *           type: integer
 *       - in: query
 *         name: email
 *         required: true
 *         schema:
 *           type: string
 *       - in: query
 *         name: inviterId
 *         schema:
 *           type: integer
 *     responses:
 *       "302":
 *         description: Redirects to frontend tournaments or login page
 *   post:
 *     tags: [Tournaments]
 *     summary: Confirm a tournament invite via JSON
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [tournamentId, email]
 *             properties:
 *               tournamentId:
 *                 type: integer
 *               email:
 *                 type: string
 *               inviterId:
 *                 type: integer
 *     responses:
 *       "200":
 *         description: Invite confirmed successfully
 *
 * /api/tournament/teamApprovalStatus:
 *   get:
 *     tags: [Tournaments]
 *     summary: Get invite approval and registration status for a team
 *     parameters:
 *       - in: query
 *         name: tournamentId
 *         required: true
 *         schema:
 *           type: integer
 *       - in: query
 *         name: userId
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       "200":
 *         description: Team approval status returned
 *
 * /api/shop/createProduct:
 *   post:
 *     tags: [Products]
 *     summary: Create a shop product
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [name, price, category, quantity]
 *             properties:
 *               name:
 *                 type: string
 *               price:
 *                 type: number
 *               category:
 *                 type: string
 *               quantity:
 *                 type: integer
 *               imageUrl:
 *                 type: string
 *               imagePublicId:
 *                 type: string
 *               description:
 *                 type: string
 *     responses:
 *       "201":
 *         description: Product added successfully
 *
 * /api/shop/getAllProducts:
 *   get:
 *     tags: [Products]
 *     summary: List all products
 *     responses:
 *       "200":
 *         description: Products returned
 *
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
 *
 * /api/shop/updateProduct/{id}:
 *   put:
 *     tags: [Products]
 *     summary: Update a product by ID
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *     responses:
 *       "200":
 *         description: Product updated successfully
 *       "404":
 *         description: Product not found
 *
 * /api/shop/deleteProduct/{id}:
 *   delete:
 *     tags: [Products]
 *     summary: Delete a product by ID
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       "200":
 *         description: Product deleted successfully
 *       "404":
 *         description: Product not found
 *
 * /api/shop/getCartItems:
 *   get:
 *     tags: [Cart]
 *     summary: Get cart items by userId query parameter
 *     parameters:
 *       - in: query
 *         name: userId
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       "200":
 *         description: Cart items returned
 *
 * /api/shop/getCartItems/{userId}:
 *   get:
 *     tags: [Cart]
 *     summary: Get a user's cart items
 *     parameters:
 *       - in: path
 *         name: userId
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       "200":
 *         description: Cart items returned
 *
 * /api/shop/addToCart:
 *   post:
 *     tags: [Cart]
 *     summary: Add a product to a user's cart
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [userId, productId]
 *             properties:
 *               userId:
 *                 type: integer
 *               productId:
 *                 type: integer
 *               productName:
 *                 type: string
 *               productPrice:
 *                 type: number
 *     responses:
 *       "201":
 *         description: Product added to cart
 *       "409":
 *         description: Out of stock or cart limit reached
 *
 * /api/shop/cart/{id}:
 *   put:
 *     tags: [Cart]
 *     summary: Update quantity of a cart item
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [quantity]
 *             properties:
 *               quantity:
 *                 type: integer
 *     responses:
 *       "200":
 *         description: Cart updated
 *       "409":
 *         description: Requested quantity exceeds stock
 *   delete:
 *     tags: [Cart]
 *     summary: Remove a cart item
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       "200":
 *         description: Item removed from cart
 *       "404":
 *         description: Cart item not found
 *
 * /api/payment/createPaymentIntent:
 *   post:
 *     tags: [Payments]
 *     summary: Create a Stripe PaymentIntent for a shop cart order
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [userId]
 *             properties:
 *               userId:
 *                 type: integer
 *     responses:
 *       "200":
 *         description: PaymentIntent clientSecret created
 *       "409":
 *         description: Insufficient stock
 *
 * /api/payment/confirmStripeOrder:
 *   post:
 *     tags: [Payments]
 *     summary: Confirm and save a Stripe shop order
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [userId, paymentIntentId]
 *             properties:
 *               userId:
 *                 type: integer
 *               paymentIntentId:
 *                 type: string
 *     responses:
 *       "200":
 *         description: Order confirmed
 *
 * /api/payment/createOrderCOD:
 *   post:
 *     tags: [Orders]
 *     summary: Create a Cash on Delivery shop order
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [userId, name, email, phone, address, city]
 *             properties:
 *               userId:
 *                 type: integer
 *               name:
 *                 type: string
 *               email:
 *                 type: string
 *                 format: email
 *               phone:
 *                 type: string
 *               address:
 *                 type: string
 *               city:
 *                 type: string
 *               postalCode:
 *                 type: string
 *     responses:
 *       "201":
 *         description: COD order placed successfully
 *
 * /api/payment/createCourtPaymentIntent:
 *   post:
 *     tags: [Payments]
 *     summary: Create a Stripe PaymentIntent for a court booking
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [courtId, totalPrice]
 *             properties:
 *               userId:
 *                 type: integer
 *               courtId:
 *                 type: integer
 *               totalPrice:
 *                 type: number
 *     responses:
 *       "200":
 *         description: Court PaymentIntent created
 *
 * /api/payment/confirmStripeCourtBooking:
 *   post:
 *     tags: [Payments]
 *     summary: Confirm and save a paid Stripe court booking
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [courtId, paymentIntentId, bookingData]
 *             properties:
 *               userId:
 *                 type: integer
 *               courtId:
 *                 type: integer
 *               paymentIntentId:
 *                 type: string
 *               bookingData:
 *                 type: object
 *     responses:
 *       "201":
 *         description: Court booked and paid successfully
 *
 * /api/payment/createTournamentPaymentIntent:
 *   post:
 *     tags: [Payments]
 *     summary: Create a Stripe PaymentIntent for tournament entry
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [userId, tournamentId]
 *             properties:
 *               userId:
 *                 type: integer
 *               tournamentId:
 *                 type: integer
 *     responses:
 *       "200":
 *         description: Tournament PaymentIntent created
 *       "409":
 *         description: Already registered
 *
 * /api/payment/confirmStripeTournamentPayment:
 *   post:
 *     tags: [Payments]
 *     summary: Confirm and save a Stripe tournament registration
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [userId, tournamentId, paymentIntentId]
 *             properties:
 *               userId:
 *                 type: integer
 *               tournamentId:
 *                 type: integer
 *               paymentIntentId:
 *                 type: string
 *     responses:
 *       "201":
 *         description: Tournament entry fee paid and registration confirmed
 *
 * /api/payment/webhook:
 *   post:
 *     tags: [Payments]
 *     summary: Stripe webhook receiver (expects raw JSON body and stripe-signature header)
 *     responses:
 *       "200":
 *         description: Webhook processed
 *       "400":
 *         description: Invalid webhook signature
 *
 * /api/payment/getAllOrders:
 *   get:
 *     tags: [Orders]
 *     summary: List all orders
 *     responses:
 *       "200":
 *         description: Orders returned
 *   post:
 *     tags: [Orders]
 *     summary: List all orders (POST alias)
 *     responses:
 *       "200":
 *         description: Orders returned
 *
 * /api/payment/getMyOrders/{userId}:
 *   get:
 *     tags: [Orders]
 *     summary: List orders for a user by path parameter
 *     parameters:
 *       - in: path
 *         name: userId
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       "200":
 *         description: User orders returned
 *
 * /api/payment/getMyOrders:
 *   get:
 *     tags: [Orders]
 *     summary: List orders for a user (alias)
 *     responses:
 *       "200":
 *         description: User orders returned
 *   post:
 *     tags: [Orders]
 *     summary: List orders for a user via request body
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [userId]
 *             properties:
 *               userId:
 *                 type: integer
 *     responses:
 *       "200":
 *         description: User orders returned
 *
 * /api/payment/getOrderById/{orderId}:
 *   get:
 *     tags: [Orders]
 *     summary: Get an order and its line items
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
 *
 * /api/payment/updateStatus/{orderId}:
 *   put:
 *     tags: [Orders]
 *     summary: Update an order status by path ID
 *     security:
 *       - cookieAuth: []
 *     parameters:
 *       - in: path
 *         name: orderId
 *         required: true
 *         schema:
 *           type: integer
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [status]
 *             properties:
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
 *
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
 *   post:
 *     tags: [Orders]
 *     summary: Update an order status (POST alias)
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

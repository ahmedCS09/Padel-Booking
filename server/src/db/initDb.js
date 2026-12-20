import pool from "../config/db.js";

const SCHEMA_SQL = `
CREATE TABLE IF NOT EXISTS users (
    id SERIAL PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    email VARCHAR(255) NOT NULL UNIQUE,
    password VARCHAR(255) NOT NULL,
    role VARCHAR(50) NOT NULL DEFAULT 'user',
    "imageUrl" TEXT,
    "imagePublicId" TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

ALTER TABLE users ADD COLUMN IF NOT EXISTS "imageUrl" TEXT;
ALTER TABLE users ADD COLUMN IF NOT EXISTS "imagePublicId" TEXT;

CREATE TABLE IF NOT EXISTS courts (
    id SERIAL PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    price NUMERIC(10, 2) NOT NULL DEFAULT 0,
    image_url TEXT,
    image_public_id TEXT,
    venue VARCHAR(255) NOT NULL,
    environment VARCHAR(100) NOT NULL,
    surface VARCHAR(100) NOT NULL,
    status VARCHAR(50) DEFAULT 'available',
    amenities TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

ALTER TABLE courts ADD COLUMN IF NOT EXISTS amenities TEXT;

CREATE TABLE IF NOT EXISTS court_bookings (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
    court_id INTEGER REFERENCES courts(id) ON DELETE CASCADE,
    date VARCHAR(50) NOT NULL,
    time_slot VARCHAR(255) NOT NULL,
    duration VARCHAR(50),
    match_type VARCHAR(50),
    gender VARCHAR(50),
    age_range VARCHAR(100),
    player_limit INTEGER,
    skill_level VARCHAR(50),
    status VARCHAR(50) NOT NULL DEFAULT 'confirmed',
    cancel_reason TEXT,
    payment_method VARCHAR(50) DEFAULT 'cash_on_visit',
    payment_status VARCHAR(50) DEFAULT 'pending',
    total_price NUMERIC(10, 2) DEFAULT 0,
    stripe_payment_intent_id VARCHAR(255),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

ALTER TABLE court_bookings ADD COLUMN IF NOT EXISTS cancel_reason TEXT;
ALTER TABLE court_bookings ADD COLUMN IF NOT EXISTS payment_method VARCHAR(50) DEFAULT 'cash_on_visit';
ALTER TABLE court_bookings ADD COLUMN IF NOT EXISTS payment_status VARCHAR(50) DEFAULT 'pending';
ALTER TABLE court_bookings ADD COLUMN IF NOT EXISTS total_price NUMERIC(10, 2) DEFAULT 0;
ALTER TABLE court_bookings ADD COLUMN IF NOT EXISTS stripe_payment_intent_id VARCHAR(255);

CREATE TABLE IF NOT EXISTS products (
    id SERIAL PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    price NUMERIC(10, 2) NOT NULL DEFAULT 0,
    category VARCHAR(100) NOT NULL,
    quantity INTEGER NOT NULL DEFAULT 0,
    image_url TEXT,
    image_public_id TEXT,
    description TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS cart (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
    product_name VARCHAR(255),
    product_price NUMERIC(10, 2),
    quantity INTEGER NOT NULL DEFAULT 1,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (user_id, product_id)
);

CREATE TABLE IF NOT EXISTS orders (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
    total_amount NUMERIC(10, 2) NOT NULL DEFAULT 0,
    stripe_payment_intent_id VARCHAR(255) UNIQUE,
    payment_method VARCHAR(50) DEFAULT 'stripe',
    status VARCHAR(50) NOT NULL DEFAULT 'pending',
    name VARCHAR(255),
    email VARCHAR(255),
    phone VARCHAR(50),
    address TEXT,
    city VARCHAR(100),
    postal_code VARCHAR(30),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

ALTER TABLE orders ADD COLUMN IF NOT EXISTS payment_method VARCHAR(50) DEFAULT 'stripe';
ALTER TABLE orders ADD COLUMN IF NOT EXISTS name VARCHAR(255);
ALTER TABLE orders ADD COLUMN IF NOT EXISTS email VARCHAR(255);
ALTER TABLE orders ADD COLUMN IF NOT EXISTS phone VARCHAR(50);
ALTER TABLE orders ADD COLUMN IF NOT EXISTS address TEXT;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS city VARCHAR(100);
ALTER TABLE orders ADD COLUMN IF NOT EXISTS postal_code VARCHAR(30);

CREATE TABLE IF NOT EXISTS order_items (
    id SERIAL PRIMARY KEY,
    order_id INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
    product_id INTEGER REFERENCES products(id) ON DELETE SET NULL,
    product_name VARCHAR(255),
    quantity INTEGER NOT NULL DEFAULT 1,
    price NUMERIC(10, 2) NOT NULL DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS tournaments (
    id SERIAL PRIMARY KEY,
    title VARCHAR(255) NOT NULL,
    description TEXT,
    image_url TEXT,
    image_public_id TEXT,
    start_date TIMESTAMP NOT NULL,
    end_date TIMESTAMP NOT NULL,
    venue VARCHAR(255),
    latitude DOUBLE PRECISION,
    longitude DOUBLE PRECISION,
    category VARCHAR(100),
    level VARCHAR(100),
    prize VARCHAR(150),
    entry_fee VARCHAR(150),
    max_teams INTEGER DEFAULT 16,
    teams_count INTEGER DEFAULT 0,
    format VARCHAR(100),
    status VARCHAR(50) DEFAULT 'Registration Open',
    status_color VARCHAR(50) DEFAULT 'bg-emerald-500',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

ALTER TABLE tournaments ADD COLUMN IF NOT EXISTS latitude DOUBLE PRECISION;
ALTER TABLE tournaments ADD COLUMN IF NOT EXISTS longitude DOUBLE PRECISION;
ALTER TABLE tournaments ADD COLUMN IF NOT EXISTS teams_count INTEGER DEFAULT 0;
ALTER TABLE tournaments ADD COLUMN IF NOT EXISTS format VARCHAR(100);
ALTER TABLE tournaments ADD COLUMN IF NOT EXISTS status VARCHAR(50) DEFAULT 'Registration Open';
ALTER TABLE tournaments ADD COLUMN IF NOT EXISTS status_color VARCHAR(50) DEFAULT 'bg-emerald-500';

CREATE TABLE IF NOT EXISTS tournament_invites (
    id SERIAL PRIMARY KEY,
    tournament_id INTEGER NOT NULL REFERENCES tournaments(id) ON DELETE CASCADE,
    invited_email VARCHAR(255) NOT NULL,
    inviter_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
    status VARCHAR(50) NOT NULL DEFAULT 'sent',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (tournament_id, invited_email)
);

CREATE TABLE IF NOT EXISTS tournament_approvals (
    id SERIAL PRIMARY KEY,
    tournament_id INTEGER NOT NULL REFERENCES tournaments(id) ON DELETE CASCADE,
    inviter_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
    invited_email VARCHAR(255) NOT NULL,
    status VARCHAR(50) NOT NULL DEFAULT 'confirmed',
    confirmed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (tournament_id, invited_email)
);

CREATE TABLE IF NOT EXISTS tournament_registrations (
    id SERIAL PRIMARY KEY,
    tournament_id INTEGER NOT NULL REFERENCES tournaments(id) ON DELETE CASCADE,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    stripe_payment_intent_id VARCHAR(255),
    amount NUMERIC(10, 2) NOT NULL DEFAULT 0,
    payment_status VARCHAR(50) NOT NULL DEFAULT 'paid',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (tournament_id, user_id)
);

CREATE TABLE IF NOT EXISTS notifications (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
    title VARCHAR(255) NOT NULL,
    message TEXT NOT NULL,
    type VARCHAR(100),
    reference_id INTEGER,
    is_read BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
`;

/**
 * Ensures all required PostgreSQL tables and columns exist on startup.
 */
export async function initDb() {
    await pool.query(SCHEMA_SQL);
    console.log("Database schema verified.");
}

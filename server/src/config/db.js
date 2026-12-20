import pg from 'pg'
import dotenv from 'dotenv'

dotenv.config()

const { Pool } = pg

const useSsl =
    process.env.DB_SSL === "true" ||
    (Boolean(process.env.DATABASE_URL) && process.env.DB_SSL !== "false")

const poolConfig = process.env.DATABASE_URL
    ? {
          connectionString: process.env.DATABASE_URL,
          ssl: useSsl ? { rejectUnauthorized: false } : false,
      }
    : {
          user: process.env.DB_USER,
          host: process.env.DB_HOST,
          database: process.env.DB_NAME,
          password: process.env.DB_PASSWORD,
          port: process.env.DB_PORT,
          ...(process.env.DB_SSL === "true" ? { ssl: { rejectUnauthorized: false } } : {}),
      }

const pool = new Pool(poolConfig)

export default pool

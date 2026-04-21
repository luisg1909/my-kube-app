
import express from 'express'
import cors from 'cors'
import path from 'path'
import { fileURLToPath } from 'url'
import mysql from 'mysql2/promise'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

const app = express()
app.use(cors())
app.use(express.json())

// ENV VARS (K8s will set these in the Deployment)
const DB_HOST = process.env.DB_HOST || 'localhost'
const DB_USER = process.env.DB_USER || 'root'
const DB_PASSWORD = process.env.DB_PASSWORD || 'root'
const DB_NAME = process.env.DB_NAME || 'mydb'
const PORT = process.env.PORT || 3000

// Connection pool for better perf
const pool = mysql.createPool({
  host: DB_HOST,
  user: DB_USER,
  password: DB_PASSWORD,
  database: DB_NAME,
  waitForConnections: true,
  connectionLimit: 5,
  queueLimit: 0
})

app.get('/api/health', (req, res) => {
  res.json({ ok: true, dbHost: DB_HOST })
})

app.get('/api/products', async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT id, name, price FROM products ORDER BY id ASC')
    res.json(rows)
  } catch (err) {
    console.error(err)
    res.status(500).json({ error: 'DB query failed' })
  }
})

// Serve static React build (placed into ./public by Dockerfile)
const staticDir = path.join(__dirname, 'public')
app.use(express.static(staticDir))

// SPA fallback to index.html
app.get('*', (req, res) => {
  res.sendFile(path.join(staticDir, 'index.html'))
})

app.listen(PORT, () => {
  console.log(`Server listening on port ${PORT}`)
})

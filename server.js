require("dotenv").config()
const express = require("express")
const cors = require("cors")
const { Pool } = require("pg")

const app = express()
app.use(cors())
app.use(express.json())
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: {
    rejectUnauthorized: false
  }
})app.get("/", (req, res) => {
  res.send("Backend Absen Aktif 🚀")
})

app.get("/test-db", async (req, res) => {
  try {
    const result = await pool.query("SELECT NOW()")
    res.json({ success: true, time: result.rows[0] })
  } catch (err) {
    res.json({ success: false, error: err.message })
  }
})

app.listen(3000, () => {
  console.log("Server jalan di port 3000")
})
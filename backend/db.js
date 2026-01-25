/* Existing C:\dreamtech\backend\db.js */

const mysql = require("mysql2");

/*
  IMPORTANT SETTINGS:
  - timezone: "+05:30"  → Prevents UTC date shifting (India)
  - dateStrings: true   → Keeps DATE fields as strings (YYYY-MM-DD)
*/

const db = mysql.createPool({
  host: "localhost",
  user: "root",
  password: "Shijilmp@4030",
  database: "dreamtech_db",

  timezone: "+05:30",   // 🔥 CRITICAL FIX
  dateStrings: true     // 🔥 PREVENT JS DATE CONVERSION
});

// Optional: test connection (recommended)
db.getConnection((err, connection) => {
  if (err) {
    console.error("❌ MySQL connection failed:", err);
  } else {
    console.log("✅ MySQL connected with IST timezone");
    connection.release();
  }
});

module.exports = db;


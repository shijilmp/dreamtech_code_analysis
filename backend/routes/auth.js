const express = require("express");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const db = require("../db");

const router = express.Router();

/**
 * ADMIN LOGIN
 */
router.post("/login", (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ message: "Email and password required" });
  }

  const sql = "SELECT * FROM users WHERE email = ?";
  db.query(sql, [email], async (err, results) => {
    if (err) return res.status(500).json({ message: "DB error" });

    if (results.length === 0) {
      return res.status(401).json({ message: "Invalid credentials" });
    }

    const user = results[0];

    const match = await bcrypt.compare(password, user.password);
    if (!match) {
      return res.status(401).json({ message: "Invalid credentials" });
    }

    const token = jwt.sign(
   {
     userId: user.id,   // 🔥 IMPORTANT
     role: user.role,
     name: user.name
   },
   process.env.JWT_SECRET,
   { expiresIn: "1d" }
   );


    res.json({
  message: "Login successful",
  token,
  user: {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    job_title: user.job_title,

    // ✅ ADD THESE (no impact if unused)
    attendance_mode: user.attendance_mode,
    location_name: user.location_name,
    latitude: user.latitude,
    longitude: user.longitude,
    location_radius: user.location_radius
  }
});


  });
});

module.exports = router;

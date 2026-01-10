const express = require("express");
const crypto = require("crypto");
const jwt = require("jsonwebtoken");
const { createQR } = require("../qrStore");

const router = express.Router();

// ADMIN AUTH
function verifyAdmin(req, res, next) {
  const auth = req.headers.authorization;
  if (!auth) return res.status(401).json({ message: "No token" });

  const token = auth.split(" ")[1];
  jwt.verify(token, process.env.JWT_SECRET, (err, user) => {
    if (err || user.role !== "admin") {
      return res.status(403).json({ message: "Admin only" });
    }
    next();
  });
}

/* GENERATE QR TOKEN */
router.get("/generate", verifyAdmin, (req, res) => {
  const token = crypto.randomBytes(32).toString("hex");

  // QR valid for 60 seconds
  const expiresAt = Date.now() + 60 * 1000;

  createQR(token, expiresAt);

  res.json({
    qr_token: token,
    expires_in: 60
  });
});

module.exports = router;

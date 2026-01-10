const express = require("express");
const jwt = require("jsonwebtoken");
const db = require("../db");
const { isValidQR, removeQR } = require("../qrStore");

const router = express.Router();

/* =========================
   JWT VERIFY (EMPLOYEE)
========================= */
function verifyToken(req, res, next) {
  const auth = req.headers.authorization;
  if (!auth) return res.status(401).json({ message: "No token provided" });

  const token = auth.split(" ")[1];

  jwt.verify(token, process.env.JWT_SECRET, (err, user) => {
    if (err) return res.status(403).json({ message: "Invalid token" });
    req.user = user;
    next();
  });
}

/* =========================
   NORMAL CHECK-IN (WEB)
========================= */
router.post("/checkin", verifyToken, (req, res) => {
  const userId = req.user.userId;
  if (!userId) return res.status(400).json({ message: "Invalid user" });

  const today = new Date().toISOString().split("T")[0];
  const time = new Date().toLocaleTimeString("en-IN", { hour12: false });

  const sql = `
    INSERT INTO attendance (user_id, date, check_in, status)
    VALUES (?, ?, ?, 'Present')
    ON DUPLICATE KEY UPDATE check_in = VALUES(check_in)
  `;

  db.query(sql, [userId, today, time], (err) => {
    if (err) {
      console.error("CHECK-IN DB ERROR:", err);
      return res.status(500).json({ message: err.message });
    }

    res.json({
      message: "Check-in successful",
      time
    });
  });
});

/* =========================
   NORMAL CHECK-OUT (WEB)
========================= */
router.post("/checkout", verifyToken, (req, res) => {
  const userId = req.user.userId;
  if (!userId) return res.status(400).json({ message: "Invalid user" });

  const today = new Date().toISOString().split("T")[0];
  const time = new Date().toLocaleTimeString("en-IN", { hour12: false });

  const sql = `
    UPDATE attendance
    SET check_out = ?
    WHERE user_id = ? AND date = ?
  `;

  db.query(sql, [time, userId, today], (err, result) => {
    if (err) {
      console.error("CHECK-OUT DB ERROR:", err);
      return res.status(500).json({ message: err.message });
    }

    if (result.affectedRows === 0) {
      return res.status(400).json({ message: "Check-in not done" });
    }

    res.json({
      message: "Check-out successful",
      time
    });
  });
});

/* =========================
   QR CHECK-IN (MOBILE)
========================= */
router.post("/qr-checkin", verifyToken, (req, res) => {
  const userId = req.user.userId;
  const { qr_token } = req.body;

  if (!userId) return res.status(400).json({ message: "Invalid user" });

  if (!qr_token || !isValidQR(qr_token)) {
    return res.status(400).json({ message: "Invalid or expired QR" });
  }

  const today = new Date().toISOString().split("T")[0];
  const time = new Date().toLocaleTimeString("en-IN", { hour12: false });

  const sql = `
    INSERT INTO attendance (user_id, date, check_in, status)
    VALUES (?, ?, ?, 'Present')
    ON DUPLICATE KEY UPDATE check_in = VALUES(check_in)
  `;

  db.query(sql, [userId, today, time], (err) => {
    if (err) {
      console.error("QR CHECK-IN DB ERROR:", err);
      return res.status(500).json({ message: err.message });
    }

    removeQR(qr_token);

    res.json({
      message: "QR Check-in successful",
      time
    });
  });
});

/* =========================
   QR CHECK-OUT (MOBILE)
========================= */
router.post("/qr-checkout", verifyToken, (req, res) => {
  const userId = req.user.userId;
  const { qr_token } = req.body;

  if (!userId) return res.status(400).json({ message: "Invalid user" });

  if (!qr_token || !isValidQR(qr_token)) {
    return res.status(400).json({ message: "Invalid or expired QR" });
  }

  const today = new Date().toISOString().split("T")[0];
  const time = new Date().toLocaleTimeString("en-IN", { hour12: false });

  const sql = `
    UPDATE attendance
    SET check_out = ?
    WHERE user_id = ? AND date = ?
  `;

  db.query(sql, [time, userId, today], (err, result) => {
    if (err) {
      console.error("QR CHECK-OUT DB ERROR:", err);
      return res.status(500).json({ message: err.message });
    }

    if (result.affectedRows === 0) {
      return res.status(400).json({ message: "Check-in not done" });
    }

    removeQR(qr_token);

    res.json({
      message: "QR Check-out successful",
      time
    });
  });
});

module.exports = router;

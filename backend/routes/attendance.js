const express = require("express");
const jwt = require("jsonwebtoken");
const db = require("../db");
const { isValidQR, removeQR } = require("../qrStore");
const loadUser = require("../middleware/loadUser");
const calculateDistance = require("../utils/distance");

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
router.post("/checkin", verifyToken, loadUser, (req, res) => {

  const userId = req.user.userId;
const user = req.currentUser;

let attendanceSource = "WEB";
let attendanceLocation = null;

if (user.attendance_mode === "LOCATION") {
  attendanceSource = "LOCATION";
  attendanceLocation = user.location_name;
}

  if (!userId) return res.status(400).json({ message: "Invalid user" });

  const today = new Date().toISOString().split("T")[0];
  const time = new Date().toLocaleTimeString("en-IN", { hour12: false });

  const sql = `
  INSERT INTO attendance
    (user_id, date, check_in, status, attendance_source, attendance_location)
  VALUES (?, ?, ?, 'Present', ?, ?)
  ON DUPLICATE KEY UPDATE
    check_in = VALUES(check_in),
    attendance_source = VALUES(attendance_source),
    attendance_location = VALUES(attendance_location)
`;


  db.query(sql, [userId, today, time, attendanceSource, attendanceLocation], (err) => {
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
router.post("/checkout", verifyToken, loadUser, (req, res) => {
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

    if (!result.affectedRows) {
      return res.status(400).json({ message: "Check-in not done" });
    }

    res.json({ message: "Check-out successful", time });
  });
});

/* =========================
   LOCATION CHECK-IN (APP)
========================= */
router.post("/location-checkin", verifyToken, loadUser, (req, res) => {
  const { latitude, longitude } = req.body;
  const user = req.currentUser;

  if (user.attendance_mode !== "LOCATION") {
    return res.status(403).json({
      message: "Location attendance not enabled"
    });
  }

  const distance = calculateDistance(
    latitude,
    longitude,
    user.latitude,
    user.longitude
  );

  if (distance > user.location_radius) {
    return res.status(403).json({
      message: "Outside allowed location"
    });
  }

  const today = new Date().toISOString().split("T")[0];
  const time = new Date().toLocaleTimeString("en-IN", { hour12: false });

  const sql = `
    INSERT INTO attendance
    (user_id, date, check_in, status, attendance_source, attendance_location)
    VALUES (?, ?, ?, 'Present', 'LOCATION', ?)
    ON DUPLICATE KEY UPDATE
  check_in = VALUES(check_in),
  attendance_source = 'LOCATION',
  attendance_location = VALUES(attendance_location)

  `;

  db.query(sql, [req.user.userId, today, time, user.location_name], (err) => {
    if (err) return res.status(500).json({ message: err.message });

    res.json({
      message: "Location check-in successful",
      location: user.location_name
    });
  });
});

/* =========================
   LOCATION CHECK-OUT (APP)
========================= */
router.post("/location-checkout", verifyToken, loadUser, (req, res) => {
  const { latitude, longitude } = req.body;
  const user = req.currentUser;

  if (user.attendance_mode !== "LOCATION") {
    return res.status(403).json({
      message: "Location attendance not enabled"
    });
  }

  const distance = calculateDistance(
    latitude,
    longitude,
    user.latitude,
    user.longitude
  );

  if (distance > user.location_radius) {
    return res.status(403).json({
      message: "Outside allowed location"
    });
  }

  const today = new Date().toISOString().split("T")[0];
  const time = new Date().toLocaleTimeString("en-IN", { hour12: false });

  const sql = `
  UPDATE attendance
  SET check_out = ?
  WHERE user_id = ? AND date = ?
`;


  db.query(sql, [time, req.user.userId, today], (err, result) => {
    if (err) {
      console.error("LOCATION CHECK-OUT ERROR:", err);
      return res.status(500).json({ message: "DB error" });
    }

    if (!result.affectedRows) {
      return res.status(400).json({ message: "Check-in not done" });
    }

    res.json({
      message: "Location check-out successful",
      time
    });
  });
});

/* =========================
   QR CHECK-IN (MOBILE)
========================= */
router.post("/qr-checkin", verifyToken, loadUser, (req, res) => {
  const userId = req.user.userId;
  const { qr_token } = req.body;

  if (req.currentUser.attendance_mode === "LOCATION") {
    return res.status(403).json({
      message: "QR attendance not allowed for your account"
    });
  }

  if (!qr_token || !isValidQR(qr_token)) {
    return res.status(400).json({ message: "Invalid or expired QR" });
  }

  const today = new Date().toISOString().split("T")[0];
  const time = new Date().toLocaleTimeString("en-IN", { hour12: false });

  const sql = `
    INSERT INTO attendance
    (user_id, date, check_in, status, attendance_source)
    VALUES (?, ?, ?, 'Present', 'QR')
    ON DUPLICATE KEY UPDATE
  check_in = VALUES(check_in),
  attendance_source = 'QR',
  attendance_location = NULL

  `;

  db.query(sql, [userId, today, time], (err) => {
    if (err) return res.status(500).json({ message: err.message });

    removeQR(qr_token);

    res.json({ message: "QR Check-in successful", time });
  });
});

/* =========================
   QR CHECK-OUT (MOBILE)
========================= */
router.post("/qr-checkout", verifyToken, loadUser, (req, res) => {
  const userId = req.user.userId;
  const { qr_token } = req.body;

  if (req.currentUser.attendance_mode === "LOCATION") {
    return res.status(403).json({
      message: "QR attendance not allowed for your account"
    });
  }

  if (!qr_token || !isValidQR(qr_token)) {
    return res.status(400).json({ message: "Invalid or expired QR" });
  }

  const today = new Date().toISOString().split("T")[0];
  const time = new Date().toLocaleTimeString("en-IN", { hour12: false });

  const sql = `
    UPDATE attendance
SET
  check_out = ?,
  attendance_source = 'QR',
  attendance_location = NULL
WHERE user_id = ? AND date = ?

  `;

  db.query(sql, [time, userId, today], (err, result) => {
    if (err) return res.status(500).json({ message: err.message });
    if (!result.affectedRows) {
      return res.status(400).json({ message: "Check-in not done" });
    }

    removeQR(qr_token);

    res.json({ message: "QR Check-out successful", time });
  });
});

module.exports = router;

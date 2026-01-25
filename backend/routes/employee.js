const express = require("express");
const jwt = require("jsonwebtoken");
const db = require("../db");

const router = express.Router();

/* =========================
   EMPLOYEE AUTH MIDDLEWARE
========================= */
function verifyEmployee(req, res, next) {
  const auth = req.headers.authorization;
  if (!auth) return res.status(401).json({ message: "No token" });

  const token = auth.split(" ")[1];

  jwt.verify(token, process.env.JWT_SECRET, (err, user) => {
    if (err || user.role !== "employee") {
      return res.status(403).json({ message: "Employee only" });
    }
    req.user = user;
    next();
  });
}

/* =====================================================
   EMPLOYEE CALENDAR DATA (ATTENDANCE + HOLIDAYS)
===================================================== */
router.get("/attendance/calendar", verifyEmployee, (req, res) => {
  const userId = req.user.userId;

  const attendanceSQL = `
    SELECT 
  date,
  attendance_source,
  attendance_location,
  CASE
    WHEN status = 'Leave' THEN 'LEAVE'
    WHEN check_in IS NOT NULL AND check_out IS NOT NULL THEN 'ON DUTY'
    ELSE 'ABSENT'
  END AS status
FROM attendance
WHERE user_id = ?
  `;

  const holidaySQL = `
    SELECT holiday_date AS date, title
    FROM holidays
  `;

  db.query(attendanceSQL, [userId], (err, attendanceRows) => {
    if (err) {
      console.error("Attendance calendar error:", err);
      return res.status(500).json({ message: "DB error" });
    }

    db.query(holidaySQL, (err, holidayRows) => {
      if (err) {
        console.error("Holiday calendar error:", err);
        return res.status(500).json({ message: "DB error" });
      }

      res.json({
        attendance: attendanceRows,
        holidays: holidayRows
      });
    });
  });
});

/* =========================
   EMPLOYEE ATTENDANCE SUMMARY (MONTH-WISE)
========================= */
router.get("/attendance/summary", verifyEmployee, (req, res) => {
  const userId = req.user.userId;
  const { year, month } = req.query;

  if (!year || !month) {
    return res.status(400).json({ message: "Year and month required" });
  }

  const sql = `
    SELECT
      SUM(CASE WHEN status = 'Leave' THEN 1 ELSE 0 END) AS leave_days,

      SUM(CASE
        WHEN check_in IS NOT NULL AND check_out IS NOT NULL THEN 1
        ELSE 0
      END) AS on_duty_days,

      SUM(CASE
        WHEN (check_in IS NULL OR check_out IS NULL)
             AND (status IS NULL OR status != 'Leave')
        THEN 1 ELSE 0
      END) AS absent_days,

      SEC_TO_TIME(
        SUM(
          CASE
            WHEN check_in IS NOT NULL AND check_out IS NOT NULL
            THEN TIME_TO_SEC(TIMEDIFF(check_out, check_in))
            ELSE 0
          END
        )
      ) AS total_working_time
    FROM attendance
    WHERE user_id = ?
      AND YEAR(date) = ?
      AND MONTH(date) = ?
  `;

  db.query(sql, [userId, year, month], (err, rows) => {
    if (err) {
      console.error("Summary DB error:", err);
      return res.status(500).json({ message: "DB error" });
    }
    res.json(rows[0]);
  });
});

/* =========================
   EMPLOYEE ATTENDANCE BY DATE
========================= */
router.get("/attendance/:date", verifyEmployee, (req, res) => {
  const userId = req.user.userId;
  const date = req.params.date;

  const sql = `
    SELECT 
  date,
  status,
  check_in,
  check_out,
  attendance_source,
  attendance_location,
  IF(
    check_in IS NOT NULL AND check_out IS NOT NULL,
    TIMEDIFF(check_out, check_in),
    '-'
  ) AS working_duration
FROM attendance
WHERE user_id = ? AND date = ?

  `;

  db.query(sql, [userId, date], (err, rows) => {
    if (err) {
      console.error("Day attendance error:", err);
      return res.status(500).json({ message: "DB error" });
    }
    res.json(rows[0] || null);
  });
});

module.exports = router;

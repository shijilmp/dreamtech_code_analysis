const express = require("express");
const jwt = require("jsonwebtoken");
const bcrypt = require("bcrypt");
const db = require("../db");
const PDFDocument = require("pdfkit");
const { createQR } = require("../qrStore");

const multer = require("multer");
const path = require("path");
const fs = require("fs");

const router = express.Router();

/* =====================================================
   FILE UPLOAD CONFIG (SAFE – DOES NOT AFFECT ATTENDANCE)
===================================================== */
const uploadDir = path.join(__dirname, "../public/uploads");
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: uploadDir,
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname);
    const name = Date.now() + "_" + Math.random().toString(36).slice(2) + ext;
    cb(null, name);
  }
});

const upload = multer({
  storage,
  limits: { fileSize: 1024 * 1024 }, // 1MB
  fileFilter(req, file, cb) {
    if (!file.mimetype.startsWith("image/")) {
      return cb(new Error("Only image files allowed"));
    }
    cb(null, true);
  }
});

/* =========================
   ADMIN/DTOP/DTACC AUTH
========================= */

function verifyRole(roles = []) {
  return (req, res, next) => {
    const auth = req.headers.authorization;
    if (!auth) return res.status(401).json({ message: "No token" });

    const token = auth.split(" ")[1];
    jwt.verify(token, process.env.JWT_SECRET, (err, user) => {
      if (err || !roles.includes(user.role)) {
        return res.status(403).json({ message: "Access denied" });
      }
      req.user = user;   // IMPORTANT
      next();
    });
  };
}

/* =========================
   ADMIN AUTH MIDDLEWARE
========================= */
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

/* =========================
   GET USERS (ADMIN)
========================= */
router.get(
  "/users",
  verifyRole(["admin", "dtop", "dtacc"]),
  (req, res) => {

  db.query("SELECT id, name, role FROM users ORDER BY name", (err, rows) => {
    if (err) return res.status(500).json({ message: "DB error" });
    res.json(rows);
  });
});

/* =========================
   GET EMPLOYEES (FULL DATA)
========================= */
router.get(
  "/employees",
  verifyRole(["admin", "dtop", "dtacc"]),
  (req, res) => {

  const sql = `
    SELECT
      id,
      name,
      email,
      role,
      job_title,
      hourly_rate,
      photo,
      attendance_mode,
      location_name,
      latitude,
      longitude,
      location_radius,
      created_at
    FROM users

    ORDER BY name
  `;
  db.query(sql, (err, rows) => {
    if (err) return res.status(500).json({ message: "DB error" });
    res.json(rows);
  });
});

/* =========================
   ADD / UPDATE EMPLOYEE
   (AUTO PHOTO UPLOAD)
========================= */
router.post(
  "/employee/save",
  verifyAdmin,
  upload.single("photo"),
  async (req, res) => {
    try {
      const {
        id,
        name,
        email,
        password,
        role,
        job_title,
        hourly_rate,
        attendance_mode,
        location_name,
        latitude,
        longitude,
        location_radius
      } = req.body;


const allowedRoles = [
  "admin",
  "employee",
  "dtop",   // Dreamtech Operational Incharge
  "dtacc"   // Dreamtech Accounts Incharge
];

if (!allowedRoles.includes(role)) {
  return res.status(400).json({ message: "Invalid role" });
}

/* =========================
   DUPLICATE NAME / EMAIL CHECK
========================= */
const [dup] = await db.promise().query(
  `
  SELECT id FROM users
  WHERE (email = ? OR name = ?)
    AND id != ?
  `,
  [email, name, id || 0]
);

if (dup.length > 0) {
  return res.status(400).json({
    message: "Employee with same Name or Email already exists"
  });
}

      const photo = req.file ? "/uploads/" + req.file.filename : null;

      /* 🔒 Only ONE admin allowed */
      if (role === "admin") {
        const [[r]] = await db.promise().query(
          "SELECT COUNT(*) cnt FROM users WHERE role='admin' AND id!=?",
          [id || 0]
        );
        if (r.cnt > 0) {
          return res.status(400).json({ message: "Only one admin permitted" });
        }
      }

      if (id) {
        /* UPDATE */
        let sql = `
          UPDATE users SET
            name=?,
            email=?,
            role=?,
            job_title=?,
            hourly_rate=?,
            attendance_mode=?,
            location_name=?,
            latitude=?,
            longitude=?,
            location_radius=?
            ${photo ? ", photo=?" : ""}
            ${password ? ", password=?" : ""}
          WHERE id=?
        `;

        const params = [
          name,
          email,
          role,
          job_title,
          hourly_rate,
          attendance_mode || "QR",
          attendance_mode === "LOCATION" ? location_name : null,
          attendance_mode === "LOCATION" ? latitude : null,
          attendance_mode === "LOCATION" ? longitude : null,
          attendance_mode === "LOCATION" ? location_radius : null
        ];

        if (photo) params.push(photo);
        if (password) params.push(await bcrypt.hash(password, 10));
        params.push(id);

        await db.promise().query(sql, params);
        return res.json({ message: "Employee updated" });
      }

      /* ADD */
      if (!password) {
        return res.status(400).json({ message: "Password required" });
      }

      const hashed = await bcrypt.hash(password, 10);
      await db.promise().query(
        `
        INSERT INTO users
        (
          name,
          email,
          password,
          role,
          job_title,
          hourly_rate,
          attendance_mode,
          location_name,
          latitude,
          longitude,
          location_radius,
          photo
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `,
        [
          name,
          email,
          hashed,
          role,
          job_title,
          hourly_rate,
          attendance_mode || "QR",
          attendance_mode === "LOCATION" ? location_name : null,
          attendance_mode === "LOCATION" ? latitude : null,
          attendance_mode === "LOCATION" ? longitude : null,
          attendance_mode === "LOCATION" ? location_radius : null,
          photo
        ]
      );

      res.json({ message: "Employee added" });
    } catch (err) {
      console.error("EMPLOYEE SAVE ERROR:", err);
      res.status(500).json({ message: "DB error" });
    }
  }
);

/* =========================
   DELETE EMPLOYEE
========================= */
router.delete("/employee/:id", verifyAdmin, (req, res) => {
  const { id } = req.params;

  db.query("SELECT role FROM users WHERE id=?", [id], (err, r) => {
    if (r[0]?.role === "admin") {
      return res.status(400).json({ message: "Admin cannot be deleted" });
    }

    db.query("DELETE FROM users WHERE id=?", [id], err => {
      if (err) return res.status(500).json({ message: "DB error" });
      res.json({ message: "Employee deleted" });
    });
  });
});

/* =========================
   HOLIDAY MASTER
========================= */

/* GET HOLIDAYS */
router.get("/holidays", verifyAdmin, (req, res) => {
  db.query(
    "SELECT * FROM holidays ORDER BY holiday_date",
    (err, rows) => {
      if (err) return res.status(500).json({ message: "DB error" });
      res.json(rows);
    }
  );
});

/* ADD / UPDATE HOLIDAY */
router.post("/holiday/save", verifyAdmin, (req, res) => {
  const { id, holiday_date, title } = req.body;

  if (!holiday_date || !title) {
    return res.status(400).json({ message: "Missing data" });
  }

  if (id) {
    db.query(
      "UPDATE holidays SET holiday_date=?, title=? WHERE id=?",
      [holiday_date, title, id],
      err => {
        if (err) return res.status(500).json({ message: "DB error" });
        res.json({ message: "Holiday updated" });
      }
    );
  } else {
    db.query(
      "INSERT INTO holidays (holiday_date, title) VALUES (?, ?)",
      [holiday_date, title],
      err => {
        if (err)
          return res.status(400).json({
            message: "Holiday already exists"
          });
        res.json({ message: "Holiday added" });
      }
    );
  }
});

/* DELETE HOLIDAY */
router.delete("/holiday/:id", verifyAdmin, (req, res) => {
  db.query(
    "DELETE FROM holidays WHERE id=?",
    [req.params.id],
    err => {
      if (err) return res.status(500).json({ message: "DB error" });
      res.json({ message: "Holiday deleted" });
    }
  );
});

/* =====================================================
   ⚠️ BELOW THIS LINE — ATTENDANCE CODE IS UNCHANGED ⚠️
===================================================== */

/* =========================
   ADMIN ATTENDANCE LIST
========================= */
router.get(
  "/attendance",
  verifyRole(["admin", "dtop", "dtacc"]),
  (req, res) => {

  const sql = `
SELECT 
  u.id AS user_id,
  u.name,
  a.date,

  CASE
    WHEN a.status = 'Leave' THEN 'LEAVE'
    WHEN a.check_in IS NOT NULL AND a.check_out IS NOT NULL THEN 'ON DUTY'
    ELSE 'ABSENT'
  END AS status,

  a.check_in,
  a.check_out,
  a.approval_status,
  a.prev_status,
  a.prev_check_in,
  a.prev_check_out,

  IF(
    a.check_in IS NOT NULL AND a.check_out IS NOT NULL,
    TIMEDIFF(a.check_out, a.check_in),
    '00:00:00'
  ) AS working_duration,

  IF(
    a.check_in IS NOT NULL AND a.check_out IS NOT NULL,
    IF(
      DAYOFWEEK(a.date) = 1
      OR EXISTS (
        SELECT 1 FROM holidays h
        WHERE h.holiday_date = a.date
      ),
      TIMEDIFF(a.check_out, a.check_in),
      ADDTIME(
        IF(
          a.check_in < '10:00:00',
          TIMEDIFF(LEAST(a.check_out, '10:00:00'), a.check_in),
          '00:00:00'
        ),
        IF(
          a.check_out > '17:00:00',
          TIMEDIFF(a.check_out, GREATEST(a.check_in, '17:00:00')),
          '00:00:00'
        )
      )
    ),
    '00:00:00'
) AS overtime,
COALESCE(a.attendance_source, 'QR') AS attendance_source,
a.attendance_location

FROM attendance a
JOIN users u ON u.id = a.user_id
ORDER BY a.date DESC
`;


  db.query(sql, (err, rows) => {
    if (err) return res.status(500).json({ message: "DB error" });
    res.json(rows);
  });
});
/* =========================
   GET ATTENDANCE BY DATE
========================= */
router.get(
  "/attendance/:userId/:date",
  verifyRole(["admin", "dtacc"]),
  (req, res) => {

  const { userId, date } = req.params;

  db.query(
    "SELECT user_id, date, check_in, check_out, status FROM attendance WHERE user_id=? AND date=?",
    [userId, date],
    (err, rows) => {
      if (err) return res.status(500).json({ message: "DB error" });
      res.json(rows[0] || null);
    }
  );
});

/* =========================
   UPDATE / OVERRIDE ATTENDANCE
========================= */
router.post(
  "/attendance/update",
  verifyRole(["admin", "dtacc"]),
  (req, res) => {

    const { user_id, date, check_in, check_out, status } = req.body;

    if (!user_id || !date) {
      return res.status(400).json({ message: "Missing data" });
    }

    const isAdmin = req.user.role === "admin";

    const sql = `
      INSERT INTO attendance
      (
        user_id,
        date,
        check_in,
        check_out,
        status,
        approval_status,
        modified_by,
        prev_status,
        prev_check_in,
        prev_check_out
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, NULL, NULL, NULL)

      ON DUPLICATE KEY UPDATE

        prev_status =
          IF(approval_status = 'APPROVED' AND ? = 0, status, prev_status),

        prev_check_in =
          IF(approval_status = 'APPROVED' AND ? = 0, check_in, prev_check_in),

        prev_check_out =
          IF(approval_status = 'APPROVED' AND ? = 0, check_out, prev_check_out),

        status = VALUES(status),
        check_in = VALUES(check_in),
        check_out = VALUES(check_out),
        approval_status = VALUES(approval_status),
        modified_by = VALUES(modified_by)
    `;

    db.query(
      sql,
      [
        user_id,
        date,
        check_in,
        check_out,
        status,
        isAdmin ? "APPROVED" : "PENDING",
        req.user.userId,

        // used in IF()
        isAdmin ? 1 : 0,
        isAdmin ? 1 : 0,
        isAdmin ? 1 : 0
      ],
      err => {
        if (err) {
          console.error("Attendance update error:", err);
          return res.status(500).json({ message: "DB error" });
        }

        res.json({
          message: isAdmin
            ? "Attendance updated"
            : "Attendance updated & pending admin approval"
        });
      }
    );
  }
);

/* =========================
   APPROVE ATTENDANCE (ADMIN ONLY)
========================= */
router.post("/attendance/approve", verifyRole(["admin"]), (req, res) => {

  const { user_id, date } = req.body;

  if (!user_id || !date) {
    return res.status(400).json({ message: "Missing data" });
  }

  db.query(
    `
    UPDATE attendance
SET approval_status = 'APPROVED',
    approved_by = ?,
    approved_at = NOW(),
    prev_status = NULL,
    prev_check_in = NULL,
    prev_check_out = NULL
WHERE user_id = ? AND date = ?

    `,
    [req.user.userId, user_id, date],
    err => {
      if (err) return res.status(500).json({ message: "DB error" });
      res.json({ message: "Attendance approved" });
    }
  );
});


/* =========================
   APPLY LEAVE (ADMIN)
========================= */
router.post(
  "/leave",
  verifyRole(["admin", "dtop"]),
  (req, res) => {

  const { user_id, date } = req.body;

  if (!user_id || !date) {
    return res.status(400).json({ message: "Missing user or date" });
  }

  const sql = `
    INSERT INTO attendance (user_id, date, status)
    VALUES (?, ?, 'Leave')
    ON DUPLICATE KEY UPDATE
      status='Leave',
      check_in=NULL,
      check_out=NULL
  `;

  db.query(sql, [user_id, date], err => {
    if (err) return res.status(500).json({ message: "DB error" });
    res.json({ message: "Leave applied successfully" });
  });
});

/* =========================
   PDF DOWNLOAD
========================= */
router.get(
  "/attendance/pdf",
  verifyRole(["admin", "dtop", "dtacc"]),
  (req, res) => {

  const sql = `
    SELECT u.name, a.date, a.check_in, a.check_out, a.status
    FROM attendance a
    JOIN users u ON u.id = a.user_id
    ORDER BY a.date DESC
  `;

  db.query(sql, (err, rows) => {
    if (err) return res.status(500).json({ message: "DB error" });

    const doc = new PDFDocument({ margin: 30, size: "A4" });
    res.setHeader("Content-Type", "application/pdf");
    res.setHeader("Content-Disposition", "attachment; filename=DREAMTECH_Attendance.pdf");
    doc.pipe(res);

    doc.fontSize(16).text("DREAMTECH – Attendance Report", { align: "center" });
    doc.moveDown();

    rows.forEach(r => {
      doc.text(`${r.name} | ${r.date} | ${r.status || 'Absent'} | ${r.check_in || '-'} | ${r.check_out || '-'}`);
    });

    doc.end();
  });
});

/* =========================
   GENERATE QR (ADMIN)
========================= */
router.get("/qr", verifyAdmin, async (req, res) => {
  const qrToken = Math.random().toString(36).substring(2, 10);
  createQR(qrToken, Date.now() + 30000);
  res.json({ qr_token: qrToken, expiresIn: 30 });
});
/* =========================
   SALARY DATA (ADMIN)
========================= */
router.get(
  "/salary",
  verifyRole(["admin", "dtacc", "dtop"]),
  (req, res) => {

  const { userId, year, month } = req.query;

  const sql = `
  SELECT 
    a.date,
    a.status,
    a.check_in,
    a.check_out,
    IF(
      a.check_in IS NOT NULL AND a.check_out IS NOT NULL,
      ROUND(
        TIME_TO_SEC(TIMEDIFF(a.check_out, a.check_in)) / 3600,
        2
      ),
      0
    ) AS actual_hours,
    u.hourly_rate,
    CASE 
      WHEN h.id IS NOT NULL THEN 1
      ELSE 0
    END AS is_holiday
  FROM attendance a
  JOIN users u ON u.id = a.user_id
  LEFT JOIN holidays h
    ON DATE(h.holiday_date) = DATE(a.date)
  WHERE a.user_id = ?
    AND YEAR(a.date) = ?
    AND MONTH(a.date) = ?
    AND a.approval_status = 'APPROVED'

  ORDER BY a.date
`;


  db.query(sql, [userId, year, month], (err, rows) => {
    if (err) {
      console.error("Salary SQL error:", err);
      return res.status(500).json({ message: "DB error" });
    }
    res.json(rows);
  });
});

/* =========================
   SALARY CERTIFICATE PDF (STABLE & PROFESSIONAL)
========================= */
router.get(
  "/salary/pdf",
  verifyRole(["admin", "dtacc", "dtop"]),
  (req, res) => {

  const { userId, year, month } = req.query;

  if (!userId || !year || !month) {
    return res.status(400).json({ message: "Missing parameters" });
  }

  const sql = `
    SELECT 
      u.name,
      u.job_title,
      u.hourly_rate,
      a.date,
      a.check_in,
      a.check_out,
      ROUND(
        TIME_TO_SEC(TIMEDIFF(a.check_out, a.check_in)) / 3600,
        2
      ) AS actual_hours,
      CASE WHEN h.id IS NOT NULL THEN 1 ELSE 0 END AS is_holiday,
      a.status
    FROM attendance a
    JOIN users u ON u.id = a.user_id
    LEFT JOIN holidays h ON h.holiday_date = a.date
    WHERE a.user_id = ?
      AND YEAR(a.date) = ?
      AND MONTH(a.date) = ?
    ORDER BY a.date
  `;

  db.query(sql, [userId, year, month], (err, rows) => {
    if (err || rows.length === 0) {
      return res.status(404).json({ message: "No salary data" });
    }

function hoursToHHMM(hours) {
  const totalMinutes = Math.round(hours * 60);
  const h = String(Math.floor(totalMinutes / 60)).padStart(2, "0");
  const m = String(totalMinutes % 60).padStart(2, "0");
  return `${h}:${m}`;
}

    const emp = rows[0];
    const rate = Number(emp.hourly_rate) || 0;

    let totalActual = 0;
    let totalNormal = 0;
    let totalOT = 0;
    let absentCount = 0;

    /* =========================
       TIME UTILITY
    ========================= */
    const toSec = t => {
      const [h, m, s] = t.split(":").map(Number);
      return h * 3600 + m * 60 + s;
    };

    /* =========================
       CALCULATIONS (NO PDF HERE)
    ========================= */
    rows.forEach(r => {

      if (r.status === "Absent") {
        absentCount++;
        return;
      }

      if (r.status === "Leave") return;
      if (!r.check_in || !r.check_out) return;

      const actual = Number(r.actual_hours) || 0;
      totalActual += actual;

      let normal = 0;
      let ot = 0;

      const isSunday = new Date(r.date).getDay() === 0;
      const isHoliday = r.is_holiday === 1;

      if (isSunday || isHoliday) {
        ot = actual;
      } else {
        const inSec = toSec(r.check_in);
        const outSec = toSec(r.check_out);

        const startNormal = toSec("10:00:00");
        const endNormal = toSec("17:00:00");

        const normalSec = Math.max(
          Math.min(outSec, endNormal) - Math.max(inSec, startNormal),
          0
        );

        normal = normalSec / 3600;
        ot = (actual * 3600 - normalSec) / 3600;
      }

      totalNormal += normal;
      totalOT += ot;
    });

    const normalSalary = totalNormal * rate;
    const otSalary = totalOT * (rate + 10);
    const grossSalary = normalSalary + otSalary;
    const perDaySalary = rate * 7;
    const salaryDeduction = absentCount * perDaySalary;
    const finalSalary = grossSalary - salaryDeduction;

    /* =========================
       PDF SETUP
    ========================= */
    const doc = new PDFDocument({ size: "A4", margin: 40 });
    res.setHeader("Content-Type", "application/pdf");
    res.setHeader(
      "Content-Disposition",
      `attachment; filename=Salary_Certificate_${emp.name}_${month}_${year}.pdf`
    );
    doc.pipe(res);

    const logoPath = path.join(__dirname, "../public/images/logo.png");
    if (fs.existsSync(logoPath)) {
      const logoWidth = 60;
      doc.image(logoPath, (doc.page.width - logoWidth) / 2, doc.y, {
        width: logoWidth
      });
      doc.moveDown(5);
    }

    /* =========================
       HEADER
    ========================= */
    doc.font("Helvetica-Bold").fontSize(18).text("DREAMTECH", { align: "center" });
    doc.fontSize(13).text("Salary Certificate", { align: "center" });
    doc.moveDown();
    doc.moveTo(40, doc.y).lineTo(555, doc.y).stroke();

    /* =========================
       EMPLOYEE DETAILS
    ========================= */
    doc.moveDown();
    doc.font("Helvetica").fontSize(11);
    doc.text(`Employee Name : ${emp.name}`);
    doc.text(`Designation   : ${emp.job_title || "-"}`);
    doc.text(`Salary Month  : ${month}/${year}`);
    doc.text(`Hourly Rate   : Rs. ${rate.toFixed(2)}`);

    /* =========================
       ATTENDANCE TABLE
    ========================= */
    doc.moveDown();
    doc.font("Helvetica-Bold").text("Attendance Breakdown");
    doc.moveDown(0.4);

    doc.fontSize(10).font("Helvetica-Bold")
      .text("Date", 40, doc.y, { continued: true })
      .text("In", 135, doc.y, { continued: true })
      .text("Out", 220, doc.y, { continued: true })
      .text("Actual", 310, doc.y, { continued: true })
      .text("Normal", 365, doc.y, { continued: true })
      .text("OT", 430, doc.y);

    doc.moveDown(0.3);
    doc.moveTo(40, doc.y).lineTo(555, doc.y).stroke();
    doc.moveDown(0.4);
    doc.font("Helvetica").fontSize(9);

    /* =========================
       TABLE ROWS (PDF ONLY)
    ========================= */
    rows.forEach(r => {

      /* ABSENT ROW */
      if (r.status === "Absent") {
        doc.font("Helvetica");
        doc.text(String(r.date).split("T")[0], 40, doc.y, { continued: true });
        doc.text("-", 110, doc.y, { continued: true });
        doc.text("-", 205, doc.y, { continued: true });
        doc.text("00:00", 305, doc.y, { continued: true });
        doc.text("00:00", 370, doc.y, { continued: true });
        doc.text("00:00", 445, doc.y);
        doc.font("Helvetica");
        doc.moveDown(0.2);
        return;
      }

      if (r.status === "Leave") return;
      if (!r.check_in || !r.check_out) return;

      const actual = Number(r.actual_hours) || 0;
      let normal = 0;
      let ot = 0;

      const isSunday = new Date(r.date).getDay() === 0;
      const isHoliday = r.is_holiday === 1;

      if (isSunday || isHoliday) {
        ot = actual;
      } else {
        const inSec = toSec(r.check_in);
        const outSec = toSec(r.check_out);

        const startNormal = toSec("10:00:00");
        const endNormal = toSec("17:00:00");

        const normalSec = Math.max(
          Math.min(outSec, endNormal) - Math.max(inSec, startNormal),
          0
        );

        normal = normalSec / 3600;
        ot = (actual * 3600 - normalSec) / 3600;
      }

      doc.text(String(r.date).split("T")[0], 40, doc.y, { continued: true });
      doc.text(r.check_in, 110, doc.y, { continued: true });
      doc.text(r.check_out, 170, doc.y, { continued: true });
      doc.text(hoursToHHMM(actual), 240, doc.y, { continued: true });
      doc.text(hoursToHHMM(normal), 310, doc.y, { continued: true });
      doc.text(hoursToHHMM(ot), 390, doc.y);

      doc.moveDown(0.2);
    });

    /* =========================
       SUMMARY
    ========================= */
    doc.moveDown(1);
    doc.font("Helvetica-Bold");
    doc.text(`Total Actual Hours  : ${totalActual.toFixed(2)}`);
    doc.text(`Total Normal Hours  : ${totalNormal.toFixed(2)}`);
    doc.text(`Total OT Hours      : ${totalOT.toFixed(2)}`);

    doc.moveDown(0.5);
    doc.font("Helvetica");
    doc.text(`Normal Salary       : Rs. ${normalSalary.toFixed(2)}`);
    doc.text(`OT Salary           : Rs. ${otSalary.toFixed(2)}`);
    doc.text(`Gross Salary        : Rs. ${grossSalary.toFixed(2)}`);
    doc.text(`Absent Days         : ${absentCount}`);
    doc.text(`Salary Deduction    : Rs. ${salaryDeduction.toFixed(2)}`);

    doc.moveDown(0.3);
    doc.font("Helvetica-Bold");
    doc.text(`Net Payable Salary  : Rs. ${finalSalary.toFixed(2)}`);

    doc.moveDown(2);
    doc.fontSize(9).font("Helvetica");
    doc.text("This is a system generated salary certificate.", { align: "center" });
    doc.moveDown(3);
    doc.text("For DREAMTECH", { align: "right" });
    doc.moveDown(1);
    doc.text("Authorized Signatory", { align: "right" });

    doc.end();
  });
});

module.exports = router;

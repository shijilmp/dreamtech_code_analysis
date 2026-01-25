const db = require("../db");

module.exports = function loadUser(req, res, next) {
  const userId = req.user.userId;

  const sql = `
    SELECT attendance_mode,
           location_name,
           latitude,
           longitude,
           location_radius
    FROM users
    WHERE id = ?
  `;

  db.query(sql, [userId], (err, rows) => {
    if (err) return res.status(500).json({ message: "DB error" });
    if (!rows.length) return res.status(401).json({ message: "User not found" });

    req.currentUser = rows[0];
    next();
  });
};

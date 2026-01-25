/* =========================
   AUTH CHECK
========================= */
const role = localStorage.getItem("role");
const token = localStorage.getItem("token");

if (!token || !["admin", "dtop", "dtacc"].includes(role)) {
  window.location.href = "/";
}

/* =========================
   INITIAL LOAD
========================= */
window.onload = () => {
  loadUsers();
  loadAttendanceTable();
};

/* =========================
   LOAD ATTENDANCE TABLE
========================= */
function loadAttendanceTable() {
  fetch("/api/admin/attendance", {
    headers: { Authorization: "Bearer " + token }
  })
    .then(res => res.json())
    .then(data => {
      const table = document.getElementById("table");

      /* ✅ FULL REBUILD — forces repaint */
      table.innerHTML = `
  <tr>
    <th>Name</th>
    <th>Date</th>
    <th>Status</th>
    <th>Check In</th>
    <th>Check Out</th>
    <th>Working Duration</th>
    <th>Over Time</th>
    <th>Source</th>
    <th>Location</th>
    <th>Approval</th>
  </tr>
`;



data.forEach(row => {
  const dateOnly = row.date.split("T")[0];
  const overtime = row.overtime || "00:00:00";

  const overtimeStyle =
    overtime !== "00:00:00"
      ? "background:#f8d7da;color:#842029;font-weight:bold;text-align:center"
      : "text-align:center";

  const isSunday = new Date(dateOnly).getDay() === 0;
  const isHoliday = Number(row.is_holiday) === 1;

  const rowStyle =
    (isSunday || isHoliday)
      ? "background:#f8d7da;color:#842029;font-weight:bold;"
      : "";

  // ✅ FIX 1 — calculate BEFORE template
  const statusCell =
    role === "admin" &&
    row.approval_status === "PENDING" &&
    row.prev_status
      ? `<small><b>Old:</b> ${row.prev_status}<br><b>New:</b> ${row.status}</small>`
      : row.status;

  const checkInCell = row.prev_check_in
    ? `<small>${row.prev_check_in} → <b>${row.check_in}</b></small>`
    : (row.check_in || "-");

  const checkOutCell = row.prev_check_out
    ? `<small>${row.prev_check_out} → <b>${row.check_out}</b></small>`
    : (row.check_out || "-");

  table.innerHTML += `
    <tr style="${rowStyle}">
      <td>${row.name}</td>
      <td>${dateOnly}</td>
      <td>${statusCell}</td>
      <td>${checkInCell}</td>
      <td>${checkOutCell}</td>
      <td>${row.working_duration || "00:00:00"}</td>
      <td style="${overtimeStyle}">${overtime}</td>
      <td style="font-weight:bold;">
  ${
    row.attendance_source === "LOCATION"
      ? '<span style="color:green;">📍 LOCATION</span>'
      : row.attendance_source === "QR"
        ? '<span style="color:#0d6efd;">🔳 QR</span>'
        : '<span style="color:#6c757d;">💻 WEB</span>'
  }
</td>


    <td>
      ${
        row.attendance_source === "LOCATION"
          ? (row.attendance_location || "-")
          : "-"
      }
    </td>


      <td style="${
        row.approval_status === "PENDING"
          ? "color:#856404;font-weight:bold"
          : "color:#155724"
      }">
        ${
          role === "admin" && row.approval_status === "PENDING"
            ? `<button onclick="approveAttendance(${row.user_id}, '${dateOnly}')">
                 ✅ Approve
               </button>`
            : row.approval_status || "PENDING"
        }
      </td>
    </tr>
  `;
});

    })
    .catch(err => {
      console.error("Attendance load error:", err);
      alert("Failed to load attendance");
    });
}
/* =========================
   APPLY LEAVE (ADMIN)
========================= */
function applyLeave() {
  const userEl = document.getElementById("leaveUser");
  const dateEl = document.getElementById("leaveDate");

  if (!userEl || !dateEl) {
    alert("Leave form elements missing");
    return;
  }

  const userId = userEl.value;
  const date = dateEl.value;

  if (!userId || !date) {
    alert("Select employee and date");
    return;
  }

  fetch("/api/admin/leave", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: "Bearer " + token
    },
    body: JSON.stringify({ user_id: userId, date })
  })
    .then(res => res.json())
    .then(data => {
      alert(data.message || "Leave applied");
      loadAttendanceTable(); // ✅ refresh full table
    })
    .catch(err => {
      console.error("Apply leave error:", err);
      alert("Server / DB error");
    });
}

/* =========================
   LOAD SINGLE ATTENDANCE
========================= */
function loadAttendance() {
  const uid = document.getElementById("modEmp")?.value;
  const date = document.getElementById("attDate")?.value;

  // ✅ Do nothing if page just loaded
  if (!uid || !date) {
    return;
  }

  fetch(`/api/admin/attendance/${uid}/${date}`, {
    headers: {
      Authorization: "Bearer " + localStorage.getItem("token")
    }
  })
    .then(r => r.json())
    .then(d => {
      const statusEl = document.getElementById("status");
      const checkInEl = document.getElementById("checkIn");
      const checkOutEl = document.getElementById("checkOut");

      if (!d) {
        statusEl.value = "Absent";
        checkInEl.value = "";
        checkOutEl.value = "";
        return;
      }

      statusEl.value = d.status || "Absent";
      checkInEl.value = d.check_in || "";
      checkOutEl.value = d.check_out || "";
    })
    .catch(err => {
      console.error("Load attendance error:", err);
    });
}


/* =========================
   SAVE / UPDATE ATTENDANCE
========================= */
function saveAttendance() {
  const payload = {
    user_id: document.getElementById("modEmp").value,
    date: document.getElementById("attDate").value,
    status: document.getElementById("status").value,
    check_in: document.getElementById("checkIn").value || null,
    check_out: document.getElementById("checkOut").value || null
  };

  fetch("/api/admin/attendance/update", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: "Bearer " + token
    },
    body: JSON.stringify(payload)
  })
    .then(res => res.json())
    .then(data => {

      /* ✅ FORCE refresh FIRST */
      loadAttendanceTable();

      /* ✅ Show alert AFTER repaint */
      setTimeout(() => {
        alert(data.message || "Attendance updated successfully");
      }, 50);

    })
    .catch(err => {
      console.error("Save attendance error:", err);
      alert("Server / DB error");
    });
}

/* =========================
   LOAD USERS (EMPLOYEES)
========================= */
function loadUsers() {
  fetch("/api/admin/users", {
    headers: { Authorization: "Bearer " + token }
  })
    .then(res => res.json())
    .then(users => {

      const role = localStorage.getItem("role");
      const leaveUser = document.getElementById("leaveUser");
      const modEmp = document.getElementById("modEmp");

      if (leaveUser) leaveUser.innerHTML = "";
      if (modEmp && (role === "admin" || role === "dtacc")) {
        modEmp.innerHTML = "";
      }

      users.forEach(u => {
        if (u.role !== "employee") return;

        // Apply Leave → admin + dtop
        if (leaveUser) {
          const o1 = document.createElement("option");
          o1.value = u.id;
          o1.textContent = u.name;
          leaveUser.appendChild(o1);
        }

        // Modify Attendance → admin + dtacc ONLY
        if (modEmp && (role === "admin" || role === "dtacc")) {
          const o2 = document.createElement("option");
          o2.value = u.id;
          o2.textContent = u.name;
          modEmp.appendChild(o2);
        }
      });
    })
    .catch(err => {
      console.error("Load users error:", err);
    });
}

/* =========================
   DOWNLOAD PDF
========================= */
function downloadPDF() {
  fetch("/api/admin/attendance/pdf", {
    headers: {
      Authorization: "Bearer " + token
    }
  })
    .then(res => {
      if (!res.ok) throw new Error("PDF failed");
      return res.blob();
    })
    .then(blob => {
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "DREAMTECH_Attendance.pdf";
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
    })
    .catch(err => {
      console.error("PDF error:", err);
      alert("PDF download failed");
    });
}

function approveAttendance(userId, date) {
  if (!confirm("Approve this attendance entry?")) return;

  fetch("/api/admin/attendance/approve", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: "Bearer " + token
    },
    body: JSON.stringify({ user_id: userId, date })
  })
    .then(res => res.json())
    .then(data => {
      alert(data.message || "Attendance approved");
      loadAttendanceTable(); // refresh table
    })
    .catch(err => {
      console.error("Approve error:", err);
      alert("Approval failed");
    });
}


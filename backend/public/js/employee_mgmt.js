const token = localStorage.getItem("token");
if (!token || localStorage.getItem("role") !== "admin") {
  window.location.href = "/";
}

/* =========================
   LOAD EMPLOYEES
========================= */
function loadEmployees() {
  fetch("/api/admin/employees", {
    headers: { Authorization: "Bearer " + token }
  })
    .then(res => res.json())
    .then(rows => {
      const tbody = document.getElementById("empTableBody");
      tbody.innerHTML = "";

      rows.forEach(emp => {
        const img = emp.photo
          ? `<img src="${emp.photo}" width="40">`
          : "-";
const mode = emp.attendance_mode || "QR";
const locationName =
  mode === "LOCATION" ? (emp.location_name || "-") : "-";

const latLng =
  mode === "LOCATION" && emp.latitude && emp.longitude
    ? `${emp.latitude}, ${emp.longitude}`
    : "-";

const radius =
  mode === "LOCATION" ? (emp.location_radius || "-") : "-";

tbody.innerHTML += `
  <tr>
    <td>${emp.id}</td>

    <td>
      ${emp.name}
      ${
        mode === "LOCATION"
          ? '<span style="color:green;font-size:12px;"> (Location)</span>'
          : '<span style="color:#0d6efd;font-size:12px;"> (QR)</span>'
      }
    </td>

    <td>${emp.email}</td>
    <td>${emp.role}</td>
    <td>${emp.job_title || "-"}</td>
    <td>${emp.hourly_rate || 0}</td>

    <td>${locationName}</td>
    <td>${latLng}</td>
    <td>${radius}</td>

    <td>${img}</td>

    <td>
  <button class="action-btn edit-btn" title="Edit"
    onclick="editEmployee(${emp.id})">

    <svg width="16" height="16" viewBox="0 0 24 24" fill="none"
      stroke="currentColor" stroke-width="2"
      stroke-linecap="round" stroke-linejoin="round">
      <path d="M12 20h9"/>
      <path d="M16.5 3.5a2.1 2.1 0 013 3L7 19l-4 1 1-4 12.5-12.5z"/>
    </svg>

  </button>

  <button class="action-btn delete-btn" title="Delete"
    onclick="deleteEmployee(${emp.id})">

    <svg width="16" height="16" viewBox="0 0 24 24" fill="none"
      stroke="currentColor" stroke-width="2"
      stroke-linecap="round" stroke-linejoin="round">
      <polyline points="3 6 5 6 21 6"/>
      <path d="M19 6l-1 14a2 2 0 01-2 2H8a2 2 0 01-2-2L5 6"/>
      <path d="M10 11v6"/>
      <path d="M14 11v6"/>
    </svg>

  </button>
</td>


  </tr>
`;

      });
    })
    .catch(err => {
      console.error("Failed to load employees", err);
      alert("Failed to load employees");
    });
}

/* =========================
   ADD EMPLOYEE
========================= */
function addEmployee() {
  window.location.href = "/pages/employee_edit.html";
}

/* =========================
   EDIT EMPLOYEE
========================= */
function editEmployee(id) {
  window.location.href = `/pages/employee_edit.html?id=${id}`;
}

/* =========================
   DELETE EMPLOYEE
========================= */
function deleteEmployee(id) {
  if (!confirm("Delete this employee?")) return;

  fetch(`/api/admin/employee/${id}`, {
    method: "DELETE",
    headers: { Authorization: "Bearer " + token }
  })
    .then(res => res.json())
    .then(d => {
      alert(d.message);
      loadEmployees();
    });
}

function goBack() {
  window.location.href = "/pages/attendance.html";
}

window.onload = loadEmployees;
/* =========================
   HOLIDAY MASTER
========================= */

function loadHolidays() {
  fetch("/api/admin/holidays", {
    headers: { Authorization: "Bearer " + token }
  })
    .then(res => res.json())
    .then(rows => {
      const tbody = document.getElementById("holidayTable");
      tbody.innerHTML = "";

      rows.forEach(h => {
        tbody.innerHTML += `
  <tr>
    <td>${h.holiday_date}</td>
    <td>${h.title}</td>
    <td>

      <!-- EDIT -->
      <button
  class="action-btn edit-btn"
  title="Edit Holiday"
  onclick="editHoliday(${h.id}, '${h.holiday_date}', '${h.title.replace(/'/g, "\\'")}')">

  <svg width="16" height="16"
    viewBox="0 0 24 24" fill="none"
    stroke="currentColor" stroke-width="2"
    stroke-linecap="round" stroke-linejoin="round">
    <path d="M12 20h9"/>
    <path d="M16.5 3.5a2.1 2.1 0 013 3L7 19l-4 1 1-4 12.5-12.5z"/>
  </svg>

</button>


     <button
  class="action-btn delete-btn"
  title="Delete Holiday"
  onclick="deleteHoliday(${h.id})">

  <svg width="16" height="16"
    viewBox="0 0 24 24" fill="none"
    stroke="currentColor" stroke-width="2"
    stroke-linecap="round" stroke-linejoin="round">
    <polyline points="3 6 5 6 21 6"/>
    <path d="M19 6l-1 14a2 2 0 01-2 2H8a2 2 0 01-2-2L5 6"/>
    <path d="M10 11v6"/>
    <path d="M14 11v6"/>
  </svg>

</button>


    </td>
  </tr>
`;

      });
    });
}

function openHolidayForm() {
  document.getElementById("holidayForm").style.display = "block";
  document.getElementById("holidayId").value = "";
  document.getElementById("holidayDate").value = "";
  document.getElementById("holidayTitle").value = "";
}

function closeHolidayForm() {
  document.getElementById("holidayForm").style.display = "none";
}

function editHoliday(id, date, title) {
  document.getElementById("holidayForm").style.display = "block";
  document.getElementById("holidayId").value = id;
  document.getElementById("holidayDate").value = date;
  document.getElementById("holidayTitle").value = title;
}

function saveHoliday() {
  const payload = {
    id: document.getElementById("holidayId").value || null,
    holiday_date: document.getElementById("holidayDate").value,
    title: document.getElementById("holidayTitle").value
  };

  fetch("/api/admin/holiday/save", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: "Bearer " + token
    },
    body: JSON.stringify(payload)
  })
    .then(res => res.json())
    .then(d => {
      alert(d.message);
      closeHolidayForm();
      loadHolidays();
    });
}

function deleteHoliday(id) {
  if (!confirm("Delete holiday?")) return;

  fetch(`/api/admin/holiday/${id}`, {
    method: "DELETE",
    headers: { Authorization: "Bearer " + token }
  })
    .then(res => res.json())
    .then(d => {
      alert(d.message);
      loadHolidays();
    });
}

/* LOAD WITH PAGE */
window.onload = () => {
  loadEmployees();
  loadHolidays();
};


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

        tbody.innerHTML += `
          <tr>
            <td>${emp.id}</td>
            <td>${emp.name}</td>
            <td>${emp.email}</td>
            <td>${emp.role}</td>
            <td>${emp.job_title || "-"}</td>
            <td>${emp.hourly_rate || 0}</td>
            <td>${img}</td>
            <td>
              <button onclick="editEmployee(${emp.id})">✏ Edit</button>
              <button onclick="deleteEmployee(${emp.id})">🗑 Delete</button>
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
              <button onclick="editHoliday(${h.id}, '${h.holiday_date}', '${h.title}')">✏</button>
              <button onclick="deleteHoliday(${h.id})">🗑</button>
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


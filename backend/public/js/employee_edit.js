const token = localStorage.getItem("token");
if (!token || localStorage.getItem("role") !== "admin") {
  window.location.href = "/";
}

const empIdInput = document.getElementById("empId");
const nameInput = document.getElementById("name");
const emailInput = document.getElementById("email");
const passwordInput = document.getElementById("password");
const jobInput = document.getElementById("job");
const rateInput = document.getElementById("rate");
const roleInput = document.getElementById("role");
const photoInput = document.getElementById("photo");
const previewImg = document.getElementById("preview");
const attendanceModeInput = document.getElementById("attendance_mode");
const locationFields = document.getElementById("locationFields");
const locationNameInput = document.getElementById("location_name");
const latitudeInput = document.getElementById("latitude");
const longitudeInput = document.getElementById("longitude");
const radiusInput = document.getElementById("location_radius");
const params = new URLSearchParams(window.location.search);
const empId = params.get("id");

attendanceModeInput.addEventListener("change", () => {
  locationFields.style.display =
    attendanceModeInput.value === "LOCATION" ? "block" : "none";
});

/* =========================
   LOAD EMPLOYEE (EDIT MODE)
========================= */
if (empId) {
  fetch("/api/admin/employees", {
    headers: { Authorization: "Bearer " + token }
  })
    .then(res => res.json())
    .then(rows => {
      const emp = rows.find(e => e.id == empId);
      if (!emp) {
        alert("Employee not found");
        return;
      }

      empIdInput.value = emp.id;
      nameInput.value = emp.name;
      emailInput.value = emp.email;
      jobInput.value = emp.job_title || "";
      rateInput.value = emp.hourly_rate || "";
      roleInput.value = emp.role;

attendanceModeInput.value = emp.attendance_mode || "QR";

locationNameInput.value = emp.location_name || "";
latitudeInput.value = emp.latitude || "";
longitudeInput.value = emp.longitude || "";
radiusInput.value = emp.location_radius || 50;

locationFields.style.display =
  attendanceModeInput.value === "LOCATION" ? "block" : "none";

      if (emp.photo) {
        previewImg.src = emp.photo;
      }
    })
    .catch(err => {
      console.error("Load employee failed", err);
      alert("Failed to load employee");
    });
}

/* =========================
   PHOTO PREVIEW
========================= */
function previewPhoto(event) {
  const file = event.target.files[0];
  if (!file) return;

  if (file.size > 1024 * 1024) {
    alert("Photo must be under 1MB");
    photoInput.value = "";
    return;
  }

  const reader = new FileReader();
  reader.onload = e => {
    previewImg.src = e.target.result;
  };
  reader.readAsDataURL(file);
}

/* =========================
   SAVE EMPLOYEE
========================= */
function saveEmployee() {
  const name = nameInput.value.trim();
  const email = emailInput.value.trim();
  const role = roleInput.value;
  const job = jobInput.value.trim();
  const rate = rateInput.value || 0;
  const pwd = passwordInput.value.trim();

  if (!name || !email) {
    alert("Name and Email are required");
    return;
  }

  if (!empId && !pwd) {
    alert("Password is required for new employee");
    return;
  }

  const formData = new FormData();
  formData.append("id", empIdInput.value || "");
  formData.append("name", name);
  formData.append("email", email);
  formData.append("role", role);
  formData.append("job_title", job);
  formData.append("hourly_rate", rate);
formData.append("attendance_mode", attendanceModeInput.value);

if (attendanceModeInput.value === "LOCATION") {
  formData.append("location_name", locationNameInput.value);
  formData.append("latitude", latitudeInput.value);
  formData.append("longitude", longitudeInput.value);
  formData.append("location_radius", radiusInput.value);
} else {
  formData.append("location_name", "");
  formData.append("latitude", "");
  formData.append("longitude", "");
  formData.append("location_radius", "");
}


  if (pwd) {
    formData.append("password", pwd);
  }

  if (photoInput.files[0]) {
    formData.append("photo", photoInput.files[0]);
  }

  fetch("/api/admin/employee/save", {
    method: "POST",
    headers: {
      Authorization: "Bearer " + token
    },
    body: formData
  })
    .then(res => res.json())
    .then(data => {
      alert(data.message || "Saved successfully");
      window.location.href = "/pages/employee_mgmt.html";
    })
    .catch(err => {
      console.error("Save failed", err);
      alert("Save failed");
    });
}

function cancel() {
  window.location.href = "/pages/employee_mgmt.html";
}

console.log("attendance.js loaded");
const role = localStorage.getItem("role");


const token = localStorage.getItem("token");
if (!token) {
  window.location.href = "/";
}

async function handleResponse(res) {
  const text = await res.text();
  try {
    return JSON.parse(text);
  } catch {
    return { message: text || "Unexpected server response" };
  }
}

function showMessage(text, type = "success") {
  const msg = document.getElementById("statusMsg");
  if (!msg) return;

  msg.innerText = text;
  msg.style.display = "block";
  msg.style.fontWeight = "bold";
  msg.style.textAlign = "center";

  if (type === "success") {
    msg.style.background = "#198754"; // green
    msg.style.color = "white";
  } else {
    msg.style.background = "#dc3545"; // red
    msg.style.color = "white";
  }

  // auto hide
  setTimeout(() => {
    msg.style.display = "none";
  }, 4000);
}

async function checkIn() {
  showMessage("Checking in...", "success");

  const res = await fetch("/api/attendance/checkin", {
    method: "POST",
    headers: { Authorization: "Bearer " + token }
  });

  const data = await handleResponse(res);

  if (!res.ok) {
    showMessage(data.message || "Check-In failed", "error");
    return;
  }

  showMessage(
    data.message + (data.time ? " at " + data.time : ""),
    "success"
  );
}

async function checkOut() {
  showMessage("Checking out...", "success");

  const res = await fetch("/api/attendance/checkout", {
    method: "POST",
    headers: { Authorization: "Bearer " + token }
  });

  const data = await handleResponse(res);

  if (!res.ok) {
    showMessage(data.message || "Check-Out failed", "error");
    return;
  }

  showMessage(
    data.message + (data.time ? " at " + data.time : ""),
    "success"
  );
}

function logout() {
  localStorage.clear();
  window.location.href = "/";
}

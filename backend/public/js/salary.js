const token = localStorage.getItem("token");

function hoursToHHMM(hours) {
  const totalMinutes = Math.round(hours * 60);
  const h = String(Math.floor(totalMinutes / 60)).padStart(2, "0");
  const m = String(totalMinutes % 60).padStart(2, "0");
  return `${h}:${m}`;
}

const role = localStorage.getItem("role");

if (!token || !["admin", "dtop", "dtacc"].includes(role)) {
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
      const sel = document.getElementById("empSelect");
      sel.innerHTML = "";
      rows.forEach(e => {
        if (e.role === "employee") {
          const o = document.createElement("option");
          o.value = e.id;
          o.textContent = `${e.name} (${e.hourly_rate}/hr)`;
          o.dataset.rate = e.hourly_rate;
          sel.appendChild(o);
        }
      });
    });
}

/* =========================
   LOAD SALARY DATA
========================= */
function toSec(t) {
  const [h, m, s] = t.split(":").map(Number);
  return h * 3600 + m * 60 + s;
}

function isSunday(dateStr) {
  return new Date(dateStr).getDay() === 0;
}

function loadSalary() {
  const empSel = document.getElementById("empSelect");
  const userId = empSel.value;
  const rate = Number(empSel.selectedOptions[0].dataset.rate);

  const year = document.getElementById("year").value;
  const month = document.getElementById("month").value;

  if (!userId) {
    alert("Select employee");
    return;
  }

  fetch(`/api/admin/salary?userId=${userId}&year=${year}&month=${month}`, {
  headers: { Authorization: "Bearer " + token }
})

    .then(res => res.json())
    .then(data => {

  /* =========================
     🔒 SALARY LOCK CHECK
  ========================= */
  if (data.locked) {
    alert(data.message || "Salary locked until approval");

    // Clear table
    document.getElementById("attTable").innerHTML = "";

    // Clear summary
    document.getElementById("totNormal").innerText = "0";
    document.getElementById("totOT").innerText = "0";
    document.getElementById("normalSalary").innerText = "₹ 0.00";
    document.getElementById("otSalary").innerText = "₹ 0.00";
    document.getElementById("grossSalary").innerText = "₹ 0.00";
    document.getElementById("absentCount").innerText = "0";
    document.getElementById("salaryDeduction").innerText = "₹ 0.00";
    document.getElementById("finalSalary").innerText = "₹ 0.00";

    return; // ⛔ STOP HERE
  }

  // ✅ From here onwards → data IS rows[]
  const rows = data;

      const table = document.getElementById("attTable");

      table.innerHTML = `
        <tr>
          <th>Date</th>
          <th>Check In</th>
          <th>Check Out</th>
          <th>Actual Hrs</th>
          <th>Normal Hrs</th>
          <th>OT Hrs</th>
        </tr>
      `;

      let totalActual = 0;
      let totalNormal = 0;
      let totalOT = 0;

let absentCount = 0;

      rows.forEach(r => {
const actual = Number(r.actual_hours) || 0;
totalActual += actual;   // 👈 ADD THIS LINE


let normal = 0;
let ot = 0;
const isSpecialOT = isSunday(r.date) || Number(r.is_holiday || 0) === 1;

/* =========================
   ABSENT HANDLING
========================= */
if (r.status === "Absent") {
  absentCount++;

  table.innerHTML += `
    <tr style="background:#f8d7da;color:#842029;font-weight:bold">
      <td>${r.date}</td>
      <td>-</td>
      <td>-</td>
      <td>00:00</td>
      <td>00:00</td>
      <td>00:00</td>
    </tr>
  `;
  return; // ⛔ do not calculate salary
}

/* =========================
   LEAVE → SKIP COMPLETELY
========================= */
if (r.status === "Leave") {
  return;
}


/* ✅ Sunday OR Holiday → FULL OT */
if (isSunday(r.date) || r.is_holiday === 1) {
  ot = actual;
}
 
/* ✅ Weekday calculation */
else if (r.check_in && r.check_out) {
  const inSec = toSec(r.check_in);
  const outSec = toSec(r.check_out);

  const startNormal = toSec("10:00:00");
  const endNormal = toSec("17:00:00");

  const normalSec = Math.max(
    Math.min(outSec, endNormal) - Math.max(inSec, startNormal),
    0
  );

  const actualSec = (actual * 3600);

  normal = normalSec / 3600;
  ot = (actualSec - normalSec) / 3600;
}


  totalNormal += normal;
  totalOT += ot;

  table.innerHTML += `
  <tr>
    <td style="
      ${isSpecialOT ? "font-weight:bold;color:#842029;" : ""}
    ">
      ${r.date}
    </td>
    <td>${r.check_in || "-"}</td>
    <td>${r.check_out || "-"}</td>
    <td>${hoursToHHMM(actual)}</td>
    <td>${hoursToHHMM(normal)}</td>
    <td class="${ot > 0 ? "ot" : ""}">
      ${hoursToHHMM(ot)}
    </td>
  </tr>
`;


});

/* =========================
   TOTAL ROW (HH:MM)
========================= */
table.innerHTML += `
  <tr style="font-weight:bold;background:#bcd6f7">
    <td colspan="3">Total Hrs</td>
    <td>${hoursToHHMM(totalActual)}</td>
    <td>${hoursToHHMM(totalNormal)}</td>
    <td class="${totalOT > 0 ? "ot" : ""}">
      ${hoursToHHMM(totalOT)}
    </td>
  </tr>
`;

      const normalSalary = totalNormal * rate;
      const otSalary = totalOT * (rate + 10);
      const grossSalary = normalSalary + otSalary;

      // 1 day = 7 hrs normal salary
      const perDaySalary = rate * 7;
      const salaryDeduction = absentCount * perDaySalary;

      const finalSalary = grossSalary - salaryDeduction;



      document.getElementById("totNormal").innerText =
        totalNormal.toFixed(2);

      document.getElementById("totOT").innerText =
        totalOT.toFixed(2);


      document.getElementById("normalSalary").innerText =
        "₹ " + normalSalary.toFixed(2);

      document.getElementById("otSalary").innerText =
        "₹ " + otSalary.toFixed(2);

      document.getElementById("grossSalary").innerText =
        "₹ " + grossSalary.toFixed(2);

      document.getElementById("absentCount").innerText =
        absentCount;

      document.getElementById("salaryDeduction").innerText =
        "₹ " + salaryDeduction.toFixed(2);

      document.getElementById("finalSalary").innerText =
        "₹ " + finalSalary.toFixed(2);

    })
    .catch(err => {
      console.error(err);
      alert("Failed to load salary");
    });
}
/* =========================
   DOWNLOAD SALARY CERTIFICATE PDF
========================= */
function downloadSalaryPDF() {
  const empSel = document.getElementById("empSelect");
  const userId = empSel.value;
  const empName = empSel.selectedOptions[0].textContent;
  const year = document.getElementById("year").value;
  const month = document.getElementById("month").value;

  if (!userId) {
    alert("Select employee first");
    return;
  }

  fetch(`/api/admin/salary/pdf?userId=${userId}&year=${year}&month=${month}`, {
    headers: { Authorization: "Bearer " + token }
  })
    .then(res => {
      if (!res.ok) throw new Error("PDF failed");
      return res.blob();
    })
    .then(blob => {
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `Salary_Certificate_${empName}_${month}_${year}.pdf`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
    })
    .catch(err => {
      console.error(err);
      alert("Failed to download salary certificate");
    });
}

/* =========================
   INIT
========================= */
window.onload = loadEmployees;

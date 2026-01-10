document.addEventListener("DOMContentLoaded", () => {
  const token = localStorage.getItem("token");
  if (!token) {
    window.location.href = "/";
    return;
  }

  /* =========================
     EMPLOYEE INFO
  ========================= */
  document.getElementById("empName").innerText =
    "Welcome, " + (localStorage.getItem("userName") || "Employee");

  document.getElementById("empEmail").innerText =
    localStorage.getItem("userEmail") || "";

  /* =========================
     LOAD CALENDAR DATA
  ========================= */
  fetch("/api/employee/attendance/calendar", {
    headers: { Authorization: "Bearer " + token }
  })
    .then(res => res.json())
    .then(data => {

      const events = [];

      /* 🔑 STORE HOLIDAY DATES FOR POPUP LOGIC */
      window.holidayDates = data.holidays.map(h => h.date);

      /* =========================
         ATTENDANCE EVENTS
      ========================= */
      const colorMap = {
        "ON DUTY": "#0f9d58",
        "LEAVE": "#f4b400",
        "ABSENT": "#db4437"
      };

      data.attendance.forEach(r => {
        events.push({
          start: r.date,
          allDay: true,
          display: "background",
          backgroundColor: colorMap[r.status],
          extendedProps: { status: r.status }
        });
      });

      /* =========================
         HOLIDAY EVENTS
      ========================= */
      data.holidays.forEach(h => {
        events.push({
          title: "🎉 " + h.title,
          start: h.date,
          allDay: true,
          display: "background",
          backgroundColor: "#cff4fc",
          extendedProps: {
            status: "HOLIDAY",
            label: h.title
          }
        });
      });

      const calendar = new FullCalendar.Calendar(
        document.getElementById("calendar"),
        {
          initialView: "dayGridMonth",
          height: "auto",
          buttonText: { today: "Today" },
          events,

          datesSet(info) {
            const viewDate = info.view.currentStart;
            loadAttendanceSummary(
              viewDate.getFullYear(),
              viewDate.getMonth() + 1
            );
          },

          eventDidMount(info) {
            info.el.style.backgroundColor =
              info.event.backgroundColor;
            info.el.style.opacity = "1";
          },

          dateClick(info) {
            loadDayAttendance(info.dateStr);
          }
        }
      );

      calendar.render();
    })
    .catch(() => alert("Failed to load attendance calendar"));
});

/* =========================
   LOAD MONTH SUMMARY
========================= */
function loadAttendanceSummary(year, month) {
  const token = localStorage.getItem("token");

  fetch(`/api/employee/attendance/summary?year=${year}&month=${month}`, {
    headers: { Authorization: "Bearer " + token }
  })
    .then(res => res.json())
    .then(data => {
      document.getElementById("sumOnDuty").innerText =
        data.on_duty_days || 0;
      document.getElementById("sumLeave").innerText =
        data.leave_days || 0;
      document.getElementById("sumAbsent").innerText =
        data.absent_days || 0;
      document.getElementById("sumHours").innerText =
        data.total_working_time || "00:00";
    });
}

/* =========================
   DAY DETAILS POPUP (FIXED)
========================= */
function loadDayAttendance(date) {
  const token = localStorage.getItem("token");

  const isHoliday =
    Array.isArray(window.holidayDates) &&
    window.holidayDates.includes(date);

  fetch(`/api/employee/attendance/${date}`, {
    headers: { Authorization: "Bearer " + token }
  })
    .then(res => res.json())
    .then(data => {

      document.getElementById("popupDate").innerText = date;

      /* ✅ CORRECT STATUS LOGIC */
      let statusText = "Leave/Absent";

      if (isHoliday) {
        statusText = "Holiday";
      } else if (data?.status) {
        statusText = data.status;
      }

      document.getElementById("popupStatus").innerText = statusText;

      document.getElementById("popupIn").innerText =
        data?.check_in || "-";
      document.getElementById("popupOut").innerText =
        data?.check_out || "-";
      document.getElementById("popupDuration").innerText =
        data?.working_duration || "-";

      document.getElementById("popupOverlay").style.display = "block";
      document.getElementById("attendancePopup").style.display = "block";
    });
}

function closePopup() {
  document.getElementById("popupOverlay").style.display = "none";
  document.getElementById("attendancePopup").style.display = "none";
}

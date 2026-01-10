document.getElementById("loginForm").addEventListener("submit", async function (e) {
  e.preventDefault();

  const email = document.getElementById("email").value.trim();
  const password = document.getElementById("password").value.trim();
  const msg = document.getElementById("msg");

  msg.innerText = "";

  if (!email || !password) {
    msg.innerText = "Email and password are required";
    return;
  }

  try {
    const res = await fetch("/api/auth/login", {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({ email, password })
    });

    const data = await res.json();

    if (!res.ok) {
      msg.innerText = data.message || "Login failed";
      return;
    }

    // ✅ SAVE AUTH DATA
    localStorage.setItem("token", data.token);
    localStorage.setItem("role", data.user.role);
    localStorage.setItem("userName", data.user.name);
    localStorage.setItem("userEmail", data.user.email);
    localStorage.setItem("userId", data.user.id);
    localStorage.setItem("jobTitle", data.user.job_title || ""); // ✅ ADD


    // ✅ ROLE-BASED REDIRECT (THIS IS THE KEY PART)
    
    const role = data.user.role;

    if (role === "admin" || role === "dtop" || role === "dtacc") {
  window.location.href = "/pages/dashboard.html";
} else {
  window.location.href = "/pages/employee.html";
}



  } catch (err) {
    console.error(err);
    msg.innerText = "Server error. Please try again.";
  }
});
